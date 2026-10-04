import { test } from "node:test";
import assert from "node:assert/strict";
import { JSZip, buildXlsx, hdcvSpec, ningboSpec, cpSpec } from "./fixtures.mjs";
import { readWorkbook, checkFile, ReadError } from "../js/xlsx-reader.js";
import { detect, toPreviewText, splitMethodText } from "../js/wi-detect.js";
import { extractLocal, fillOpNumbers } from "../js/extract-local.js";

const read = async (spec) => readWorkbook(await buildXlsx(spec), { JSZip });

test("reader: shared strings, inline strings, rich text, numbers, merges, hidden sheets", async () => {
  const wb = await read({
    sheets: [
      { name: "A", cells: { A1: "shared", B1: { v: "inline", inline: true }, C1: 42, D1: "RICH:Boldplain tail", A2: "  lots   of   space \r\n line two " }, merges: ["A1:B1"] },
      { name: "B", hidden: true, cells: { A1: "x" } },
    ],
  });
  const [a, b] = wb.sheets;
  assert.equal(a.cells.get("A1"), "shared");
  assert.equal(a.cells.get("B1"), "inline");
  assert.equal(a.cells.get("C1"), "42");
  assert.equal(a.cells.get("D1"), "Boldplain tail");
  assert.equal(a.cells.get("A2"), "lots of space\nline two");
  assert.deepEqual(a.merges.map((m) => m.ref), ["A1:B1"]);
  assert.equal(b.hidden, true);
});

test("HDCV: 2 sheets × 3 STs blocks → 2 groups, 6 steps in row/col order, notes become checks", async () => {
  const wb = await read(hdcvSpec());
  const res = detect(wb);
  assert.equal(res.kind, "hdcv");
  assert.deepEqual(res.groups.map((g) => g.name), ["CĐ1 – RÁP THÂN BRACKET", "CĐ2 – LẮP NẮP"]);
  assert.deepEqual(res.steps.map((s) => s.name), [
    "Lấy thân bracket đặt vào đồ gá",
    "Bắt 2 vít M4",
    "Siết vít lực 1.2 Nm",
    "Đặt nắp lên thân",
    "Ép nắp bằng máy ép",
    "test kín khí 5 giây",
  ]);
  assert.equal(res.steps[0].sourceRef, "CĐ1!B8");
  assert.equal(res.steps[1].sourceRef, "CĐ1!H8");
  const checkTexts = res.checks.map((c) => [c.text, c.stepIndex]);
  assert.deepEqual(checkTexts, [
    ["mặt phẳng hướng lên", 0],
    ["Kiểm tra vít không lỏng", 2],
    ["test kín khí 5 giây", 5],
  ]);
  assert.equal(res.meta.docNo, "PROD-WI-0001");
  assert.equal(res.meta.model, "BRK-100");
  assert.equal(res.meta.madeBy, "Synthetic Author");
  // The legend sheet is unticked by default and the 5S block is skipped.
  assert.equal(res.perSheet.find((p) => p.name === "List of legends").include, false);
  assert.ok(!res.steps.some((s) => /bench/.test(s.name)));
  assert.equal(res.perSheet.find((p) => p.name === "CĐ1").pictures, 1);
});

test("HDCV: sheet selection and kind override", async () => {
  const wb = await read(hdcvSpec());
  assert.equal(detect(wb, { include: ["CĐ2"] }).steps.length, 3);
  const asText = detect(wb, { kind: "text" });
  assert.equal(asText.kind, "text");
  assert.match(asText.text, /## CĐ1/);
});

test("a 17 MB workbook full of pictures parses fast and never decodes images", async () => {
  const bytes = await buildXlsx(hdcvSpec({ pictures: 4, pictureBytes: 4.3 * 1024 * 1024 }));
  assert.ok(bytes.length > 17 * 1024 * 1024, `fixture is ${bytes.length} bytes`);

  // Spy on what gets decompressed: only XML parts may be read.
  const read = [];
  const probe = new JSZip();
  probe.file("x.txt", "x");
  const ZipObject = Object.getPrototypeOf(probe.file("x.txt"));
  const origAsync = ZipObject.async;
  ZipObject.async = function (...args) {
    read.push(this.name);
    return origAsync.apply(this, args);
  };
  try {
    const t0 = performance.now();
    const wb = await readWorkbook(bytes, { JSZip });
    const ms = performance.now() - t0;
    assert.ok(ms < 3000, `took ${ms.toFixed(0)} ms`);
    assert.equal(wb.sheets[0].pictures, 4);
  } finally {
    ZipObject.async = origAsync;
  }
  assert.ok(read.length > 0);
  assert.ok(read.every((n) => !/\.(png|jpe?g|emf|wmf|gif)$/i.test(n)), `read: ${read.join(", ")}`);
});

test("file type checks: .xls asks for a re-save, csv goes to the paste box, size cap", () => {
  assert.throws(() => checkFile("old.xls", 10), (e) => e instanceof ReadError && e.code === "xls_old_format");
  assert.throws(() => checkFile("data.csv", 10), (e) => e.code === "use_paste_box");
  assert.throws(() => checkFile("big.xlsx", 41 * 1024 * 1024), (e) => e.code === "too_large");
  assert.doesNotThrow(() => checkFile("WI.XLSM", 10));
});

test("Ningbo SOP: station groups, coarse steps, quality checks, finer table alternative", async () => {
  const wb = await read(ningboSpec());
  const res = detect(wb);
  assert.equal(res.kind, "ningbo_sop");
  assert.deepEqual(res.groups.map((g) => g.name), ["T01 Lắp thân", "T02 Lắp nắp"]);
  assert.deepEqual(res.steps.map((s) => s.name), ["đặt thân vào đồ gá", "bắt vít M4", "Đặt nắp", "Ép nắp"]);
  assert.deepEqual(res.checks.map((c) => c.text), ["Vít không lỏng", "Không trầy xước", "Nắp kín đều"]);
  assert.equal(res.checks[0].stepIndex, 1);
  assert.equal(res.meta.docNo, "WAHL ME WI GY 0001");
  assert.equal(res.meta.tools, "Tua vít điện");
  assert.equal(res.meta.referenceOnly, true);

  const fine = detect(wb, { fine: true });
  assert.equal(fine.usingFine, true);
  assert.deepEqual(fine.groups.map((g) => g.name), ["T01", "T02"]);
  const kept = fine.steps.filter((s) => !s.excluded).map((s) => s.name);
  assert.deepEqual(kept, ["Đặt thân vào đồ gá", "Bắt vít M4", "Đặt nắp", "Ép nắp"]);
  assert.equal(fine.steps.filter((s) => s.excluded).length, 2);
  assert.ok(!/Lấy thân/.test(toPreviewText(fine)));
});

test("Control Plan: merged STT / process name expands down, checks combine requirement and method", async () => {
  const wb = await read(cpSpec());
  const res = detect(wb);
  assert.equal(res.kind, "cp");
  assert.deepEqual(res.groups.map((g) => g.name), ["10 Lắp thân", "20 Lắp nắp"]);
  assert.deepEqual(res.steps.map((s) => [s.group, s.name]), [
    ["10 Lắp thân", "Đặt thân vào đồ gá"],
    ["10 Lắp thân", "Bắt vít M4"],
    ["20 Lắp nắp", "Ép nắp"],
  ]);
  assert.deepEqual(res.checks.map((c) => c.text), ["Đúng chiều — Mắt", "Lực 1.2 Nm — Tua vít lực", "Kín khí — Máy test kín"]);
});

test("generic table with a Step column", async () => {
  const wb = await read({ sheets: [{ name: "Sheet1", cells: { A1: "No.", B1: "Operation", C1: "Check", A2: "OP-10", B2: "Load bracket", A3: "OP-20", B3: "Torque bolts", C3: "Torque audit" } }] });
  const res = detect(wb);
  assert.equal(res.kind, "table");
  assert.deepEqual(res.steps.map((s) => [s.op, s.name]), [["OP-10", "Load bracket"], ["OP-20", "Torque bolts"]]);
  assert.deepEqual(res.checks, [{ text: "Torque audit", stepIndex: 1 }]);
});

test("Ningbo method text splitting", () => {
  assert.deepEqual(splitMethodText("Như Hình 1, đặt A Như Hình 2, bắt vít\n3. ép"), ["đặt A", "bắt vít", "ép"]);
});

test("local extractor: 6 numbered lines → 6 steps OP-10…OP-60", () => {
  const sop = [
    "Bracket assembly SOP",
    "1. Load bracket onto fixture",
    "2. Insert 2 bolts M6",
    "3. Torque bolts to 45 Nm",
    "Note: use the calibrated torque driver",
    "4. Apply label",
    "5. Visual inspection for scratches",
    "6. Pack into tray",
  ].join("\n");
  const res = extractLocal(sop);
  const steps = fillOpNumbers(res.steps);
  assert.equal(steps.length, 6);
  assert.deepEqual(steps.map((s) => s.op), ["OP-10", "OP-20", "OP-30", "OP-40", "OP-50", "OP-60"]);
  assert.equal(steps[2].name, "Torque bolts to 45 Nm");
  assert.deepEqual(res.checks.map((c) => [c.text, c.stepIndex]), [
    ["use the calibrated torque driver", 2],
    ["Visual inspection for scratches", 4],
  ]);
});

test("local extractor: OP numbers, Vietnamese verbs, paragraphs", () => {
  const a = extractLocal("OP-10 · Load part onto fixture\nOP-20 · Torque flange bolts to 45 Nm\nOP-30 · Visual inspection for leaks");
  assert.deepEqual(a.steps.map((s) => s.op), ["OP-10", "OP-20", "OP-30"]);
  assert.equal(a.checks.length, 1);

  const b = extractLocal("Lắp thân vào đồ gá\nCông đoạn này rất quan trọng\nKiểm tra vít");
  assert.deepEqual(b.steps.map((s) => s.name), ["Lắp thân vào đồ gá", "Kiểm tra vít"]);

  const c = extractLocal("First load the part on the fixture. Then torque the bolts to 45 Nm. Finally inspect for leaks.");
  assert.equal(c.steps.length, 3);
});

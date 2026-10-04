// Layout detectors for dropped WI / SOP workbooks.
//
// Every rule keys on label text, never on fixed cell addresses, because the
// templates drift between models. Each detector returns
//   { kind, score, groups, steps, checks, meta, perSheet }
// and the highest score wins unless the user picks a kind by hand.
//
// steps:  [{ group, name, sourceQuote, sourceRef, excluded? }]
// checks: [{ text, stepIndex }]   (stepIndex into steps, or null)

import { cellText, cellOrAnchor, mergeAt, allCells } from "./xlsx-reader.js";
import { extractLocal } from "./extract-local.js";
import { addr } from "./xml-lite.js";

export const KINDS = ["hdcv", "ningbo_sop", "cp", "table", "text"];

const L = "\\p{L}\\p{M}";
const w = (s) => `(?<![${L}])${s}(?![${L}])`;

// ---- shared helpers -------------------------------------------------------------

function findCells(sheet, re) {
  return allCells(sheet).filter((c) => re.test(c.text));
}

function ref(sheet, r, c) {
  return `${sheet.name}!${addr(r, c)}`;
}

/** First non-empty value to the right of (r,c), skipping the label's own merge. */
function valueRight(sheet, r, c, maxCols = 30) {
  const m = mergeAt(sheet, r, c);
  const start = (m ? m.c2 : c) + 1;
  for (let cc = start; cc <= Math.min(sheet.maxCol, start + maxCols); cc++) {
    const own = cellText(sheet, r, cc);
    if (own) return { text: own, r, c: cc };
    const mm = mergeAt(sheet, r, cc);
    if (mm && (mm.r1 !== r || mm.c1 !== cc)) {
      const anchor = cellText(sheet, mm.r1, mm.c1);
      if (anchor && !(mm.r1 === r && mm.c1 <= c)) return { text: anchor, r: mm.r1, c: mm.c1 };
    }
  }
  return null;
}

/** First non-empty value below (r,c) within the label's column span. */
function valueBelow(sheet, r, c, maxRows = 8) {
  const m = mergeAt(sheet, r, c);
  const c1 = m ? m.c1 : c;
  const c2 = m ? m.c2 : c;
  const start = (m ? m.r2 : r) + 1;
  for (let rr = start; rr <= Math.min(sheet.maxRow, start + maxRows); rr++) {
    for (let cc = c1; cc <= c2; cc++) {
      const t = cellText(sheet, rr, cc);
      if (t) return { text: t, r: rr, c: cc };
    }
  }
  return null;
}

const LOOKS_LIKE_LABEL = /[:：]\s*$/;

/**
 * Value of a labelled field: text after the colon in the label cell itself,
 * else the first value to the right (or below when prefer === "below").
 */
function labelValue(sheet, re, prefer = "right") {
  for (const cell of findCells(sheet, re)) {
    const after = cell.text.replace(re, "").replace(/^\s*[:：#]?\s*/, "").trim();
    if (after) return { text: after, r: cell.r, c: cell.c, label: cell };
    const order = prefer === "below" ? [valueBelow, valueRight] : [valueRight, valueBelow];
    for (const fn of order) {
      const v = fn(sheet, cell.r, cell.c);
      if (v && !LOOKS_LIKE_LABEL.test(v.text) && !re.test(v.text)) return { ...v, label: cell };
    }
  }
  return null;
}

function firstMeta(sheets, re, prefer) {
  for (const s of sheets) {
    const v = labelValue(s, re, prefer);
    if (v) return v.text.split("\n")[0];
  }
  return "";
}

function emptyResult(kind) {
  return { kind, score: 0, groups: [], steps: [], checks: [], meta: {}, perSheet: {} };
}

function addGroup(res, name) {
  if (!res.groups.some((g) => g.name === name)) res.groups.push({ name });
}

function countFor(res, sheetName, steps, checks) {
  const p = res.perSheet[sheetName] || (res.perSheet[sheetName] = { steps: 0, checks: 0 });
  p.steps += steps;
  p.checks += checks;
}

// ---- 1. VN HDCV / Work Instruction ------------------------------------------------

const HDCV_SIGNAL = /work instruction|hướng dẫn công việc/iu;
const STS_RE = /^STs\.?\s*\d*\s*[:.]?$/i;
const NOTE_LINE = new RegExp(`^(${["chú ý", "chu y", "lưu ý", "note"].map(w).join("|")})\\s*[:：]`, "iu");
const CHECK_LINE = new RegExp(`^(${["kiểm tra", "test", "đo", "check", "inspect"].map(w).join("|")})`, "iu");
const SKIP_SHEET = /legend|chú giải/i;
const SKIP_BLOCK = /^(layout standard|5s)$/i;

export function detectHdcv(sheets) {
  const res = emptyResult("hdcv");
  let signals = 0;
  let stsTotal = 0;

  for (const sheet of sheets) {
    if (SKIP_SHEET.test(sheet.name)) continue;
    if (findCells(sheet, HDCV_SIGNAL).length) signals += 10;
    for (const re of [/^TITLE\s*:/i, /^SOP\s*#/i, /^Model\s*:/i]) if (findCells(sheet, re).length) signals += 3;

    const blocks = findCells(sheet, SKIP_BLOCK).map((b) => {
      const m = mergeAt(sheet, b.r, b.c);
      return { r: b.r, c1: m ? m.c1 : b.c, c2: m ? m.c2 : b.c + 8 };
    });
    const labels = findCells(sheet, STS_RE)
      .filter((l) => !blocks.some((b) => l.r > b.r && l.c >= b.c1 && l.c <= b.c2));
    if (!labels.length) continue;

    const title = labelValue(sheet, /^TITLE\s*:?/i);
    const group = title ? `${sheet.name} – ${title.text.split("\n")[0]}` : sheet.name;
    addGroup(res, group);

    let nSteps = 0;
    let nChecks = 0;
    for (const label of labels) {
      const v = valueRight(sheet, label.r, label.c);
      if (!v || STS_RE.test(v.text)) continue;
      const lines = v.text.split("\n").map((s) => s.trim()).filter(Boolean);
      const checkLines = lines.filter((l) => NOTE_LINE.test(l) || CHECK_LINE.test(l));
      const nameLines = lines.filter((l) => !checkLines.includes(l));
      const name = nameLines.length ? nameLines.join(" ") : checkLines[0].replace(NOTE_LINE, "").trim() || checkLines[0];
      res.steps.push({ group, name, sourceQuote: v.text, sourceRef: ref(sheet, v.r, v.c) });
      const stepIndex = res.steps.length - 1;
      for (const cl of checkLines) {
        res.checks.push({ text: cl.replace(NOTE_LINE, "").trim() || cl, stepIndex });
        nChecks++;
      }
      nSteps++;
    }
    stsTotal += nSteps;
    countFor(res, sheet.name, nSteps, nChecks);
  }

  res.score = stsTotal ? 50 + stsTotal + signals : (signals >= 10 ? 5 : 0);
  res.meta = {
    docNo: firstMeta(sheets, /^SOP\s*#/i),
    model: firstMeta(sheets, /^Model\s*:?/i),
    dateOfIssue: firstMeta(sheets, /^Date of Issue/i),
    madeBy: firstMeta(sheets, /^Made By/i),
  };
  return res;
}

// ---- 2. Ningbo SOP -----------------------------------------------------------------

const NB_METHOD = /^Phương pháp làm việc/iu;
const NB_NAME = /^Tên công việc/iu;
const NB_STANDARD = /^Tiêu chuẩn chất lượng/iu;
const NB_STATION = /^Công đoạn/iu;
const NB_TABLE_SHEET = /^Bảng sắp xếp/iu;
const NB_PICK = /^Lấy(?![\p{L}])/iu;
const NB_PASS = /Chuyển sang công đoạn tiếp theo/iu;

/** Split "Phương pháp làm việc" text into steps on "Như Hình n," / "Hình n" / numbered lines. */
export function splitMethodText(text) {
  const parts = [];
  for (const line of text.split("\n")) {
    const pieces = line.split(/(?<!Như\s+)(?=(?:Như\s+)?Hình\s*\d+)/iu);
    for (let p of pieces) {
      p = p.replace(/^(?:Như\s+)?Hình\s*\d+\s*[,:.)\-–]?\s*/iu, "")
        .replace(/^\s*(?:Bước\s*)?\d+\s*[.):\-–]\s*/iu, "")
        .trim();
      if (p) parts.push(p);
    }
  }
  return parts;
}

/** Numbered items in a "Tiêu chuẩn chất lượng" block. */
export function splitNumbered(text) {
  const items = text.split(/(?:^|\n|\s)(?=\d+\s*[.)]\s)/).map((s) => s.replace(/^\s*\d+\s*[.)]\s*/, "").trim()).filter(Boolean);
  return items.length ? items : text.split("\n").map((s) => s.trim()).filter(Boolean);
}

function nbMotionTable(sheet) {
  const header = findCells(sheet, /Phân rã động tác/iu)[0];
  if (!header) return null;
  const stationHead = findCells(sheet, /Trạm làm việc/iu).find((c) => c.r === header.r);
  const hm = mergeAt(sheet, header.r, header.c);
  const startRow = (hm ? hm.r2 : header.r) + 1;
  const groups = [];
  const steps = [];
  let lastStation = "";
  for (let r = startRow; r <= sheet.maxRow; r++) {
    const motion = cellOrAnchor(sheet, r, header.c);
    if (!motion || (mergeAt(sheet, r, header.c)?.r1 ?? r) !== r) continue;
    let station = stationHead ? cellOrAnchor(sheet, r, stationHead.c) : "";
    station = station || lastStation || sheet.name;
    lastStation = station;
    if (!groups.some((g) => g.name === station)) groups.push({ name: station });
    steps.push({
      group: station,
      name: motion.replace(/\n/g, " "),
      sourceQuote: motion,
      sourceRef: ref(sheet, r, header.c),
      excluded: NB_PICK.test(motion) || NB_PASS.test(motion),
    });
  }
  return steps.length ? { groups, steps, checks: [] } : null;
}

export function detectNingbo(sheets) {
  const res = emptyResult("ningbo_sop");
  let signals = 0;

  for (const sheet of sheets) {
    const tableSheet = NB_TABLE_SHEET.test(sheet.name);
    if (tableSheet) {
      signals += 10;
      const alt = nbMotionTable(sheet);
      if (alt) {
        res.alt = alt;
        countFor(res, sheet.name, alt.steps.filter((s) => !s.excluded).length, 0);
      }
      continue;
    }
    const method = labelValue(sheet, NB_METHOD, "below");
    for (const re of [NB_METHOD, NB_NAME, NB_STANDARD]) if (findCells(sheet, re).length) signals += 4;
    if (!method) continue;

    const code = (labelValue(sheet, NB_STATION)?.text || (/^T\d+/i.exec(sheet.name)?.[0] ?? "")).split("\n")[0];
    const name = labelValue(sheet, NB_NAME)?.text.split("\n")[0] || "";
    const group = [code, name].filter(Boolean).join(" ") || sheet.name;
    addGroup(res, group);

    const parts = splitMethodText(method.text);
    for (const p of parts) {
      res.steps.push({ group, name: p, sourceQuote: p, sourceRef: ref(sheet, method.r, method.c) });
    }
    const lastIndex = parts.length ? res.steps.length - 1 : null;
    const standard = labelValue(sheet, NB_STANDARD, "below");
    const items = standard ? splitNumbered(standard.text) : [];
    for (const it of items) res.checks.push({ text: it, stepIndex: lastIndex });
    countFor(res, sheet.name, parts.length, items.length);
  }

  res.score = res.steps.length || res.alt ? 45 + res.steps.length + signals : (signals >= 8 ? 4 : 0);
  const docCell = sheets.flatMap((s) => findCells(s, /WAHL\s+ME\s+WI/i))[0];
  res.meta = {
    docNo: docCell ? docCell.text.split("\n")[0] : firstMeta(sheets, /^(Số tài liệu|Mã tài liệu|Document No)/iu),
    model: firstMeta(sheets, /^(Model|Mã sản phẩm|Tên sản phẩm)/iu),
    tools: firstMeta(sheets, /^Công cụ,?\s*đồ gá/iu, "below"),
    materials: firstMeta(sheets, /^Vật tư sử dụng/iu, "below"),
    referenceOnly: true,
  };
  return res;
}

// ---- 3. Control Plan ---------------------------------------------------------------

const CP_GROUP = /Tên công đoạn|Process Name/iu;
const CP_MEAS = /Phương pháp đo|Measurement/iu;
const CP_OP = /^(Quy trình|Operation|Process Step)/iu;
const CP_REQ = /Yêu cầu quy trình|Lưu ý|Requirement|Specification/iu;
const CP_STT = /^(STT|No\.?|Process No\.?|Số TT)$/iu;

function cpHeader(sheet) {
  for (const g of findCells(sheet, CP_GROUP)) {
    const rowCells = allCells(sheet).filter((c) => c.r >= g.r && c.r <= g.r + 1);
    const meas = rowCells.find((c) => CP_MEAS.test(c.text));
    if (!meas) continue;
    const find = (re) => rowCells.find((c) => re.test(c.text) && c !== g);
    const hm = mergeAt(sheet, g.r, g.c);
    const lastHeaderRow = Math.max(...rowCells.filter((c) => [CP_MEAS, CP_OP, CP_REQ, CP_STT].some((re) => re.test(c.text)) || c === g).map((c) => c.r), hm ? hm.r2 : g.r);
    return { row: lastHeaderRow, group: g, meas, op: find(CP_OP), req: find(CP_REQ), stt: find(CP_STT) };
  }
  return null;
}

export function detectCp(sheets) {
  const res = emptyResult("cp");
  for (const sheet of sheets) {
    const h = cpHeader(sheet);
    if (!h) continue;
    let nSteps = 0;
    let nChecks = 0;
    let lastGroup = "";
    for (let r = h.row + 1; r <= sheet.maxRow; r++) {
      const gName = cellOrAnchor(sheet, r, h.group.c);
      const stt = h.stt ? cellOrAnchor(sheet, r, h.stt.c) : "";
      const groupName = gName ? [stt, gName].filter(Boolean).join(" ").split("\n")[0] : lastGroup;
      if (!groupName) continue;
      lastGroup = groupName;

      const opCol = h.op ? h.op.c : h.group.c;
      const opText = cellText(sheet, r, opCol);
      const req = h.req ? cellOrAnchor(sheet, r, h.req.c) : "";
      const meas = cellOrAnchor(sheet, r, h.meas.c);
      const checkText = [req, meas].filter(Boolean).join(" — ");

      if (opText && !(h.op && opCol === h.group.c)) {
        addGroup(res, groupName);
        res.steps.push({ group: groupName, name: opText.replace(/\n/g, " "), sourceQuote: opText, sourceRef: ref(sheet, r, opCol) });
        nSteps++;
      }
      if (checkText && res.steps.length && (cellText(sheet, r, h.meas.c) || (h.req && cellText(sheet, r, h.req.c)))) {
        res.checks.push({ text: checkText, stepIndex: res.steps.length - 1 });
        nChecks++;
      }
    }
    countFor(res, sheet.name, nSteps, nChecks);
  }
  res.score = res.steps.length ? 40 + res.steps.length : 0;
  return res;
}

// ---- 4. Generic table --------------------------------------------------------------

const TABLE_STEP = /^(step|steps|operation|op\.?|process step|công đoạn|bước|thao tác|nội dung công việc|tên công đoạn|description)$/iu;
const TABLE_GROUP = /^(station|trạm|trạm làm việc|line|cell|group|nhóm)$/iu;
const TABLE_OP = /^(op|op no\.?|no\.?|stt|#|step no\.?)$/iu;
const TABLE_CHECK = /^(check|inspection|kiểm tra|control|measurement|phương pháp kiểm tra)$/iu;

/** Header row and column guess for a sheet that looks like a plain table. */
export function guessTable(sheet) {
  const cells = allCells(sheet).filter((c) => c.r <= 15);
  const stepHead = cells.find((c) => TABLE_STEP.test(c.text.replace(/\s+/g, " ").trim()));
  if (!stepHead) return null;
  const row = stepHead.r;
  const headers = [];
  for (let c = 1; c <= sheet.maxCol; c++) headers.push(cellText(sheet, row, c));
  const col = (re) => {
    const i = headers.findIndex((h, idx) => idx + 1 !== stepHead.c && re.test(h.trim()));
    return i >= 0 ? i + 1 : null;
  };
  return { headerRow: row, headers, mapping: { step: stepHead.c, group: col(TABLE_GROUP), op: col(TABLE_OP), check: col(TABLE_CHECK) } };
}

export function detectTable(sheets, opts = {}) {
  const res = emptyResult("table");
  res.tables = {};
  for (const sheet of sheets) {
    const guess = guessTable(sheet);
    if (!guess) continue;
    const mapping = { ...guess.mapping, ...(opts.mapping?.[sheet.name] || {}) };
    res.tables[sheet.name] = { ...guess, mapping };
    let nSteps = 0;
    let nChecks = 0;
    let lastGroup = sheet.name;
    for (let r = guess.headerRow + 1; r <= sheet.maxRow; r++) {
      const name = mapping.step ? cellOrAnchor(sheet, r, mapping.step) : "";
      if (!name || (mergeAt(sheet, r, mapping.step)?.r1 ?? r) !== r) continue;
      const group = (mapping.group && cellOrAnchor(sheet, r, mapping.group)) || lastGroup;
      lastGroup = group;
      addGroup(res, group);
      res.steps.push({ group, name: name.replace(/\n/g, " "), op: mapping.op ? cellText(sheet, r, mapping.op) : "", sourceQuote: name, sourceRef: ref(sheet, r, mapping.step) });
      nSteps++;
      const check = mapping.check ? cellText(sheet, r, mapping.check) : "";
      if (check) { res.checks.push({ text: check, stepIndex: res.steps.length - 1 }); nChecks++; }
    }
    countFor(res, sheet.name, nSteps, nChecks);
  }
  res.score = res.steps.length ? 20 + Math.min(res.steps.length, 15) : 0;
  return res;
}

// ---- 5. Generic text (fallback) ----------------------------------------------------

export function flattenSheets(sheets) {
  const out = [];
  for (const sheet of sheets) {
    out.push(`## ${sheet.name}`);
    let row = -1;
    let line = [];
    for (const c of allCells(sheet)) {
      if (c.r !== row) {
        if (line.length) out.push(line.join(" | "));
        line = [];
        row = c.r;
      }
      line.push(c.text.replace(/\n/g, " / "));
    }
    if (line.length) out.push(line.join(" | "));
    out.push("");
  }
  return out.join("\n").trim();
}

export function detectText(sheets, opts = {}) {
  const res = emptyResult("text");
  res.text = flattenSheets(sheets);
  const local = extractLocal(res.text, { defaultGroup: opts.defaultGroup });
  res.groups = local.groups;
  res.steps = local.steps.map((s) => ({ ...s, sourceRef: "" }));
  res.checks = local.checks;
  for (const sheet of sheets) countFor(res, sheet.name, 0, 0);
  res.score = 1;
  return res;
}

// ---- orchestration -----------------------------------------------------------------

const DETECTORS = {
  hdcv: detectHdcv,
  ningbo_sop: detectNingbo,
  cp: detectCp,
  table: detectTable,
  text: detectText,
};

/** Sheets ticked by default: visible and not a legend sheet. */
export function defaultIncluded(wb) {
  return wb.sheets.filter((s) => !s.hidden && !SKIP_SHEET.test(s.name)).map((s) => s.name);
}

/** Best kind for a single sheet, for the sheet picker. */
export function sheetSummary(sheet) {
  let best = null;
  for (const kind of KINDS) {
    if (kind === "text") continue;
    const r = DETECTORS[kind]([sheet]);
    if (r.score > 0 && (!best || r.score > best.score)) best = r;
  }
  const counts = best?.perSheet[sheet.name] || { steps: 0, checks: 0 };
  return { name: sheet.name, hidden: sheet.hidden, pictures: sheet.pictures, kind: best ? best.kind : "text", ...counts };
}

/**
 * @param {{sheets: any[]}} wb from readWorkbook
 * @param {{kind?: string, include?: string[], mapping?: object, fine?: boolean, defaultGroup?: string}} [opts]
 */
export function detect(wb, opts = {}) {
  const include = new Set(opts.include || defaultIncluded(wb));
  const sheets = wb.sheets.filter((s) => include.has(s.name));

  let result;
  if (opts.kind && DETECTORS[opts.kind]) {
    result = DETECTORS[opts.kind](sheets, opts);
  } else {
    const candidates = KINDS.map((k) => DETECTORS[k](sheets, opts));
    result = candidates.reduce((best, r) => (r.score > best.score ? r : best));
  }

  // Ningbo: the finer "Bảng sắp xếp" motion rows replace the coarse steps on request.
  if (result.kind === "ningbo_sop" && opts.fine && result.alt) {
    result = { ...result, groups: result.alt.groups, steps: result.alt.steps, checks: result.checks.map((c) => ({ ...c, stepIndex: null })), usingFine: true };
  }
  result.perSheet = wb.sheets.map((s) => ({ ...sheetSummary(s), include: include.has(s.name) }));
  return result;
}

/**
 * The text shown in the editable preview — and exactly what "Improve with
 * AI" sends. One heading per group, one line per step, checks indented.
 */
export function toPreviewText(result) {
  if (result.kind === "text" && result.text) return result.text;
  const lines = [];
  for (const g of result.groups) {
    lines.push(`## ${g.name}`);
    result.steps.forEach((s, i) => {
      if (s.group !== g.name || s.excluded) return;
      lines.push(`- ${s.name}`);
      for (const c of result.checks) if (c.stepIndex === i) lines.push(`    check: ${c.text}`);
    });
    lines.push("");
  }
  const loose = result.checks.filter((c) => c.stepIndex === null);
  if (loose.length) {
    lines.push("## Checks");
    for (const c of loose) lines.push(`- check: ${c.text}`);
  }
  return lines.join("\n").trim();
}

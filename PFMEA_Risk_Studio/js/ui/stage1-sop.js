// Stage 1 — drop WI / SOP workbooks or paste text, then pull out the steps.
//
// Dropped files live only in this module (never in state, never uploaded).
// What reaches state is the extracted steps/checks and the text that was
// shown in the preview.

import { getState, mutate, newId } from "../store.js";
import { t, getLang } from "../i18n.js";
import { esc, html } from "../util.js";
import { readWorkbook, checkFile } from "../xlsx-reader.js";
import { detect, toPreviewText, KINDS } from "../wi-detect.js";
import { extractLocal } from "../extract-local.js";
import { importSteps } from "../steps-model.js";
import { aiReady, extractSteps, ensureAiAllowed } from "../ai.js";
import { openDialog, toast } from "./dialogs.js";

let root;
/** @type {Array<{id, name, size, error?, busy?, wb?, kind?, include?, fine?, mapping?, result?}>} */
const files = [];
let previewText = "";
let previewDirty = false;
let busy = false;

export function mount(container) {
  root = container;
  root.addEventListener("click", onClick);
  root.addEventListener("change", onChange);
  root.addEventListener("input", onInput);
  root.addEventListener("dragover", (e) => {
    const dz = e.target.closest(".dropzone");
    if (!dz) return;
    e.preventDefault();
    dz.classList.add("over");
  });
  root.addEventListener("dragleave", (e) => e.target.closest(".dropzone")?.classList.remove("over"));
  root.addEventListener("drop", (e) => {
    const dz = e.target.closest(".dropzone");
    if (!dz) return;
    e.preventDefault();
    dz.classList.remove("over");
    addFiles([...e.dataTransfer.files]);
  });
  root.addEventListener("keydown", (e) => {
    if (e.target.classList.contains("dropzone") && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      root.querySelector("#fileInput").click();
    }
  });
}

export function render(s, info = {}) {
  if (info.kind === "typing") return;
  const ai = aiReady(s);
  const anyResult = files.some((f) => f.result);

  root.innerHTML = `
    <div class="stage-head">
      <div>
        <h2>${esc(t("s1Title"))}</h2>
        <p>${esc(t("s1Intro"))}</p>
      </div>
    </div>
    <div class="split">
      <div>
        <div class="card">
          <div class="dropzone" tabindex="0" role="button" aria-label="${esc(t("dropTitle"))}">
            <strong>${esc(t("dropTitle"))}</strong>
            <span class="muted">${esc(t("dropSub"))}</span>
            <span class="muted small">${esc(t("dropLocal"))}</span>
          </div>
          <input type="file" id="fileInput" accept=".xlsx,.xlsm,.xls,.csv,.txt" multiple hidden />
          ${files.length ? `<div style="margin-top:14px">${files.map(fileCard).join("")}</div>` : ""}
        </div>

        ${anyResult ? `
        <div class="card">
          <div class="card-title">${esc(t("previewTitle"))}
            ${previewDirty ? `<button type="button" class="btn btn-link btn-xs" data-act="reset-preview">${esc(t("resetPreview"))}</button>` : ""}
          </div>
          <p class="muted small">${esc(t("previewHelp"))}</p>
          <textarea class="preview-text" id="previewText" rows="14" spellcheck="false">${esc(previewText)}</textarea>
          <div class="counter" id="previewCount">${previewText.length.toLocaleString()} / 30,000</div>
          <div class="row" style="margin-top:10px">
            <button type="button" class="btn btn-primary" data-act="use-detected" ${busy ? "disabled" : ""}>${esc(t("useDetected"))}</button>
            <button type="button" class="btn btn-ghost" data-act="improve-ai" ${busy || !ai ? "disabled" : ""} title="${esc(ai ? "" : t("aiOffHint"))}">✦ ${esc(t("improveAi"))}</button>
            ${busy ? `<span class="spinner" aria-label="${esc(t("loading"))}"></span>` : ""}
          </div>
        </div>` : ""}

        <div class="card">
          <div class="card-title">${esc(t("pasteTitle"))}</div>
          <textarea id="pasteBox" rows="10" placeholder="${esc(t("pastePlaceholder"))}">${esc(s.sop.text)}</textarea>
          <div class="counter" id="pasteCount">${s.sop.text.length.toLocaleString()} / 30,000</div>
          <div class="row" style="margin-top:10px">
            <button type="button" class="btn btn-primary" data-act="extract-paste" ${busy ? "disabled" : ""}>${esc(ai ? t("extractAi") : t("extractLocal"))}</button>
            ${ai ? `<button type="button" class="btn btn-ghost" data-act="extract-local">${esc(t("extractLocal"))}</button>` : ""}
            <button type="button" class="btn btn-link" data-act="demo">${esc(t("loadDemo"))}</button>
          </div>
        </div>
      </div>

      <aside class="sticky-side">
        <div class="card">
          <div class="card-title">${esc(t("currentSteps"))}</div>
          <p style="margin:0 0 8px"><strong style="font-size:1.6rem">${s.steps.length}</strong> <span class="muted">${esc(t("stepsIn", { n: s.groups.length }))}</span></p>
          ${s.sources.length ? `<ul class="small muted" style="padding-left:18px;margin:0 0 10px">${s.sources.map((src) => `<li>${esc(src.fileName)} · ${esc(kindName(src.kind))}</li>`).join("")}</ul>` : ""}
          <button type="button" class="btn btn-primary" data-act="to-steps" ${s.steps.length ? "" : "disabled"}>${esc(t("reviewSteps"))} →</button>
        </div>
        <div class="card">
          <div class="card-title">${esc(t("howTitle"))}</div>
          <ol class="small muted" style="padding-left:18px;margin:0">
            <li>${esc(t("how1"))}</li><li>${esc(t("how2"))}</li><li>${esc(t("how3"))}</li><li>${esc(t("how4"))}</li>
          </ol>
          <p class="small muted" style="margin:10px 0 0">${esc(s.ack.aiEnabled ? t("modeAiNote") : t("modeManualNote"))}</p>
        </div>
      </aside>
    </div>`;
}

function kindName(kind) {
  return t(`kind_${kind}`);
}

function fileCard(f) {
  if (f.busy) return `<div class="file-card"><header><span class="spinner"></span><span class="name">${esc(f.name)}</span></header></div>`;
  if (f.error) {
    return `<div class="file-card"><header><span class="name">${esc(f.name)}</span><span class="spacer"></span>
      <button type="button" class="btn btn-ghost btn-xs" data-act="remove-file" data-id="${f.id}">✕</button></header>
      <p class="error-text" style="margin:0">${esc(t(`err_${f.error}`))}</p></div>`;
  }
  const r = f.result;
  const meta = r.meta || {};
  const metaBits = [meta.docNo && `${t("docNo")}: ${meta.docNo}`, meta.model && `${t("model")}: ${meta.model}`].filter(Boolean);
  const steps = r.steps.filter((s) => !s.excluded).length;
  return `
    <div class="file-card" data-file="${f.id}">
      <header>
        <span class="name">${esc(f.name)}</span>
        <span class="chip">${esc(kindName(r.kind))}</span>
        ${metaBits.map((m) => `<span class="chip">${esc(m)}</span>`).join("")}
        <span class="spacer"></span>
        <label class="small muted">${esc(t("layout"))}
          <select data-role="kind" style="width:auto;padding:2px 6px">
            <option value="">${esc(t("autoDetect"))}</option>
            ${KINDS.map((k) => `<option value="${k}" ${f.kind === k ? "selected" : ""}>${esc(kindName(k))}</option>`).join("")}
          </select>
        </label>
        <button type="button" class="btn btn-ghost btn-xs" data-act="remove-file" data-id="${f.id}" aria-label="${esc(t("removeFile"))}">✕</button>
      </header>
      ${meta.referenceOnly ? `<div class="banner">⚠ ${esc(t("ningboBanner"))}</div>` : ""}
      ${r.kind === "ningbo_sop" && r.alt ? `
        <div class="row small" style="margin-bottom:8px">
          <label class="check"><input type="checkbox" data-role="fine" ${f.fine ? "checked" : ""}/> ${esc(t("useFine"))}</label>
          ${f.fine ? `<label class="check"><input type="checkbox" data-role="include-excluded" ${f.includeExcluded ? "checked" : ""}/> ${esc(t("includePickPass", { n: r.alt.steps.filter((s) => s.excluded).length }))}</label>` : ""}
        </div>` : ""}
      <table class="plain small">
        <thead><tr><th></th><th>${esc(t("sheet"))}</th><th>${esc(t("detected"))}</th><th>${esc(t("stepsCol"))}</th><th>${esc(t("checksCol"))}</th><th>${esc(t("pictures"))}</th></tr></thead>
        <tbody>
          ${r.perSheet.map((p) => `
            <tr>
              <td><input type="checkbox" data-role="sheet" data-sheet="${esc(p.name)}" ${p.include ? "checked" : ""} aria-label="${esc(p.name)}"/></td>
              <td>${esc(p.name)}${p.hidden ? ` <span class="chip">${esc(t("hidden"))}</span>` : ""}</td>
              <td>${esc(kindName(p.kind))}</td>
              <td>${p.steps}</td><td>${p.checks}</td>
              <td>${p.pictures ? esc(t("picturesNotRead", { n: p.pictures })) : "—"}</td>
            </tr>`).join("")}
        </tbody>
      </table>
      ${r.kind === "table" && r.tables ? Object.entries(r.tables).map(([sheet, tb]) => tableMapping(sheet, tb)).join("") : ""}
      <p class="small muted" style="margin:8px 0 0">${esc(t("foundSummary", { steps, groups: r.groups.length, checks: r.checks.length }))}</p>
    </div>`;
}

function tableMapping(sheet, tb) {
  const opts = (sel) => `<option value="">—</option>` + tb.headers.map((h, i) => (h ? `<option value="${i + 1}" ${sel === i + 1 ? "selected" : ""}>${esc(h)}</option>` : "")).join("");
  const roles = ["step", "group", "op", "check"];
  return `
    <div class="row small" style="margin-top:8px" data-mapping-sheet="${esc(sheet)}">
      <strong>${esc(sheet)}:</strong>
      ${roles.map((role) => `<label>${esc(t(`map_${role}`))} <select data-role="map" data-map="${role}" style="width:auto;padding:2px 6px">${opts(tb.mapping[role])}</select></label>`).join("")}
    </div>`;
}

// ---- file handling ------------------------------------------------------------------

async function addFiles(list) {
  for (const file of list) {
    const f = { id: newId("f"), name: file.name, size: file.size, busy: true };
    files.push(f);
    rerender();
    try {
      checkFile(file.name, file.size);
      const buf = await file.arrayBuffer();
      f.wb = await readWorkbook(buf);
      f.include = null;
      f.kind = "";
      runDetect(f);
    } catch (err) {
      f.error = err.code || "read_failed";
      if (!err.code) console.error(err);
    }
    f.busy = false;
    refreshPreview();
    rerender();
  }
}

function runDetect(f) {
  const s = getState();
  f.result = detect(f.wb, {
    kind: f.kind || undefined,
    include: f.include || undefined,
    mapping: f.mapping,
    fine: f.fine,
    defaultGroup: s.project.process || t("defaultGroup"),
  });
  if (f.fine && f.includeExcluded) f.result.steps = f.result.steps.map((st) => ({ ...st, excluded: false }));
  if (!f.include) f.include = f.result.perSheet.filter((p) => p.include).map((p) => p.name);
}

/** All usable files merged into one {groups, steps, checks} with fixed-up check indexes. */
function combined() {
  const out = { groups: [], steps: [], checks: [] };
  for (const f of files) {
    if (!f.result) continue;
    const base = out.steps.length;
    for (const g of f.result.groups) if (!out.groups.some((x) => x.name === g.name)) out.groups.push(g);
    out.steps.push(...f.result.steps.map((st) => ({ ...st, fileId: f.id })));
    out.checks.push(...f.result.checks.map((c) => ({ ...c, stepIndex: c.stepIndex === null ? null : c.stepIndex + base })));
  }
  return out;
}

function refreshPreview() {
  if (previewDirty) return;
  previewText = files.filter((f) => f.result).map((f) => {
    const body = toPreviewText(f.result);
    return files.filter((x) => x.result).length > 1 ? `# ${f.name}\n${body}` : body;
  }).join("\n\n");
}

function rerender() {
  render(getState(), {});
}

// ---- events ------------------------------------------------------------------------

function fileOf(el) {
  const id = el.closest("[data-file]")?.dataset.file;
  return files.find((f) => f.id === id);
}

function onChange(e) {
  const el = e.target;
  if (el.id === "fileInput") {
    addFiles([...el.files]);
    el.value = "";
    return;
  }
  const f = fileOf(el);
  if (!f) return;
  const role = el.dataset.role;
  if (role === "kind") f.kind = el.value;
  else if (role === "fine") f.fine = el.checked;
  else if (role === "include-excluded") f.includeExcluded = el.checked;
  else if (role === "sheet") {
    const set = new Set(f.include);
    if (el.checked) set.add(el.dataset.sheet); else set.delete(el.dataset.sheet);
    f.include = f.wb.sheets.map((sh) => sh.name).filter((n) => set.has(n));
  } else if (role === "map") {
    const sheet = el.closest("[data-mapping-sheet]").dataset.mappingSheet;
    f.mapping = f.mapping || {};
    f.mapping[sheet] = { ...(f.result.tables?.[sheet]?.mapping || {}), [el.dataset.map]: el.value ? Number(el.value) : null };
  } else return;
  runDetect(f);
  previewDirty = false;
  refreshPreview();
  rerender();
}

function onInput(e) {
  if (e.target.id === "previewText") {
    previewText = e.target.value;
    root.querySelector("#previewCount").textContent = `${previewText.length.toLocaleString()} / 30,000`;
    if (!previewDirty) {
      previewDirty = true;
    }
  } else if (e.target.id === "pasteBox") {
    const v = e.target.value;
    root.querySelector("#pasteCount").textContent = `${v.length.toLocaleString()} / 30,000`;
    mutate((s) => { s.sop.text = v; }, { kind: "typing" });
  }
}

async function onClick(e) {
  if (e.target.closest(".dropzone")) { root.querySelector("#fileInput").click(); return; }
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const act = btn.dataset.act;

  if (act === "remove-file") {
    const i = files.findIndex((f) => f.id === btn.dataset.id);
    if (i >= 0) files.splice(i, 1);
    previewDirty = false;
    refreshPreview();
    rerender();
  } else if (act === "reset-preview") {
    previewDirty = false;
    refreshPreview();
    rerender();
  } else if (act === "use-detected") {
    useDetected();
  } else if (act === "improve-ai") {
    runAi(previewText, "file");
  } else if (act === "extract-paste") {
    const text = getState().sop.text;
    if (!text.trim()) { toast(t("pasteEmpty"), { error: true }); return; }
    if (aiReady(getState())) runAi(text, "paste");
    else extractPasteLocal(text);
  } else if (act === "extract-local") {
    const text = getState().sop.text;
    if (!text.trim()) { toast(t("pasteEmpty"), { error: true }); return; }
    extractPasteLocal(text);
  } else if (act === "demo") {
    mutate((s) => { s.sop.text = demoSop(); }, { kind: "full" });
  } else if (act === "to-steps") {
    mutate((s) => { s.stage = 2; }, { kind: "stage" });
  }
}

// ---- turning results into steps ------------------------------------------------------

/** Ask Replace / Append / Merge when steps already exist. Resolves to a mode or null. */
export function chooseImportMode(existing) {
  if (!existing) return Promise.resolve("append");
  return new Promise((resolve) => {
    let mode = null;
    openDialog({
      title: t("importModeTitle"),
      body: `<p>${esc(t("importModeBody", { n: existing }))}</p>
        <ul class="small muted" style="padding-left:18px">
          <li><strong>${esc(t("modeReplace"))}</strong> — ${esc(t("modeReplaceHelp"))}</li>
          <li><strong>${esc(t("modeAppend"))}</strong> — ${esc(t("modeAppendHelp"))}</li>
          <li><strong>${esc(t("modeMerge"))}</strong> — ${esc(t("modeMergeHelp"))}</li>
        </ul>`,
      buttons: [
        { label: t("cancel") },
        { label: t("modeReplace"), kind: "btn-danger", onClick: () => { mode = "replace"; } },
        { label: t("modeMerge"), onClick: () => { mode = "merge"; } },
        { label: t("modeAppend"), kind: "btn-primary", onClick: () => { mode = "append"; } },
      ],
      onClose: () => resolve(mode),
    });
  });
}

async function commitImport(data, { origin, sopText, sourceFiles = [] }) {
  if (!data.steps.filter((st) => !st.excluded).length) {
    toast(t("noStepsFound"), { error: true });
    return false;
  }
  const mode = await chooseImportMode(getState().steps.length);
  if (!mode) return false;
  let result;
  mutate((s) => {
    const sourceIds = new Map();
    for (const f of sourceFiles) {
      const id = newId("f");
      sourceIds.set(f.id, id);
      s.sources.push({
        id, fileName: f.name, kind: f.result.kind,
        sheetsUsed: f.include || [], docNo: f.result.meta?.docNo || "", model: f.result.meta?.model || "",
        importedAt: new Date().toISOString(),
      });
      if (!s.project.model && f.result.meta?.model) s.project.model = f.result.meta.model;
    }
    // Steps from several files each carry their own source id.
    const steps = data.steps.map((st) => ({ ...st, sourceRef: st.sourceRef && st.fileId ? `${sourceIds.get(st.fileId)}!${st.sourceRef}` : st.sourceRef }));
    result = importSteps(s, { ...data, steps }, mode, { origin, defaultGroup: s.project.process || t("defaultGroup") });
    s.sop.text = sopText;
    s.stage = 2;
  }, { kind: "full" });
  toast(t("importDone", { n: result.added, m: result.matched }));
  return true;
}

function useDetected() {
  const data = combined();
  commitImport(data, { origin: "file", sopText: previewText, sourceFiles: files.filter((f) => f.result) });
}

function extractPasteLocal(text) {
  const data = extractLocal(text, { defaultGroup: getState().project.process || t("defaultGroup") });
  commitImport(data, { origin: "manual", sopText: text });
}

async function runAi(text, from) {
  if (text.length > 30000) { toast(t("tooLongForAi"), { error: true }); return; }
  if (!(await ensureAiAllowed())) return;
  busy = true;
  rerender();
  try {
    const data = await extractSteps(text);
    busy = false;
    await commitImport(data, { origin: "ai", sopText: text, sourceFiles: from === "file" ? files.filter((f) => f.result) : [] });
  } catch (err) {
    busy = false;
    toast(`${t("aiFailed")} ${t("usingLocal")}`, { error: true });
    console.error(err);
    if (from === "paste") extractPasteLocal(text);
  } finally {
    busy = false;
    rerender();
  }
}

function demoSop() {
  return getLang() === "vi"
    ? [
      "Quy trình lắp ráp bracket (dữ liệu mẫu)",
      "1. Lấy thân bracket đặt vào đồ gá, mặt phẳng hướng lên",
      "2. Lắp 2 bu lông M6 vào lỗ mặt bích",
      "3. Siết bu lông mặt bích lực 45 Nm bằng súng siết có cài lực",
      "Lưu ý: audit lực siết 1 lần/ca bằng cờ lê lực",
      "4. Dán nhãn mã sản phẩm lên mặt bên",
      "5. Kiểm tra ngoại quan vết trầy và rò rỉ",
      "6. Đóng gói vào khay, 10 cái/khay",
    ].join("\n")
    : [
      "Bracket assembly SOP (synthetic demo data)",
      "1. Load bracket body onto fixture, flat face up",
      "2. Insert 2 M6 bolts into the flange holes",
      "3. Torque flange bolts to 45 Nm with a preset torque gun",
      "Note: torque audit once per shift with a torque wrench",
      "4. Apply product label on the side face",
      "5. Visual inspection for scratches and leaks",
      "6. Pack into tray, 10 pcs per tray",
    ].join("\n");
}

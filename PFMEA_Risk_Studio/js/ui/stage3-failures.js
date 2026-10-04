// Stage 3 — add failure modes one at a time or by pasting a table. Results
// wait in a staging area until accepted into the register as drafts.

import { getState, mutate, UNASSIGNED } from "../store.js";
import { t, getLang } from "../i18n.js";
import { esc, normText } from "../util.js";
import { rpn, band } from "../risk.js";
import { parseDelimited, guessMapping, rowsToItems, FIELDS } from "../tsv.js";
import { makeDraft, acceptDrafts } from "../rows-model.js";
import { stepLabel, orderedSteps } from "../steps-model.js";
import { aiReady, ensureAiAllowed, scoreItems } from "../ai.js";
import { stepOptions } from "./step-actions.js";
import { toast } from "./dialogs.js";

let root;
let busy = false;
let editingId = null;
// Paste tab
let pasteText = "";
let parsed = null;   // { rows, hasHeader, mapping }
let stepMap = {};    // normalised step text → step id
let defaultStep = UNASSIGNED;

export function mount(container) {
  root = container;
  root.addEventListener("click", onClick);
  root.addEventListener("change", onChange);
  root.addEventListener("input", onInput);
}

export function render(s, info = {}) {
  if (info.kind === "typing") return;
  const tab = s.ui.stage3Tab === "paste" ? "paste" : "one";
  const ai = aiReady(s);

  root.innerHTML = `
    <div class="stage-head">
      <div>
        <h2>${esc(t("s3Title"))}</h2>
        <p>${esc(t(ai ? "s3IntroAi" : "s3IntroManual"))}</p>
      </div>
      <button type="button" class="btn btn-primary" data-act="to-register" ${s.rows.length || s.drafts.length ? "" : "disabled"}>${esc(t("toRegister"))} →</button>
    </div>
    ${!s.steps.length ? `<div class="banner">⚠ ${esc(t("noStepsForFm"))}</div>` : ""}
    <div class="split-wide">
      <div class="card">
        <div class="tabs" role="tablist">
          <button type="button" role="tab" class="${tab === "one" ? "active" : ""}" aria-selected="${tab === "one"}" data-tab="one">${esc(t("tabOne"))}</button>
          <button type="button" role="tab" class="${tab === "paste" ? "active" : ""}" aria-selected="${tab === "paste"}" data-tab="paste">${esc(t("tabPaste"))}</button>
        </div>
        ${tab === "one" ? oneForm(s, ai) : pasteForm(s, ai)}
      </div>
      <aside class="sticky-side">${staging(s)}</aside>
    </div>`;
}

function oneForm(s, ai) {
  const firstStep = orderedSteps(s)[0]?.id || UNASSIGNED;
  return `
    <div class="stack" data-form="one">
      <label class="field"><span>${esc(t("processStep"))}</span>
        <select data-one="stepId">${stepOptions(s, { selected: firstStep })}</select>
      </label>
      <label class="field"><span>${esc(t("whatCouldGoWrong"))}</span>
        <textarea rows="4" data-one="text" placeholder="${esc(t("whatPlaceholder"))}"></textarea>
      </label>
      <details ${ai ? "" : "open"}>
        <summary class="small muted">${esc(t("knowDetails"))}</summary>
        <div class="stack" style="margin-top:8px">
          <label class="field"><span>${esc(t("fFailureMode"))}</span><input type="text" data-one="failureMode" /></label>
          <label class="field"><span>${esc(t("fCause"))}</span><input type="text" data-one="cause" /></label>
          <label class="field"><span>${esc(t("fEffect"))}</span><input type="text" data-one="effect" /></label>
          ${ai ? "" : `<p class="small muted" style="margin:0">${esc(t("manualScoreLater"))}</p>`}
        </div>
      </details>
      <div class="row">
        <button type="button" class="btn btn-primary" data-act="add-one" ${busy ? "disabled" : ""}>${esc(ai ? `✦ ${t("draftWithAi")}` : t("addToStaging"))}</button>
        ${busy ? `<span class="spinner"></span>` : ""}
      </div>
    </div>`;
}

function pasteForm(s, ai) {
  let mappingUi = "";
  if (parsed) {
    const width = Math.max(...parsed.rows.map((r) => r.length));
    const header = parsed.hasHeader ? parsed.rows[0] : [];
    const body = parsed.hasHeader ? parsed.rows.slice(1) : parsed.rows;
    const items = rowsToItems(parsed.rows, parsed);
    const unmatched = [...new Set(items.map((it) => it.step).filter((x) => x && !matchStep(s, x)))];
    mappingUi = `
      <label class="check small" style="margin:10px 0"><input type="checkbox" data-paste="hasHeader" ${parsed.hasHeader ? "checked" : ""}/> ${esc(t("firstRowHeader"))}</label>
      <div class="table-scroll">
        <table class="plain map-table small">
          <thead>
            <tr>${Array.from({ length: width }, (_, i) => `<th><select data-map-col="${i}" aria-label="${esc(t("columnN", { n: i + 1 }))}">
              <option value="">— ${esc(t("ignore"))} —</option>
              ${FIELDS.map((f) => `<option value="${f}" ${parsed.mapping[i] === f ? "selected" : ""}>${esc(t(`field_${f}`))}</option>`).join("")}
            </select></th>`).join("")}</tr>
            ${parsed.hasHeader ? `<tr>${Array.from({ length: width }, (_, i) => `<th title="${esc(header[i] || "")}">${esc(header[i] || "")}</th>`).join("")}</tr>` : ""}
          </thead>
          <tbody>${body.slice(0, 8).map((r) => `<tr>${Array.from({ length: width }, (_, i) => `<td title="${esc(r[i] || "")}">${esc(r[i] || "")}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>
      <p class="small muted">${esc(t("rowsRead", { n: items.length, shown: Math.min(8, body.length) }))}</p>
      <label class="field"><span>${esc(t("defaultStep"))}</span><select data-paste="defaultStep">${stepOptions(s, { selected: defaultStep })}</select></label>
      ${unmatched.length ? `
        <div class="banner banner-info" style="margin-top:10px;display:block">
          <strong>${esc(t("unmatchedSteps", { n: unmatched.length }))}</strong>
          ${unmatched.map((u) => `<label class="field" style="margin-top:6px"><span>“${esc(u)}”</span><select data-step-map="${esc(normText(u))}">${stepOptions(s, { selected: stepMap[normText(u)] || defaultStep })}</select></label>`).join("")}
        </div>` : ""}
      <div class="row" style="margin-top:12px">
        <button type="button" class="btn btn-primary" data-act="create-drafts" ${busy || !items.length ? "disabled" : ""}>${esc(ai ? t("scoreRowsAi", { n: items.length }) : t("createDrafts", { n: items.length }))}</button>
        <button type="button" class="btn btn-link" data-act="clear-paste">${esc(t("clearPaste"))}</button>
        ${busy ? `<span class="spinner"></span>` : ""}
      </div>
      ${ai ? `<p class="small muted">${esc(t("pasteKeepsYours"))}</p>` : ""}`;
  }
  return `
    <div class="stack">
      <label class="field"><span>${esc(t("pasteTable"))}</span>
        <textarea rows="${parsed ? 4 : 9}" id="pasteTable" spellcheck="false" placeholder="${esc(t("pasteTablePlaceholder"))}">${esc(pasteText)}</textarea>
      </label>
      <div class="row"><button type="button" class="btn btn-ghost" data-act="read-table">${esc(t("readTable"))}</button></div>
      ${mappingUi}
    </div>`;
}

function staging(s) {
  const lang = getLang();
  return `
    <div class="card">
      <div class="card-title">${esc(t("stagingTitle"))} <span class="chip chip-draft">${s.drafts.length}</span>
        <span class="spacer"></span>
        ${s.drafts.length ? `<button type="button" class="btn btn-primary btn-sm" data-act="accept-all">${esc(t("acceptAll"))}</button>` : ""}
      </div>
      <p class="small muted" style="margin-top:0">${esc(t("stagingHelp"))}</p>
      ${s.drafts.length ? s.drafts.map((d) => (d.id === editingId ? draftEditor(s, d) : draftCard(s, d, lang))).join("") : `<p class="empty small">${esc(t("stagingEmpty"))}</p>`}
      ${s.drafts.length > 1 ? `<button type="button" class="btn btn-link btn-sm" data-act="discard-all">${esc(t("discardAll"))}</button>` : ""}
    </div>`;
}

function stepName(s, id) {
  const st = s.steps.find((x) => x.id === id);
  return st ? stepLabel(st) : t("unassigned");
}

function draftCard(s, d) {
  const v = rpn(d);
  const b = band(d, s.project.threshold);
  const conf = typeof d.confidence === "number" ? Math.round(d.confidence * 100) : null;
  return `
    <div class="draft-card" data-draft="${d.id}">
      <div class="row small muted"><span>${esc(stepName(s, d.stepId))}</span><span class="spacer"></span>
        ${conf !== null ? `<span class="chip ${conf < 60 ? "chip-warn" : ""}" title="${esc(t("confidenceHelp"))}">${esc(t("confidence"))} ${conf}%</span>` : ""}
      </div>
      <dl>
        <dt>${esc(t("fFailureMode"))}</dt><dd>${esc(d.failureMode || "—")}</dd>
        <dt>${esc(t("fCause"))}</dt><dd>${esc(d.cause || "—")}</dd>
        <dt>${esc(t("fEffect"))}</dt><dd>${esc(d.effect || "—")}</dd>
      </dl>
      <div class="score-trio">
        ${["S", "O", "D"].map((k) => `<span class="score-pill">${k} ${d[k] ?? "—"}</span>`).join("")}
        <span class="score-pill">RPN ${v ?? "—"}</span>
        ${b ? `<span class="band band-${b}">${esc(t(`band_${b}`))}</span>` : ""}
      </div>
      ${["S", "O", "D"].some((k) => d.reasons?.[k]) ? `<ul class="reason-list">${["S", "O", "D"].filter((k) => d.reasons?.[k]).map((k) => `<li>${esc(d.reasons[k])}</li>`).join("")}</ul>` : ""}
      <div class="row" style="margin-top:8px">
        <button type="button" class="btn btn-primary btn-sm" data-act="accept">${esc(t("accept"))}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="edit">${esc(t("edit"))}</button>
        <button type="button" class="btn btn-link btn-sm" data-act="discard">${esc(t("discard"))}</button>
      </div>
    </div>`;
}

function draftEditor(s, d) {
  const scoreSel = (k) => `<label class="field"><span>${k}</span><select data-edit="${k}"><option value="">—</option>${Array.from({ length: 10 }, (_, i) => `<option ${d[k] === i + 1 ? "selected" : ""}>${i + 1}</option>`).join("")}</select></label>`;
  return `
    <div class="draft-card" data-draft="${d.id}">
      <div class="stack">
        <label class="field"><span>${esc(t("processStep"))}</span><select data-edit="stepId">${stepOptions(s, { selected: d.stepId })}</select></label>
        <label class="field"><span>${esc(t("fFailureMode"))}</span><input type="text" data-edit="failureMode" value="${esc(d.failureMode)}" /></label>
        <label class="field"><span>${esc(t("fCause"))}</span><input type="text" data-edit="cause" value="${esc(d.cause)}" /></label>
        <label class="field"><span>${esc(t("fEffect"))}</span><input type="text" data-edit="effect" value="${esc(d.effect)}" /></label>
        <label class="field"><span>${esc(t("fPrevention"))}</span><input type="text" data-edit="prevention" value="${esc(d.prevention)}" /></label>
        <label class="field"><span>${esc(t("fDetection"))}</span><input type="text" data-edit="detection" value="${esc(d.detection)}" /></label>
        <div class="row" style="flex-wrap:nowrap">${scoreSel("S")}${scoreSel("O")}${scoreSel("D")}</div>
      </div>
      <div class="row" style="margin-top:8px">
        <button type="button" class="btn btn-primary btn-sm" data-act="save-edit">${esc(t("save"))}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="cancel-edit">${esc(t("cancel"))}</button>
      </div>
    </div>`;
}

// ---- step matching for pasted rows ---------------------------------------------------

export function matchStep(s, text) {
  const n = normText(text);
  if (!n) return null;
  for (const st of s.steps) {
    if (normText(st.op) === n || normText(st.name) === n || normText(`${st.op} ${st.name}`) === n || normText(stepLabel(st)) === n) return st.id;
  }
  // "OP-20 Torque…" style: leading OP number.
  const op = /^(op[-\s]?\d+(?:\.\d+)?)/i.exec(n)?.[1];
  if (op) {
    const hit = s.steps.find((st) => normText(st.op).replace(/\s/, "-") === op.replace(/\s/, "-"));
    if (hit) return hit.id;
  }
  return null;
}

function resolveStep(s, text) {
  if (!text) return defaultStep;
  return matchStep(s, text) || stepMap[normText(text)] || defaultStep;
}

// ---- actions --------------------------------------------------------------------------

async function addOne() {
  const s = getState();
  const val = (k) => root.querySelector(`[data-one="${k}"]`)?.value.trim() || "";
  const item = { stepId: val("stepId") || UNASSIGNED, text: val("text"), failureMode: val("failureMode"), cause: val("cause"), effect: val("effect") };
  if (!item.text && !item.failureMode) { toast(t("describeFirst"), { error: true }); return; }
  item.userFilled = { failureMode: !!item.failureMode, cause: !!item.cause, effect: !!item.effect };

  if (aiReady(s)) {
    if (!(await ensureAiAllowed())) return;
    await runScoring([item], () => {
      for (const k of ["text", "failureMode", "cause", "effect"]) { const el = root.querySelector(`[data-one="${k}"]`); if (el) el.value = ""; }
    });
  } else {
    if (!item.failureMode) item.failureMode = item.text;
    mutate((st) => { st.drafts.push(makeDraft(item, { stepId: item.stepId, source: "user" })); }, { kind: "full" });
  }
}

async function createDrafts() {
  const s = getState();
  const items = rowsToItems(parsed.rows, parsed).map((it) => ({ ...it, stepId: resolveStep(s, it.step) }));
  if (aiReady(s)) {
    if (!(await ensureAiAllowed())) return;
    await runScoring(items, () => { pasteText = ""; parsed = null; });
  } else {
    mutate((st) => {
      for (const it of items) st.drafts.push(makeDraft({ ...it, failureMode: it.failureMode || it.text }, { stepId: it.stepId, source: "user" }));
    }, { kind: "full" });
    pasteText = "";
    parsed = null;
    toast(t("draftsCreated", { n: items.length }));
  }
}

async function runScoring(items, onDone) {
  busy = true;
  render(getState());
  try {
    const scored = await scoreItems(items);
    mutate((st) => { for (const it of scored) st.drafts.push(makeDraft(it, { stepId: it.stepId, source: "ai" })); }, { kind: "full" });
    onDone?.();
    toast(t("draftsCreated", { n: scored.length }));
  } catch (err) {
    console.error(err);
    toast(`${t("aiFailed")} ${t("inputKept")}`, { error: true });
  } finally {
    busy = false;
    render(getState());
  }
}

function onClick(e) {
  const tab = e.target.closest("[data-tab]");
  if (tab) { mutate((s) => { s.ui.stage3Tab = tab.dataset.tab; }, { kind: "full" }); return; }
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const draftId = btn.closest("[data-draft]")?.dataset.draft;

  switch (btn.dataset.act) {
    case "to-register": mutate((s) => { s.stage = 4; }, { kind: "stage" }); break;
    case "add-one": addOne(); break;
    case "read-table": {
      const rows = parseDelimited(pasteText);
      if (!rows.length) { toast(t("pasteEmpty"), { error: true }); return; }
      parsed = { rows, ...guessMapping(rows) };
      stepMap = {};
      render(getState());
      break;
    }
    case "clear-paste": pasteText = ""; parsed = null; render(getState()); break;
    case "create-drafts": createDrafts(); break;
    case "accept":
      mutate((s) => { acceptDrafts(s, [draftId]); }, { kind: "full" });
      break;
    case "accept-all": {
      let n = 0;
      mutate((s) => { n = acceptDrafts(s, s.drafts.map((d) => d.id)); if (!s.ui.selectedRowId && s.rows.length) s.ui.selectedRowId = s.rows.at(-1).id; }, { kind: "full" });
      toast(t("acceptedN", { n }), { action: t("toRegister"), onAction: () => mutate((s) => { s.stage = 4; }, { kind: "stage" }) });
      break;
    }
    case "discard": mutate((s) => { s.drafts = s.drafts.filter((d) => d.id !== draftId); }, { kind: "full" }); break;
    case "discard-all": mutate((s) => { s.drafts = []; }, { kind: "full" }); break;
    case "edit": editingId = draftId; render(getState()); break;
    case "cancel-edit": editingId = null; render(getState()); break;
    case "save-edit": {
      const card = btn.closest("[data-draft]");
      mutate((s) => {
        const d = s.drafts.find((x) => x.id === draftId);
        if (!d) return;
        card.querySelectorAll("[data-edit]").forEach((el) => {
          const k = el.dataset.edit;
          const v = ["S", "O", "D"].includes(k) ? (el.value ? Number(el.value) : null) : el.value.trim();
          if (d[k] !== v) {
            d[k] = v;
            if (k !== "stepId") d.userFilled = { ...d.userFilled, [k]: true };
          }
        });
      }, { kind: "full" });
      editingId = null;
      break;
    }
    default: break;
  }
}

function onChange(e) {
  const el = e.target;
  if (!parsed) return;
  if (el.dataset.mapCol !== undefined) {
    parsed.mapping[Number(el.dataset.mapCol)] = el.value || null;
    render(getState());
  } else if (el.dataset.paste === "hasHeader") {
    parsed.hasHeader = el.checked;
    render(getState());
  } else if (el.dataset.paste === "defaultStep") {
    defaultStep = el.value;
  } else if (el.dataset.stepMap !== undefined) {
    stepMap[el.dataset.stepMap] = el.value;
  }
}

function onInput(e) {
  if (e.target.id === "pasteTable") pasteText = e.target.value;
}

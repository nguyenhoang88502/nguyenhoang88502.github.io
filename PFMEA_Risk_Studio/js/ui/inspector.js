// Inspector for the selected register row: live RPN / band / rank, S/O/D
// sliders with plain-language labels and "?" tables, editable fields,
// Refine with note, Confirm and Delete.
//
// Slider moves repaint this panel synchronously and emit a "slider" mutation,
// so the register, KPI strip and Pareto follow in the same animation frame.

import { getState, mutate, findRow, logRevision, TRACKED_FIELDS, UNASSIGNED } from "../store.js";
import { t, getLang } from "../i18n.js";
import { esc, formatTime } from "../util.js";
import { rpn, band, actionPriority, ranks, suggestedAction } from "../risk.js";
import { levelLabel, dimName } from "../scales.js";
import { confirmRow, deleteRow, undoDeleteRow, isScored } from "../rows-model.js";
import { aiReady } from "../ai.js";
import { stepOptions } from "./step-actions.js";
import { showScaleDialog, confirmDialog, toast } from "./dialogs.js";

let root;
let startValue = null; // field/slider value when editing began, for the revision log
let onRefine = null;

export function mount(container, { refine } = {}) {
  root = container;
  onRefine = refine;
  root.addEventListener("input", onInput);
  root.addEventListener("change", onChange);
  root.addEventListener("click", onClick);
  root.addEventListener("focusin", (e) => {
    if (e.target.dataset.field || e.target.dataset.slider) startValue = valueOf(e.target);
  });
  root.addEventListener("pointerdown", (e) => {
    if (e.target.dataset.slider) startValue = currentRow()?.[e.target.dataset.slider] ?? null;
  });
}

function currentRow() {
  const s = getState();
  return findRow(s, s.ui.selectedRowId);
}

function valueOf(el) {
  if (el.dataset.slider) return currentRow()?.[el.dataset.slider] ?? null;
  return el.value;
}

export function render(s) {
  const row = findRow(s, s.ui.selectedRowId);
  if (!row) {
    root.innerHTML = `<div class="card empty">${esc(t("selectRowHint"))}</div>`;
    return;
  }
  const lang = getLang();
  const ai = aiReady(s);
  const history = s.revisions.filter((r) => r.rowId === row.id).slice(-6).reverse();

  root.innerHTML = `
    <div class="card inspector" data-row="${row.id}">
      <div class="row" style="margin-bottom:10px">
        ${row.status === "draft" ? `<span class="chip chip-draft">${esc(t("statusDraft"))}</span>` : `<span class="chip chip-ok">✓ ${esc(t("statusConfirmed"))}</span>`}
        ${typeof row.confidence === "number" ? `<span class="chip" title="${esc(t("confidenceHelp"))}">${esc(t("confidence"))} ${Math.round(row.confidence * 100)}%</span>` : ""}
        <span class="spacer"></span>
      </div>
      <label class="field" style="margin-bottom:12px"><span>${esc(t("processStep"))}</span>
        <select data-step-select>${stepOptions(s, { selected: row.stepId || UNASSIGNED })}</select>
      </label>

      <div class="rpn-head">
        <div>
          <div class="muted small">RPN</div>
          <div class="rpn-big" data-out="rpn"></div>
        </div>
        <div class="stack" style="gap:3px">
          <span data-out="band"></span>
          <span class="small muted" data-out="rank"></span>
          <span data-out="ap"></span>
        </div>
      </div>

      ${["S", "O", "D"].map((dim) => `
        <div class="slider-block" data-dim="${dim}">
          <div class="row">
            <span class="dim">${esc(dimName(dim, lang))}</span>
            <button type="button" class="help-btn" data-help="${dim}" aria-label="${esc(t("scaleHelp", { dim: dimName(dim, lang) }))}">?</button>
            <span class="spacer"></span>
            <span class="val" data-out="val-${dim}"></span>
          </div>
          <input type="range" min="1" max="10" step="1" data-slider="${dim}" aria-label="${esc(dimName(dim, lang))}" />
          <div class="slider-label" data-out="label-${dim}"></div>
          ${row.reasons?.[dim] ? `<div class="slider-reason">${esc(row.reasons[dim])}</div>` : ""}
        </div>`).join("")}

      <div class="stack" style="margin-top:12px">
        ${textField(row, "failureMode", t("fFailureMode"), 2)}
        ${textField(row, "cause", t("fCause"), 2)}
        ${textField(row, "effect", t("fEffect"), 2)}
        ${textField(row, "prevention", t("fPrevention"), 2)}
        ${textField(row, "detection", t("fDetection"), 2)}
        <label class="field"><span>${esc(t("fAction"))}</span>
          <textarea rows="2" data-field="action" placeholder="${esc(suggestedAction(actionPriority(row, s.project.threshold), lang, row.targetDate))}">${esc(row.action)}</textarea>
        </label>
        <div class="row" style="flex-wrap:nowrap">
          <label class="field grow"><span>${esc(t("fOwner"))}</span><input type="text" data-field="owner" value="${esc(row.owner || "")}" placeholder="${esc(s.project.defaultOwner || "")}" /></label>
          <label class="field grow"><span>${esc(t("fTargetDate"))}</span><input type="date" data-field="targetDate" value="${esc(row.targetDate || "")}" /></label>
        </div>
        <div class="row" style="flex-wrap:nowrap">
          <label class="field grow"><span>${esc(t("fControlPlan"))}</span><input type="text" data-field="controlPlan" value="${esc(row.controlPlan || "")}" /></label>
          <label class="field"><span>${esc(t("fOpenStatus"))}</span>
            <select data-field="openStatus">
              <option value="Open" ${row.openStatus !== "Closed" ? "selected" : ""}>${esc(t("open"))}</option>
              <option value="Closed" ${row.openStatus === "Closed" ? "selected" : ""}>${esc(t("closed"))}</option>
            </select>
          </label>
        </div>
      </div>

      <div class="row" style="margin-top:14px">
        <button type="button" class="btn btn-ghost" data-act="refine" ${ai ? "" : "disabled"} title="${esc(ai ? "" : t("aiOffHint"))}">✦ ${esc(t("refineWithNote"))}</button>
        <span class="spacer"></span>
        <button type="button" class="btn btn-ghost" data-act="delete-row">${esc(t("delete"))}</button>
        ${row.status === "draft" ? `<button type="button" class="btn btn-primary" data-act="confirm-row">${esc(t("confirm"))}</button>` : ""}
      </div>

      ${history.length ? `
        <details style="margin-top:12px">
          <summary class="small muted">${esc(t("history"))} (${history.length})</summary>
          <ul class="small muted" style="padding-left:18px;margin:6px 0 0">
            ${history.map((h) => `<li>${esc(formatTime(h.ts, lang))} · <strong>${esc(h.field)}</strong> ${esc(fmt(h.from))} → ${esc(fmt(h.to))} <span class="chip">${esc(h.source)}</span>${h.note ? ` — ${esc(h.note)}` : ""}</li>`).join("")}
          </ul>
        </details>` : ""}
    </div>`;
  refreshNumbers(s);
}

function fmt(v) {
  if (v === null || v === undefined || v === "") return "∅";
  const str = String(v);
  return str.length > 40 ? `${str.slice(0, 40)}…` : str;
}

function textField(row, field, label, rows) {
  return `<label class="field"><span>${esc(label)}</span><textarea rows="${rows}" data-field="${field}">${esc(row[field] || "")}</textarea></label>`;
}

/** Update the numbers only (no re-render), so a dragged slider keeps focus. */
export function refreshNumbers(s) {
  const row = findRow(s, s.ui.selectedRowId);
  if (!row || !root.querySelector(`[data-row="${row.id}"]`)) return;
  const lang = getLang();
  const v = rpn(row);
  const b = band(row, s.project.threshold);
  const ap = actionPriority(row, s.project.threshold);
  const rk = ranks(s.rows);
  const out = (k) => root.querySelector(`[data-out="${k}"]`);

  out("rpn").textContent = v ?? "—";
  out("band").className = `band band-${b || "none"}`;
  out("band").textContent = b ? t(`band_${b}`) : t("notScored");
  out("rank").textContent = rk.has(row.id) ? t("rankOf", { n: rk.get(row.id), total: rk.size }) : "";
  out("ap").innerHTML = ap ? `<span class="ap ap-${ap}">${esc(t(`ap_${ap}`))}</span> <span class="small muted">${esc(t("wvnApRule"))}</span>` : "";

  for (const dim of ["S", "O", "D"]) {
    const slider = root.querySelector(`[data-slider="${dim}"]`);
    const val = row[dim];
    const label = levelLabel(dim, val, lang);
    if (document.activeElement !== slider || val !== null) slider.value = val ?? 5;
    slider.classList.toggle("unset", val === null);
    slider.style.opacity = val === null ? "0.45" : "1";
    slider.setAttribute("aria-valuetext", label);
    out(`val-${dim}`).textContent = val ?? "—";
    out(`label-${dim}`).textContent = label;
  }
  const action = root.querySelector('[data-field="action"]');
  if (action) action.placeholder = suggestedAction(ap, lang, row.targetDate);
}

// ---- events ------------------------------------------------------------------------

function onInput(e) {
  const el = e.target;
  const id = getState().ui.selectedRowId;
  if (el.dataset.slider) {
    const dim = el.dataset.slider;
    const v = Number(el.value);
    mutate((s) => { const r = findRow(s, id); if (r) r[dim] = v; }, { kind: "slider" });
    refreshNumbers(getState());
  } else if (el.dataset.field && el.tagName !== "SELECT") {
    const f = el.dataset.field;
    mutate((s) => { const r = findRow(s, id); if (r) r[f] = el.value; }, { kind: "typing" });
  }
}

function onChange(e) {
  const el = e.target;
  const id = getState().ui.selectedRowId;
  if (el.dataset.slider) {
    const dim = el.dataset.slider;
    const to = Number(el.value);
    const from = startValue;
    startValue = to;
    if (from !== to) mutate((s) => logRevision(s, { rowId: id, field: dim, from, to, source: "user" }), { kind: "slider" });
    refreshNumbers(getState());
  } else if (el.dataset.field) {
    const f = el.dataset.field;
    const from = startValue;
    startValue = el.value;
    mutate((s) => {
      const r = findRow(s, id);
      if (!r) return;
      r[f] = el.value;
      if (TRACKED_FIELDS.includes(f) && from !== el.value) logRevision(s, { rowId: id, field: f, from, to: el.value, source: "user" });
    }, { kind: el.tagName === "SELECT" ? "full" : "typing" });
  } else if (el.hasAttribute("data-step-select")) {
    mutate((s) => {
      const r = findRow(s, id);
      if (!r) return;
      logRevision(s, { rowId: id, field: "stepId", from: r.stepId, to: el.value, source: "user" });
      r.stepId = el.value;
    }, { kind: "full" });
  }
}

async function onClick(e) {
  // A click on an unscored slider at its resting position fires no input event.
  const slider = e.target.dataset?.slider;
  if (slider && currentRow()?.[slider] === null) {
    const id = getState().ui.selectedRowId;
    const to = Number(e.target.value);
    mutate((s) => { const r = findRow(s, id); r[slider] = to; logRevision(s, { rowId: id, field: slider, from: null, to, source: "user" }); }, { kind: "slider" });
    refreshNumbers(getState());
    return;
  }
  const help = e.target.closest("[data-help]");
  if (help) { showScaleDialog(help.dataset.help, currentRow()?.[help.dataset.help] ?? null); return; }
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const id = getState().ui.selectedRowId;
  if (btn.dataset.act === "confirm-row") {
    const row = currentRow();
    if (!row || !isScored(row)) { toast(t("scoreFirst"), { error: true }); return; }
    mutate((s) => confirmRow(s, findRow(s, id)), { kind: "full" });
  } else if (btn.dataset.act === "delete-row") {
    const row = currentRow();
    if (!(await confirmDialog(t("deleteRowTitle"), t("deleteRowBody", { fm: row.failureMode || "—" }), { danger: true, okLabel: t("delete") }))) return;
    let snap;
    mutate((s) => { snap = deleteRow(s, id); s.ui.selectedRowId = null; }, { kind: "full" });
    toast(t("rowDeleted"), { action: t("undo"), onAction: () => mutate((s) => { undoDeleteRow(s, snap); s.ui.selectedRowId = snap.row.id; }, { kind: "full" }) });
  } else if (btn.dataset.act === "refine") {
    onRefine?.(id);
  }
}

// Stage 4 — the register grouped by step, the Pareto chart and the inspector.

import { getState, mutate, logRevision, UNASSIGNED } from "../store.js";
import { t } from "../i18n.js";
import { esc, html } from "../util.js";
import { rpn, band, actionPriority, rankOrder } from "../risk.js";
import { orderedSteps, stepLabel, addStep, moveStep } from "../steps-model.js";
import { confirmAllDrafts } from "../rows-model.js";
import { deleteStepFlow } from "./step-actions.js";
import { paretoSvg } from "./pareto.js";
import { openDialog, promptDialog, toast } from "./dialogs.js";
import * as inspector from "./inspector.js";

let root;
let left;
let right;
let menu = null;
let refineHandler = null;

/** Phase 5 plugs the AI refine flow in here. */
export function setRefineHandler(fn) {
  refineHandler = fn;
}

export function mount(container) {
  root = container;
  root.innerHTML = `
    <div class="stage-head" data-head></div>
    <div class="split-wide">
      <div data-left></div>
      <aside class="sticky-side" data-right></aside>
    </div>`;
  left = root.querySelector("[data-left]");
  right = root.querySelector("[data-right]");
  inspector.mount(right, { refine: (id) => refineHandler?.(id) });
  root.addEventListener("click", onClick);
  root.addEventListener("keydown", onKeyDown);
  document.addEventListener("click", (e) => { if (menu && !menu.contains(e.target) && !e.target.closest("[data-act='step-menu']")) closeMenu(); });
}

export function render(s, info = {}) {
  // Slider drags and typing in the inspector only refresh the derived views.
  const partial = info.kind === "slider" || info.kind === "typing";
  renderHead(s);
  renderLeft(s);
  if (!partial) inspector.render(s);
  else inspector.refreshNumbers(s);
}

function renderHead(s) {
  const drafts = s.rows.filter((r) => r.status === "draft").length;
  root.querySelector("[data-head]").innerHTML = `
    <div>
      <h2>${esc(t("s4Title"))}</h2>
      <p>${esc(t("s4Intro", { n: s.project.threshold }))}</p>
    </div>
    <div class="row">
      <button type="button" class="btn btn-ghost" data-act="add-fm">+ ${esc(t("addFailureModes"))}</button>
      <button type="button" class="btn btn-primary" data-act="confirm-all" ${drafts ? "" : "disabled"}>${esc(t("confirmAllDrafts", { n: drafts }))}</button>
    </div>`;
}

function sections(s) {
  const out = orderedSteps(s).map((st) => ({ id: st.id, step: st, rows: s.rows.filter((r) => r.stepId === st.id) }));
  const known = new Set(s.steps.map((st) => st.id));
  const orphans = s.rows.filter((r) => r.stepId === UNASSIGNED || !known.has(r.stepId));
  if (orphans.length) out.push({ id: UNASSIGNED, step: null, rows: orphans });
  return out;
}

function renderLeft(s) {
  const scrollY = window.scrollY;
  const th = s.project.threshold;
  const rowsById = new Map(s.rows.map((r) => [r.id, r]));
  const selectedId = s.ui.selectedRowId;

  const secs = sections(s);
  left.innerHTML = `
    <div class="register">
      ${secs.length ? secs.map((sec) => {
        const collapsed = !!s.ui.collapsed[`reg_${sec.id}`];
        const max = Math.max(0, ...sec.rows.map((r) => rpn(r) ?? 0));
        const maxBand = sec.rows.length ? band(rankOrder(sec.rows)[0], th) : null;
        const title = sec.step ? stepLabel(sec.step) || t("untitledStep") : t("unassigned");
        return `
          <section class="reg-section${collapsed ? " collapsed" : ""}" data-section="${sec.id}">
            <div class="reg-section-head" data-act="toggle-section" tabindex="0" role="button" aria-expanded="${!collapsed}">
              <span class="caret">▾</span>
              <span class="title">${esc(title)}</span>
              <span class="chip">${esc(t("nRows", { n: sec.rows.length }))}</span>
              ${max ? `<span class="band band-${maxBand || "none"}">${esc(t("maxRpn"))} ${max}</span>` : ""}
              <span class="spacer"></span>
              ${sec.step ? `<button type="button" class="btn btn-ghost btn-xs" data-act="step-menu" data-step="${sec.id}" aria-label="${esc(t("stepMenu"))}">⋯</button>` : ""}
            </div>
            <div class="reg-rows">
              ${sec.rows.length ? `
              <table class="reg">
                <colgroup><col style="width:6px"/><col/><col class="hide-sm"/><col class="hide-sm"/><col style="width:34px"/><col style="width:34px"/><col style="width:34px"/><col style="width:52px"/><col style="width:70px"/><col style="width:78px" class="hide-sm"/></colgroup>
                <thead><tr><th></th><th>${esc(t("colFm"))}</th><th class="hide-sm">${esc(t("colCause"))}</th><th class="hide-sm">${esc(t("colEffect"))}</th><th>S</th><th>O</th><th>D</th><th>RPN</th><th>AP</th><th class="hide-sm">${esc(t("colStatus"))}</th></tr></thead>
                <tbody>${sec.rows.map((r) => rowHtml(r, th, selectedId)).join("")}</tbody>
              </table>` : `<p class="small muted" style="margin:0;padding:8px 12px">${esc(t("noRowsOnStep"))}</p>`}
            </div>
          </section>`;
      }).join("") : `<div class="empty">${esc(t("registerEmpty"))}</div>`}
    </div>
    <div class="card pareto-wrap">
      <div class="card-title">${esc(t("paretoTitle"))}</div>
      ${paretoSvg(s, rowsById, selectedId)}
    </div>`;
  if (Math.abs(window.scrollY - scrollY) > 2) window.scrollTo({ top: scrollY });
}

function rowHtml(r, th, selectedId) {
  const v = rpn(r);
  const b = band(r, th);
  const ap = actionPriority(r, th);
  const num = (x) => (x ?? "—");
  return `
    <tr class="r${r.id === selectedId ? " selected" : ""}${r.status === "draft" ? " is-draft" : ""}" data-row="${r.id}" tabindex="0" aria-selected="${r.id === selectedId}">
      <td class="bandbar band-${b || "none"}" title="${esc(b ? t(`band_${b}`) : t("notScored"))}"></td>
      <td><div class="clip2">${esc(r.failureMode || "—")}</div></td>
      <td class="hide-sm"><div class="clip2 small">${esc(r.cause)}</div></td>
      <td class="hide-sm"><div class="clip2 small">${esc(r.effect)}</div></td>
      <td class="num">${num(r.S)}</td><td class="num">${num(r.O)}</td><td class="num">${num(r.D)}</td>
      <td class="num rpn">${num(v)}<div class="small muted" style="font-weight:600">${b ? esc(t(`band_${b}`)) : ""}</div></td>
      <td>${ap ? `<span class="ap ap-${ap}">${esc(t(`ap_${ap}`))}</span>` : ""}</td>
      <td class="hide-sm">${r.status === "draft" ? `<span class="chip chip-draft">${esc(t("statusDraft"))}</span>` : `<span class="chip chip-ok">${esc(t("statusConfirmed"))}</span>`}</td>
    </tr>`;
}

// ---- events ------------------------------------------------------------------------

function select(id) {
  mutate((s) => { s.ui.selectedRowId = id; }, { kind: "select" });
}

function onClick(e) {
  const bar = e.target.closest(".pareto-bar[data-row]");
  if (bar) { select(bar.dataset.row); return; }
  const tr = e.target.closest("tr.r[data-row]");
  if (tr) { select(tr.dataset.row); return; }
  const btn = e.target.closest("[data-act]");
  if (!btn || right.contains(btn)) return;

  switch (btn.dataset.act) {
    case "toggle-section": {
      if (e.target.closest("[data-act='step-menu']")) return;
      const id = btn.closest("[data-section]").dataset.section;
      mutate((s) => { s.ui.collapsed[`reg_${id}`] = !s.ui.collapsed[`reg_${id}`]; }, { kind: "full" });
      break;
    }
    case "step-menu":
      e.stopPropagation();
      openStepMenu(btn, btn.dataset.step);
      break;
    case "add-fm":
      mutate((s) => { s.stage = 3; }, { kind: "stage" });
      break;
    case "confirm-all": confirmAllFlow(); break;
    default: break;
  }
}

function onKeyDown(e) {
  if (right.contains(e.target)) return;
  const tr = e.target.closest?.("tr.r[data-row]");
  if (tr && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(tr.dataset.row); return; }
  if (tr && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
    e.preventDefault();
    const all = [...left.querySelectorAll("tr.r[data-row]")];
    const next = all[all.indexOf(tr) + (e.key === "ArrowDown" ? 1 : -1)];
    if (next) { next.focus(); select(next.dataset.row); requestAnimationFrame(() => left.querySelector(`tr[data-row="${next.dataset.row}"]`)?.focus()); }
    return;
  }
  const head = e.target.closest?.(".reg-section-head");
  if (head && (e.key === "Enter" || e.key === " ") && e.target === head) { e.preventDefault(); head.click(); }
  const bar = e.target.closest?.(".pareto-bar[data-row]");
  if (bar && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(bar.dataset.row); }
}

function confirmAllFlow() {
  const s = getState();
  const drafts = s.rows.filter((r) => r.status === "draft");
  const unscored = drafts.filter((r) => rpn(r) === null).length;
  openDialog({
    title: t("confirmAllTitle"),
    body: `<p>${esc(t("confirmAllBody", { n: drafts.length - unscored }))}</p>${unscored ? `<p class="small muted">${esc(t("confirmAllSkip", { n: unscored }))}</p>` : ""}`,
    buttons: [
      { label: t("cancel") },
      { label: t("confirmAllDrafts", { n: drafts.length - unscored }), kind: "btn-primary", onClick: () => {
        let res;
        mutate((st) => { res = confirmAllDrafts(st); }, { kind: "full" });
        toast(t("confirmedN", { n: res.confirmed }));
      } },
    ],
  });
}

// ---- step menu (Add step below / Rename / Move / Delete) ---------------------------

function closeMenu() {
  menu?.remove();
  menu = null;
}

function openStepMenu(anchor, stepId) {
  closeMenu();
  const r = anchor.getBoundingClientRect();
  menu = html(`
    <div class="menu" role="menu" style="top:${r.bottom + window.scrollY + 4}px;left:${Math.max(8, r.right + window.scrollX - 200)}px">
      <button type="button" role="menuitem" data-m="add">${esc(t("addStepBelow"))}</button>
      <button type="button" role="menuitem" data-m="rename">${esc(t("rename"))}</button>
      <button type="button" role="menuitem" data-m="move">${esc(t("moveToGroup"))}</button>
      <button type="button" role="menuitem" data-m="delete" class="danger">${esc(t("delete"))}</button>
    </div>`);
  document.body.appendChild(menu);
  menu.querySelector("button").focus();
  menu.addEventListener("keydown", (e) => {
    const items = [...menu.querySelectorAll("button")];
    const i = items.indexOf(document.activeElement);
    if (e.key === "Escape") { closeMenu(); anchor.focus(); }
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });
  menu.addEventListener("click", async (e) => {
    const m = e.target.closest("[data-m]")?.dataset.m;
    if (!m) return;
    closeMenu();
    const s = getState();
    const step = s.steps.find((st) => st.id === stepId);
    if (!step) return;
    if (m === "add") {
      const name = await promptDialog(t("addStepBelow"), { label: t("stepName") });
      if (name === null) return;
      mutate((st) => addStep(st, { groupId: step.groupId, afterId: stepId, name: name.trim() }), { kind: "full" });
    } else if (m === "rename") {
      const name = await promptDialog(t("rename"), { label: t("stepName"), value: step.name });
      if (name === null || name.trim() === step.name) return;
      mutate((st) => {
        const x = st.steps.find((y) => y.id === stepId);
        logRevision(st, { field: "step", from: x.name, to: name.trim() });
        x.name = name.trim();
      }, { kind: "full" });
    } else if (m === "move") {
      openDialog({
        title: t("moveToGroup"),
        body: `<select data-g>${s.groups.map((g) => `<option value="${g.id}" ${g.id === step.groupId ? "selected" : ""}>${esc(g.name)}</option>`).join("")}</select>`,
        buttons: [{ label: t("cancel") }, { label: t("apply"), kind: "btn-primary", onClick: (_c, d) => {
          const gid = d.querySelector("[data-g]").value;
          if (gid !== step.groupId) mutate((st) => moveStep(st, stepId, { groupId: gid }), { kind: "full" });
        } }],
      });
    } else if (m === "delete") {
      deleteStepFlow(stepId);
    }
  });
}

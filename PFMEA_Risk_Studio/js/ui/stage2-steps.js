// Stage 2 — review steps: a two-level list (group → steps) with inline edit,
// reorder (buttons, keyboard, drag across groups), insert, duplicate, delete
// with undo, multi-select, renumber, and the "checks found" sidebar.

import { getState, mutate, newId, logRevision, UNASSIGNED } from "../store.js";
import { t } from "../i18n.js";
import { esc } from "../util.js";
import {
  addGroup, addStep, duplicateStep, moveStep, nudgeStep, moveGroup,
  stepsOfGroup, rowsOfStep, ensureDefaultGroup,
} from "../steps-model.js";
import { deleteStepFlow, deleteStepsFlow, deleteGroupFlow, renumberFlow, stepOptions, sourceTooltip } from "./step-actions.js";

let root;
const selected = new Set();
let pendingFocus = null; // { stepId, field } applied after the next render
let focusValue = null;   // value of a name/op field when it gained focus, for the revision log
let drag = null;         // { type: "step"|"check", id }

export function mount(container) {
  root = container;
  root.addEventListener("click", onClick);
  root.addEventListener("input", onInput);
  root.addEventListener("change", onChange);
  root.addEventListener("keydown", onKeyDown);
  root.addEventListener("focusin", (e) => {
    if (e.target.dataset.field) focusValue = e.target.value;
  });
  root.addEventListener("mousedown", (e) => {
    const handle = e.target.closest(".drag-handle");
    if (handle) handle.closest("[draggable]").setAttribute("draggable", "true");
  });
  root.addEventListener("dragstart", onDragStart);
  root.addEventListener("dragover", onDragOver);
  root.addEventListener("dragleave", (e) => e.target.closest?.(".step-item, .group-block")?.classList.remove("drop-before", "drop-target"));
  root.addEventListener("drop", onDrop);
  root.addEventListener("dragend", () => {
    drag = null;
    root.querySelectorAll("[draggable]").forEach((el) => el.setAttribute("draggable", el.classList.contains("check-item") ? "true" : "false"));
    root.querySelectorAll(".drop-before, .drop-target, .dragging").forEach((el) => el.classList.remove("drop-before", "drop-target", "dragging"));
  });
}

export function render(s, info = {}) {
  if (info.kind === "typing") return;
  for (const id of [...selected]) if (!s.steps.some((st) => st.id === id)) selected.delete(id);
  const unassigned = s.rows.filter((r) => r.stepId === UNASSIGNED).length;

  root.innerHTML = `
    <div class="stage-head">
      <div>
        <h2>${esc(t("s2Title"))}</h2>
        <p>${esc(t("s2Intro"))}</p>
      </div>
      <button type="button" class="btn btn-primary" data-act="confirm" ${s.steps.length ? "" : "disabled"}>${esc(t("confirmSteps"))} →</button>
    </div>
    <div class="split">
      <div>
        <div class="reg-toolbar">
          <button type="button" class="btn btn-ghost btn-sm" data-act="add-group">+ ${esc(t("addGroup"))}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="add-step">+ ${esc(t("addStep"))}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="renumber" ${s.steps.length ? "" : "disabled"}>${esc(t("renumberOp"))}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="import-more">${esc(t("importMore"))}</button>
          <span class="spacer"></span>
          ${selected.size ? `
            <span class="small muted">${esc(t("nSelected", { n: selected.size }))}</span>
            <select data-act-select="move-selected" style="width:auto" aria-label="${esc(t("moveToGroup"))}">
              <option value="">${esc(t("moveToGroup"))}…</option>
              ${s.groups.map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join("")}
            </select>
            <button type="button" class="btn btn-danger btn-sm" data-act="delete-selected">${esc(t("deleteSelected"))}</button>
            <button type="button" class="btn btn-link btn-sm" data-act="clear-selection">${esc(t("clearSelection"))}</button>` : ""}
        </div>
        ${unassigned ? `<div class="banner">⚠ ${esc(t("unassignedRows", { n: unassigned }))}</div>` : ""}
        ${s.groups.length ? s.groups.map((g, gi) => groupBlock(s, g, gi)).join("") : `<div class="card empty">${esc(t("noStepsYet"))}<br/><button type="button" class="btn btn-ghost" style="margin-top:10px" data-act="add-step">+ ${esc(t("addStep"))}</button></div>`}
        <p class="small muted">${esc(t("s2Keys"))}</p>
      </div>
      <aside class="sticky-side">${checksPanel(s)}</aside>
    </div>`;

  if (pendingFocus) {
    const el = root.querySelector(`[data-step="${pendingFocus.stepId}"] [data-field="${pendingFocus.field}"]`);
    if (el) { el.focus(); el.select?.(); }
    pendingFocus = null;
  }
}

function groupBlock(s, g, gi) {
  const steps = stepsOfGroup(s, g.id);
  const collapsed = !!s.ui.collapsed[g.id];
  return `
    <section class="group-block" data-group="${g.id}">
      <div class="group-head">
        <button type="button" class="btn btn-ghost btn-xs" data-act="toggle-group" aria-expanded="${!collapsed}" aria-label="${esc(t("collapse"))}">${collapsed ? "▸" : "▾"}</button>
        <input type="text" value="${esc(g.name)}" data-group-name aria-label="${esc(t("groupName"))}" />
        <span class="chip">${steps.length}</span>
        <button type="button" class="btn btn-ghost btn-xs" data-act="group-up" ${gi === 0 ? "disabled" : ""} aria-label="${esc(t("moveUp"))}">↑</button>
        <button type="button" class="btn btn-ghost btn-xs" data-act="group-down" ${gi === s.groups.length - 1 ? "disabled" : ""} aria-label="${esc(t("moveDown"))}">↓</button>
        <button type="button" class="btn btn-ghost btn-xs" data-act="group-add-step">+ ${esc(t("step"))}</button>
        <button type="button" class="btn btn-ghost btn-xs" data-act="delete-group" aria-label="${esc(t("deleteGroup"))}">🗑</button>
      </div>
      ${collapsed ? "" : `<ul class="group-steps">${steps.map((st) => stepItem(s, st)).join("")}</ul>`}
    </section>`;
}

function stepItem(s, st) {
  const rows = rowsOfStep(s, st.id).length;
  return `
    <li class="step-item${selected.has(st.id) ? " selected" : ""}" data-step="${st.id}" draggable="false">
      <input type="checkbox" class="sel" data-act="select" ${selected.has(st.id) ? "checked" : ""} aria-label="${esc(t("selectStep"))}" />
      <span class="drag-handle" title="${esc(t("dragToMove"))}" aria-hidden="true">⋮⋮</span>
      <input type="text" class="op" value="${esc(st.op)}" data-field="op" aria-label="OP" />
      <input type="text" value="${esc(st.name)}" data-field="name" placeholder="${esc(t("stepNamePlaceholder"))}" aria-label="${esc(t("stepName"))}" />
      <span class="step-tools">
        <span class="chip" title="${esc(sourceTooltip(s, st))}">${esc(t(`origin_${st.origin || "manual"}`))}</span>
        ${st.flagged ? `<span class="chip chip-warn" title="${esc(t("flaggedHelp"))}">⚠ ${esc(t("notInSop"))}</span>` : ""}
        ${rows ? `<span class="chip" title="${esc(t("rowsOnStep"))}">${rows} FM</span>` : ""}
        <button type="button" class="btn btn-ghost btn-xs" data-act="up" aria-label="${esc(t("moveUp"))}">↑</button>
        <button type="button" class="btn btn-ghost btn-xs" data-act="down" aria-label="${esc(t("moveDown"))}">↓</button>
        <button type="button" class="btn btn-ghost btn-xs" data-act="insert" title="${esc(t("insertBelow"))}" aria-label="${esc(t("insertBelow"))}">+</button>
        <button type="button" class="btn btn-ghost btn-xs" data-act="duplicate" title="${esc(t("duplicate"))}" aria-label="${esc(t("duplicate"))}">⧉</button>
        <button type="button" class="btn btn-ghost btn-xs" data-act="delete" title="${esc(t("delete"))}" aria-label="${esc(t("delete"))}">🗑</button>
      </span>
    </li>`;
}

function checksPanel(s) {
  const checks = s.sop.checksFound;
  return `
    <div class="card">
      <div class="card-title">${esc(t("checksFound"))} <span class="chip">${checks.length}</span></div>
      <p class="small muted" style="margin-top:0">${esc(t("checksHelp"))}</p>
      ${checks.map((c) => `
        <div class="check-item" data-check="${c.id}" draggable="true">
          <div>
            <div class="small">${esc(c.text)}</div>
            <select data-check-step aria-label="${esc(t("checkStep"))}">${stepOptions(s, { selected: c.stepId || UNASSIGNED })}</select>
          </div>
          <button type="button" class="btn btn-ghost btn-xs" data-act="delete-check" aria-label="${esc(t("delete"))}">✕</button>
        </div>`).join("")}
      <div class="row" style="margin-top:10px">
        <input type="text" id="newCheck" class="grow" placeholder="${esc(t("addCheckPlaceholder"))}" style="flex:1;width:auto" />
        <button type="button" class="btn btn-ghost btn-sm" data-act="add-check">${esc(t("add"))}</button>
      </div>
    </div>`;
}

// ---- events ------------------------------------------------------------------------

const stepIdOf = (el) => el.closest("[data-step]")?.dataset.step;
const groupIdOf = (el) => el.closest("[data-group]")?.dataset.group;

function insertBelow(stepId) {
  let created;
  mutate((s) => {
    const ref = s.steps.find((st) => st.id === stepId);
    created = addStep(s, { groupId: ref.groupId, afterId: stepId });
  }, { kind: "full" });
  pendingFocus = { stepId: created.id, field: "name" };
}

function addStepTo(groupId) {
  let created;
  mutate((s) => {
    const gid = groupId || s.groups.at(-1)?.id || ensureDefaultGroup(s, t("defaultGroup")).id;
    created = addStep(s, { groupId: gid });
  }, { kind: "full" });
  pendingFocus = { stepId: created.id, field: "name" };
}

function onClick(e) {
  const btn = e.target.closest("[data-act]");
  if (!btn || btn.tagName === "SELECT") return;
  const act = btn.dataset.act;
  const stepId = stepIdOf(btn);
  const groupId = groupIdOf(btn);

  switch (act) {
    case "confirm":
      mutate((s) => { s.stage = 3; }, { kind: "stage" });
      break;
    case "add-group": {
      mutate((s) => {
        const g = addGroup(s, `${t("newGroup")} ${s.groups.length + 1}`);
        const st = addStep(s, { groupId: g.id });
        pendingFocus = { stepId: st.id, field: "name" };
      }, { kind: "full" });
      break;
    }
    case "add-step": addStepTo(null); break;
    case "group-add-step": addStepTo(groupId); break;
    case "renumber": renumberFlow(); break;
    case "import-more": mutate((s) => { s.stage = 1; }, { kind: "stage" }); break;
    case "toggle-group": mutate((s) => { s.ui.collapsed[groupId] = !s.ui.collapsed[groupId]; }, { kind: "full" }); break;
    case "group-up": mutate((s) => moveGroup(s, groupId, -1), { kind: "full" }); break;
    case "group-down": mutate((s) => moveGroup(s, groupId, 1), { kind: "full" }); break;
    case "delete-group": deleteGroupFlow(groupId); break;
    case "select":
      if (btn.checked) selected.add(stepId); else selected.delete(stepId);
      render(getState());
      break;
    case "clear-selection": selected.clear(); render(getState()); break;
    case "delete-selected":
      deleteStepsFlow([...selected]).then((done) => { if (done) { selected.clear(); render(getState()); } });
      break;
    case "up": mutate((s) => nudgeStep(s, stepId, -1), { kind: "full" }); break;
    case "down": mutate((s) => nudgeStep(s, stepId, 1), { kind: "full" }); break;
    case "insert": insertBelow(stepId); break;
    case "duplicate": {
      let created;
      mutate((s) => { created = duplicateStep(s, stepId); }, { kind: "full" });
      if (created) pendingFocus = { stepId: created.id, field: "name" };
      break;
    }
    case "delete": deleteStepFlow(stepId); break;
    case "delete-check": {
      const id = btn.closest("[data-check]").dataset.check;
      mutate((s) => { s.sop.checksFound = s.sop.checksFound.filter((c) => c.id !== id); }, { kind: "full" });
      break;
    }
    case "add-check": addCheck(); break;
    default: break;
  }
}

function addCheck() {
  const input = root.querySelector("#newCheck");
  const text = input.value.trim();
  if (!text) return;
  mutate((s) => { s.sop.checksFound.push({ id: newId("c"), text, stepId: null }); }, { kind: "full" });
}

function onInput(e) {
  const el = e.target;
  if (el.dataset.field) {
    const stepId = stepIdOf(el);
    const field = el.dataset.field;
    mutate((s) => {
      const st = s.steps.find((x) => x.id === stepId);
      if (st) st[field] = el.value;
    }, { kind: "typing" });
  } else if (el.hasAttribute("data-group-name")) {
    const groupId = groupIdOf(el);
    mutate((s) => {
      const g = s.groups.find((x) => x.id === groupId);
      if (g) g.name = el.value;
    }, { kind: "typing" });
  }
}

function onChange(e) {
  const el = e.target;
  if (el.dataset.field && focusValue !== null && focusValue !== el.value) {
    const stepId = stepIdOf(el);
    const from = focusValue;
    focusValue = el.value;
    mutate((s) => logRevision(s, { field: "step", from: `${el.dataset.field}: ${from}`, to: el.value, note: stepId }), { kind: "typing" });
  } else if (el.hasAttribute("data-check-step")) {
    const id = el.closest("[data-check]").dataset.check;
    mutate((s) => {
      const c = s.sop.checksFound.find((x) => x.id === id);
      if (c) c.stepId = el.value === UNASSIGNED ? null : el.value;
    }, { kind: "full" });
  } else if (el.dataset.actSelect === "move-selected" && el.value) {
    const gid = el.value;
    mutate((s) => { for (const id of selected) moveStep(s, id, { groupId: gid }); }, { kind: "full" });
    selected.clear();
  }
}

function onKeyDown(e) {
  const el = e.target;
  if (el.id === "newCheck" && e.key === "Enter") { e.preventDefault(); addCheck(); return; }
  if (!el.dataset.field) return;
  const stepId = stepIdOf(el);
  const mod = e.ctrlKey || e.metaKey;

  if (mod && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
    e.preventDefault();
    mutate((s) => nudgeStep(s, stepId, e.key === "ArrowUp" ? -1 : 1), { kind: "full" });
    pendingFocus = { stepId, field: el.dataset.field };
  } else if (e.key === "Enter" && el.dataset.field === "name") {
    e.preventDefault();
    insertBelow(stepId);
  } else if ((e.key === "Delete" || e.key === "Backspace") && el.dataset.field === "name" && el.value === "") {
    e.preventDefault();
    const order = getState().steps;
    const i = order.findIndex((st) => st.id === stepId);
    const prev = order[i - 1];
    deleteStepFlow(stepId);
    if (prev) pendingFocus = { stepId: prev.id, field: "name" };
  }
}

// ---- drag and drop -------------------------------------------------------------------

function onDragStart(e) {
  const check = e.target.closest?.(".check-item");
  const step = e.target.closest?.(".step-item");
  if (check) drag = { type: "check", id: check.dataset.check };
  else if (step && step.getAttribute("draggable") === "true") { drag = { type: "step", id: step.dataset.step }; step.classList.add("dragging"); }
  else return;
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", drag.id);
}

function onDragOver(e) {
  if (!drag) return;
  const item = e.target.closest(".step-item");
  const group = e.target.closest(".group-block");
  if (!item && !group) return;
  e.preventDefault();
  root.querySelectorAll(".drop-before, .drop-target").forEach((el) => el.classList.remove("drop-before", "drop-target"));
  if (drag.type === "check") (item || group).classList.add(item ? "selected" : "drop-target");
  else if (item) item.classList.add("drop-before");
  else group.classList.add("drop-target");
}

function onDrop(e) {
  if (!drag) return;
  const item = e.target.closest(".step-item");
  const group = e.target.closest(".group-block");
  if (!item && !group) return;
  e.preventDefault();
  const d = drag;
  drag = null;
  if (d.type === "check") {
    if (!item) return;
    mutate((s) => {
      const c = s.sop.checksFound.find((x) => x.id === d.id);
      if (c) c.stepId = item.dataset.step;
    }, { kind: "full" });
  } else if (item) {
    if (item.dataset.step === d.id) return;
    mutate((s) => moveStep(s, d.id, { groupId: groupIdOf(item), beforeId: item.dataset.step }), { kind: "full" });
  } else {
    mutate((s) => moveStep(s, d.id, { groupId: group.dataset.group }), { kind: "full" });
  }
}

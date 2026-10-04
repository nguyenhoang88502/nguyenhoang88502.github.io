// Step / group actions that need a dialog, shared by the Stage 2 editor and
// the Stage 4 step menu. Rows are never deleted silently: a step that has
// rows asks where they go first.

import { getState, mutate, UNASSIGNED } from "../store.js";
import { t } from "../i18n.js";
import { esc } from "../util.js";
import {
  deleteStep, undoDeleteStep, deleteGroup, undoDeleteGroup, renumber,
  rowsOfStep, stepsOfGroup, stepLabel,
} from "../steps-model.js";
import { openDialog, toast } from "./dialogs.js";

/** <option>s for every step (grouped), plus Unassigned. */
export function stepOptions(s, { exclude = [], selected = null, withUnassigned = true } = {}) {
  let out = withUnassigned ? `<option value="${UNASSIGNED}" ${selected === UNASSIGNED ? "selected" : ""}>${esc(t("unassigned"))}</option>` : "";
  for (const g of s.groups) {
    const steps = stepsOfGroup(s, g.id).filter((st) => !exclude.includes(st.id));
    if (!steps.length) continue;
    out += `<optgroup label="${esc(g.name)}">${steps.map((st) => `<option value="${st.id}" ${selected === st.id ? "selected" : ""}>${esc(stepLabel(st) || t("untitledStep"))}</option>`).join("")}</optgroup>`;
  }
  return out;
}

/** Ask where rows go. Resolves to a step id / UNASSIGNED, or null when cancelled. */
function askRowTarget(title, message, s, exclude) {
  return new Promise((resolve) => {
    let target = null;
    openDialog({
      title,
      body: `<p>${esc(message)}</p>
        <label class="field"><span>${esc(t("moveRowsTo"))}</span>
          <select data-target>${stepOptions(s, { exclude, selected: UNASSIGNED })}</select>
        </label>`,
      buttons: [
        { label: t("cancel") },
        { label: t("moveAndDelete"), kind: "btn-danger", onClick: (_c, d) => { target = d.querySelector("[data-target]").value; } },
      ],
      onClose: () => resolve(target),
    });
  });
}

export async function deleteStepFlow(stepId) {
  const s = getState();
  const step = s.steps.find((st) => st.id === stepId);
  if (!step) return;
  const n = rowsOfStep(s, stepId).length + s.drafts.filter((r) => r.stepId === stepId).length;
  if (!n) {
    let snap;
    mutate((st) => { snap = deleteStep(st, stepId); }, { kind: "full" });
    toast(t("stepDeleted", { name: stepLabel(step) || t("untitledStep") }), {
      action: t("undo"),
      onAction: () => mutate((st) => undoDeleteStep(st, snap), { kind: "full" }),
    });
    return;
  }
  const target = await askRowTarget(t("deleteStepTitle"), t("deleteStepRows", { n, name: stepLabel(step) }), s, [stepId]);
  if (!target) return;
  mutate((st) => { deleteStep(st, stepId, target); }, { kind: "full" });
  toast(t("rowsMoved", { n }));
}

/** Delete several steps; if any has rows, ask once where all their rows go. */
export async function deleteStepsFlow(ids) {
  const s = getState();
  const n = ids.reduce((sum, id) => sum + rowsOfStep(s, id).length + s.drafts.filter((r) => r.stepId === id).length, 0);
  let target = UNASSIGNED;
  if (n) {
    target = await askRowTarget(t("deleteStepsTitle", { n: ids.length }), t("deleteStepsRows", { n }), s, ids);
    if (!target) return false;
  }
  let snaps = [];
  mutate((st) => { snaps = ids.map((id) => deleteStep(st, id, target)); }, { kind: "full" });
  if (!n) {
    toast(t("stepsDeleted", { n: ids.length }), {
      action: t("undo"),
      onAction: () => mutate((st) => { for (const sn of [...snaps].reverse()) undoDeleteStep(st, sn); }, { kind: "full" }),
    });
  }
  return true;
}

export async function deleteGroupFlow(groupId) {
  const s = getState();
  const group = s.groups.find((g) => g.id === groupId);
  if (!group) return;
  const steps = stepsOfGroup(s, groupId);
  if (!steps.length) {
    let snap;
    mutate((st) => { snap = deleteGroup(st, groupId); }, { kind: "full" });
    toast(t("groupDeleted", { name: group.name }), { action: t("undo"), onAction: () => mutate((st) => undoDeleteGroup(st, snap), { kind: "full" }) });
    return;
  }
  const ids = steps.map((st) => st.id);
  const rows = ids.reduce((sum, id) => sum + rowsOfStep(s, id).length, 0);
  const otherGroups = s.groups.filter((g) => g.id !== groupId);

  openDialog({
    title: t("deleteGroupTitle", { name: group.name }),
    body: `<p>${esc(t("deleteGroupBody", { n: steps.length, r: rows }))}</p>
      ${otherGroups.length ? `
      <label class="check" style="margin-bottom:6px"><input type="radio" name="gmode" value="move" checked /> ${esc(t("moveStepsToGroup"))}</label>
      <select data-group style="margin-bottom:12px">${otherGroups.map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join("")}</select>` : ""}
      <label class="check" style="margin-bottom:6px"><input type="radio" name="gmode" value="delete" ${otherGroups.length ? "" : "checked"} /> ${esc(t("deleteStepsToo"))}</label>
      ${rows ? `<label class="field"><span>${esc(t("moveRowsTo"))}</span><select data-target>${stepOptions(s, { exclude: ids, selected: UNASSIGNED })}</select></label>` : ""}`,
    buttons: [
      { label: t("cancel") },
      {
        label: t("deleteGroup"), kind: "btn-danger",
        onClick: (_c, d) => {
          const mode = d.querySelector("input[name=gmode]:checked")?.value || "delete";
          const moveStepsTo = mode === "move" ? d.querySelector("[data-group]").value : null;
          const moveRowsTo = d.querySelector("[data-target]")?.value || UNASSIGNED;
          mutate((st) => { deleteGroup(st, groupId, { moveStepsTo, moveRowsTo }); }, { kind: "full" });
        },
      },
    ],
  });
}

export function renumberFlow() {
  const s = getState();
  openDialog({
    title: t("renumberTitle"),
    body: `<p>${esc(t("renumberBody"))}</p>
      <label class="check"><input type="checkbox" data-two ${s.groups.length > 1 ? "checked" : ""}/> ${esc(t("renumberTwoLevel"))}</label>`,
    buttons: [
      { label: t("cancel") },
      { label: t("renumber"), kind: "btn-primary", onClick: (_c, d) => {
        const twoLevel = d.querySelector("[data-two]").checked;
        mutate((st) => renumber(st, { twoLevel }), { kind: "full" });
      } },
    ],
  });
}

/** Tooltip text for a step's source chip: "WI.xlsx › CĐ2 › I23". */
export function sourceTooltip(s, step) {
  if (!step.sourceRef) return step.origin === "manual" ? t("originManual") : "";
  const [srcId, ...rest] = step.sourceRef.split("!");
  const src = s.sources.find((x) => x.id === srcId);
  const parts = src ? [src.fileName, ...rest] : step.sourceRef.split("!");
  return parts.join(" › ");
}

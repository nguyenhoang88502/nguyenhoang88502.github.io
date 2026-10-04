// Step and group mutations shared by Stage 1 (import), Stage 2 (editor) and
// the Stage 4 step menu. Every function mutates the state object it is given;
// call them inside `mutate`. Rows are never deleted here: rows of a removed
// step are moved to another step or to Unassigned.

import { newId, logRevision, UNASSIGNED } from "./store.js";
import { normText } from "./util.js";

export function stepLabel(step) {
  return [step.op, step.name].filter(Boolean).join(" · ");
}

export function stepsOfGroup(s, groupId) {
  return s.steps.filter((st) => st.groupId === groupId);
}

export function rowsOfStep(s, stepId) {
  return s.rows.filter((r) => r.stepId === stepId);
}

/** Group order follows s.groups; steps keep their array order inside each group. */
export function orderedSteps(s) {
  const out = [];
  for (const g of s.groups) for (const st of s.steps) if (st.groupId === g.id) out.push(st);
  // Steps whose group vanished still need to be reachable.
  for (const st of s.steps) if (!s.groups.some((g) => g.id === st.groupId)) out.push(st);
  return out;
}

/** Keep s.steps physically in display order so "array order = order" holds. */
export function normalizeOrder(s) {
  s.steps = orderedSteps(s);
}

export function addGroup(s, name, index = s.groups.length) {
  const g = { id: newId("g"), name };
  s.groups.splice(index, 0, g);
  logRevision(s, { field: "step", from: null, to: `group added: ${name}` });
  return g;
}

export function ensureDefaultGroup(s, name) {
  return s.groups[0] || addGroup(s, name);
}

/** Insert a step after `afterId` (or at the end of the group). */
export function addStep(s, { groupId, name = "", op = "", afterId = null, origin = "manual", sourceQuote = "", sourceRef = "" }) {
  const step = { id: newId("s"), groupId, op, name, sourceQuote, sourceRef, origin, flagged: false };
  let index;
  if (afterId) {
    index = s.steps.findIndex((st) => st.id === afterId) + 1;
  } else {
    const inGroup = s.steps.map((st, i) => [st, i]).filter(([st]) => st.groupId === groupId);
    index = inGroup.length ? inGroup.at(-1)[1] + 1 : s.steps.length;
  }
  s.steps.splice(index, 0, step);
  normalizeOrder(s);
  logRevision(s, { field: "step", from: null, to: `added: ${stepLabel(step) || "(new step)"}` });
  return step;
}

export function duplicateStep(s, stepId) {
  const src = s.steps.find((st) => st.id === stepId);
  if (!src) return null;
  return addStep(s, { groupId: src.groupId, name: src.name, op: src.op, afterId: src.id, origin: "manual" });
}

/**
 * Remove a step. Its rows go to `moveRowsTo` (a step id or UNASSIGNED).
 * Returns an undo snapshot for the toast.
 */
export function deleteStep(s, stepId, moveRowsTo = UNASSIGNED) {
  const index = s.steps.findIndex((st) => st.id === stepId);
  if (index < 0) return null;
  const [step] = s.steps.splice(index, 1);
  const movedRows = [];
  for (const r of s.rows) {
    if (r.stepId === stepId) { r.stepId = moveRowsTo; movedRows.push(r.id); }
  }
  for (const r of s.drafts) if (r.stepId === stepId) r.stepId = moveRowsTo;
  const checks = [];
  for (const c of s.sop.checksFound) if (c.stepId === stepId) { c.stepId = null; checks.push(c); }
  logRevision(s, { field: "step", from: stepLabel(step), to: null, note: movedRows.length ? `${movedRows.length} row(s) moved` : "" });
  return { step, index, movedRows, checks };
}

export function undoDeleteStep(s, snap) {
  if (!snap) return;
  s.steps.splice(Math.min(snap.index, s.steps.length), 0, snap.step);
  for (const r of s.rows) if (snap.movedRows.includes(r.id)) r.stepId = snap.step.id;
  for (const c of snap.checks) c.stepId = snap.step.id;
  normalizeOrder(s);
  logRevision(s, { field: "step", from: null, to: `restored: ${stepLabel(snap.step)}` });
}

/** Move a step to another group and/or position (before `beforeId`, or group end). */
export function moveStep(s, stepId, { groupId, beforeId = null }) {
  const index = s.steps.findIndex((st) => st.id === stepId);
  if (index < 0) return;
  const [step] = s.steps.splice(index, 1);
  const fromGroup = step.groupId;
  step.groupId = groupId;
  let at = beforeId ? s.steps.findIndex((st) => st.id === beforeId) : -1;
  if (at < 0) {
    const last = s.steps.map((st, i) => [st, i]).filter(([st]) => st.groupId === groupId).at(-1);
    at = last ? last[1] + 1 : s.steps.length;
  }
  s.steps.splice(at, 0, step);
  normalizeOrder(s);
  if (fromGroup !== groupId) logRevision(s, { field: "step", from: stepLabel(step), to: `moved to ${s.groups.find((g) => g.id === groupId)?.name || "?"}` });
}

/** ↑ / ↓ inside the flattened order; at a group edge the step crosses into the neighbour group. */
export function nudgeStep(s, stepId, dir) {
  const order = orderedSteps(s);
  const i = order.findIndex((st) => st.id === stepId);
  const step = order[i];
  if (!step) return;
  const near = order[i + dir];
  if (!near) {
    const gi = s.groups.findIndex((g) => g.id === step.groupId);
    const ng = s.groups[gi + dir];
    if (ng) moveStep(s, stepId, { groupId: ng.id, beforeId: dir > 0 ? stepsOfGroup(s, ng.id)[0]?.id ?? null : null });
    return;
  }
  if (dir < 0) {
    // Same group: go before the previous step. Group edge: end of the previous group.
    moveStep(s, stepId, { groupId: near.groupId, beforeId: near.groupId === step.groupId ? near.id : null });
  } else if (near.groupId === step.groupId) {
    const after = order[i + 2];
    moveStep(s, stepId, { groupId: step.groupId, beforeId: after && after.groupId === step.groupId ? after.id : null });
  } else {
    moveStep(s, stepId, { groupId: near.groupId, beforeId: near.id });
  }
}

export function moveGroup(s, groupId, dir) {
  const i = s.groups.findIndex((g) => g.id === groupId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= s.groups.length) return;
  [s.groups[i], s.groups[j]] = [s.groups[j], s.groups[i]];
  normalizeOrder(s);
}

/** Delete a group; its steps move to `moveStepsTo` or are deleted (rows → `moveRowsTo`). */
export function deleteGroup(s, groupId, { moveStepsTo = null, moveRowsTo = UNASSIGNED } = {}) {
  const gi = s.groups.findIndex((g) => g.id === groupId);
  if (gi < 0) return null;
  const [group] = s.groups.splice(gi, 1);
  const steps = stepsOfGroup(s, groupId);
  const snaps = [];
  if (moveStepsTo) {
    for (const st of steps) st.groupId = moveStepsTo;
    normalizeOrder(s);
  } else {
    for (const st of steps) snaps.push(deleteStep(s, st.id, moveRowsTo));
  }
  logRevision(s, { field: "step", from: `group: ${group.name}`, to: null });
  return { group, index: gi, snaps, movedSteps: moveStepsTo ? steps.map((st) => st.id) : [] };
}

export function undoDeleteGroup(s, snap) {
  if (!snap) return;
  s.groups.splice(Math.min(snap.index, s.groups.length), 0, snap.group);
  for (const st of s.steps) if (snap.movedSteps.includes(st.id)) st.groupId = snap.group.id;
  for (const sn of [...snap.snaps].reverse()) undoDeleteStep(s, sn);
  normalizeOrder(s);
}

/**
 * Rewrite OP numbers as 10, 20, 30… in list order. With `twoLevel`, groups
 * get 10, 20… and their steps 10.1, 10.2… Rows keep their step by id.
 */
export function renumber(s, { twoLevel = false, prefix = "OP-" } = {}) {
  normalizeOrder(s);
  if (twoLevel) {
    s.groups.forEach((g, gi) => {
      stepsOfGroup(s, g.id).forEach((st, si) => { st.op = `${prefix}${(gi + 1) * 10}.${si + 1}`; });
    });
  } else {
    s.steps.forEach((st, i) => { st.op = `${prefix}${(i + 1) * 10}`; });
  }
  logRevision(s, { field: "step", from: null, to: "renumbered" });
}

// ---- import ---------------------------------------------------------------------

/**
 * Bring extracted steps into state.
 * @param {object} s state
 * @param {{groups:{name}[], steps:{group, name, op?, sourceQuote?, sourceRef?, excluded?, flagged?}[],
 *          checks:{text, stepIndex}[]}} data
 * @param {"replace"|"append"|"merge"} mode
 * @param {{origin?: "file"|"ai"|"manual", sourceId?: string, defaultGroup?: string}} opts
 * @returns {{added:number, matched:number}}
 */
export function importSteps(s, data, mode = "append", opts = {}) {
  const origin = opts.origin || "manual";
  const fresh = data.steps.map((st, i) => ({ ...st, _i: i })).filter((st) => !st.excluded && String(st.name || "").trim());

  if (mode === "replace") {
    for (const st of [...s.steps]) deleteStep(s, st.id, UNASSIGNED);
    s.groups = [];
    s.sop.checksFound = [];
  }

  const groupIdByName = new Map();
  const groupFor = (name) => {
    const key = name || opts.defaultGroup || "Process";
    if (groupIdByName.has(key)) return groupIdByName.get(key);
    let g = mode === "append" ? null : s.groups.find((x) => normText(x.name) === normText(key));
    if (!g) {
      g = { id: newId("g"), name: key };
      s.groups.push(g);
    }
    groupIdByName.set(key, g.id);
    return g.id;
  };

  const existingByName = new Map(s.steps.map((st) => [normText(st.name), st]));
  const stepIdByIndex = new Map();
  let added = 0;
  let matched = 0;
  let n = s.steps.length;

  for (const st of fresh) {
    if (mode === "merge") {
      const hit = existingByName.get(normText(st.name));
      if (hit) { stepIdByIndex.set(st._i, hit.id); matched++; continue; }
    }
    n++;
    const step = {
      id: newId("s"),
      groupId: groupFor(st.group),
      op: String(st.op || "").trim() || `OP-${n * 10}`,
      name: String(st.name).trim(),
      sourceQuote: st.sourceQuote || "",
      sourceRef: st.sourceRef ? (opts.sourceId ? `${opts.sourceId}!${st.sourceRef}` : st.sourceRef) : "",
      origin,
      flagged: !!st.flagged,
    };
    s.steps.push(step);
    stepIdByIndex.set(st._i, step.id);
    added++;
  }
  normalizeOrder(s);

  for (const c of data.checks || []) {
    const text = String(c.text || "").trim();
    if (!text) continue;
    const stepId = c.stepIndex === null || c.stepIndex === undefined ? null : stepIdByIndex.get(c.stepIndex) ?? null;
    if (s.sop.checksFound.some((x) => normText(x.text) === normText(text) && x.stepId === stepId)) continue;
    s.sop.checksFound.push({ id: newId("c"), text, stepId });
  }

  logRevision(s, { field: "step", from: null, to: `import (${mode}): ${added} added${matched ? `, ${matched} matched` : ""}` });
  return { added, matched };
}

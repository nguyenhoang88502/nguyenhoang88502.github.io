import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultState } from "../js/persist.js";
import { emptyRow, UNASSIGNED } from "../js/store.js";
import {
  importSteps, deleteStep, undoDeleteStep, moveStep, nudgeStep, renumber,
  deleteGroup, undoDeleteGroup, orderedSteps, addStep, duplicateStep,
} from "../js/steps-model.js";
import { extractLocal } from "../js/extract-local.js";

function seeded() {
  const s = defaultState();
  importSteps(s, {
    groups: [{ name: "Body" }, { name: "Cover" }],
    steps: [
      { group: "Body", name: "Load bracket" },
      { group: "Body", name: "Insert bolts" },
      { group: "Body", name: "Torque bolts" },
      { group: "Cover", name: "Place cover" },
      { group: "Cover", name: "Press cover" },
    ],
    checks: [{ text: "torque audit", stepIndex: 2 }],
  });
  return s;
}

const names = (s) => orderedSteps(s).map((st) => st.name);

test("import numbers steps OP-10… and attaches checks", () => {
  const s = seeded();
  assert.deepEqual(s.steps.map((st) => st.op), ["OP-10", "OP-20", "OP-30", "OP-40", "OP-50"]);
  assert.equal(s.groups.length, 2);
  assert.equal(s.sop.checksFound[0].stepId, s.steps[2].id);
});

test("synthetic SOP of 6 numbered lines → 6 steps OP-10…OP-60", () => {
  const s = defaultState();
  const sop = "1. Load bracket\n2. Insert bolts\n3. Torque bolts to 45 Nm\n4. Place cover\n5. Press cover\n6. Pack";
  importSteps(s, extractLocal(sop), "append");
  assert.deepEqual(s.steps.map((st) => st.op), ["OP-10", "OP-20", "OP-30", "OP-40", "OP-50", "OP-60"]);
});

test("deleting a step with 2 rows reassigns them — never loses them", () => {
  const s = seeded();
  const [a, b] = s.steps;
  s.rows.push({ ...emptyRow(a.id), failureMode: "fm1" }, { ...emptyRow(a.id), failureMode: "fm2" });
  deleteStep(s, a.id, b.id);
  assert.equal(s.rows.length, 2);
  assert.ok(s.rows.every((r) => r.stepId === b.id));

  const c = s.steps.find((st) => st.name === "Torque bolts");
  s.rows.push(emptyRow(c.id));
  deleteStep(s, c.id); // default target
  assert.equal(s.rows.at(-1).stepId, UNASSIGNED);
  assert.equal(s.rows.length, 3);
});

test("undo restores a deleted empty step at its place", () => {
  const s = seeded();
  const before = names(s);
  const snap = deleteStep(s, s.steps[1].id);
  assert.equal(s.steps.length, 4);
  undoDeleteStep(s, snap);
  assert.deepEqual(names(s), before);
});

test("move across groups and nudge over a group edge", () => {
  const s = seeded();
  const cover = s.groups[1];
  const torque = s.steps.find((st) => st.name === "Torque bolts");
  moveStep(s, torque.id, { groupId: cover.id, beforeId: s.steps.find((st) => st.name === "Press cover").id });
  assert.deepEqual(names(s), ["Load bracket", "Insert bolts", "Place cover", "Torque bolts", "Press cover"]);
  assert.equal(torque.groupId, cover.id);

  const place = s.steps.find((st) => st.name === "Place cover");
  nudgeStep(s, place.id, -1); // first in Cover → last in Body
  assert.equal(place.groupId, s.groups[0].id);
  assert.deepEqual(names(s), ["Load bracket", "Insert bolts", "Place cover", "Torque bolts", "Press cover"]);
  nudgeStep(s, place.id, -1);
  assert.deepEqual(names(s), ["Load bracket", "Place cover", "Insert bolts", "Torque bolts", "Press cover"]);
  nudgeStep(s, place.id, 1);
  nudgeStep(s, place.id, 1); // last in Body → first in Cover
  assert.equal(place.groupId, cover.id);
  assert.deepEqual(names(s), ["Load bracket", "Insert bolts", "Place cover", "Torque bolts", "Press cover"]);
});

test("insert below and duplicate keep order", () => {
  const s = seeded();
  const first = s.steps[0];
  addStep(s, { groupId: first.groupId, afterId: first.id, name: "New" });
  duplicateStep(s, first.id);
  assert.deepEqual(names(s).slice(0, 4), ["Load bracket", "Load bracket", "New", "Insert bolts"]);
});

test("renumber flat and two-level; rows stay linked by id", () => {
  const s = seeded();
  const r = emptyRow(s.steps[3].id);
  s.rows.push(r);
  renumber(s);
  assert.deepEqual(s.steps.map((st) => st.op), ["OP-10", "OP-20", "OP-30", "OP-40", "OP-50"]);
  renumber(s, { twoLevel: true });
  assert.deepEqual(s.steps.map((st) => st.op), ["OP-10.1", "OP-10.2", "OP-10.3", "OP-20.1", "OP-20.2"]);
  assert.equal(s.steps.find((st) => st.id === r.stepId).name, "Place cover");
});

test("delete group: move its steps, or delete them with rows moved; undo", () => {
  const s = seeded();
  const [body, cover] = s.groups;
  s.rows.push(emptyRow(s.steps[3].id));
  const snap = deleteGroup(s, cover.id, { moveStepsTo: body.id });
  assert.equal(s.groups.length, 1);
  assert.equal(s.steps.length, 5);
  undoDeleteGroup(s, snap);
  assert.equal(s.groups.length, 2);
  assert.equal(s.steps.filter((st) => st.groupId === cover.id).length, 2);

  deleteGroup(s, cover.id, { moveRowsTo: s.steps[0].id });
  assert.equal(s.steps.length, 3);
  assert.equal(s.rows[0].stepId, s.steps[0].id);
});

test("import modes: replace sends rows to Unassigned, merge matches by name", () => {
  const s = seeded();
  s.rows.push(emptyRow(s.steps[0].id));
  const res = importSteps(s, { groups: [{ name: "Cover" }], steps: [{ group: "Cover", name: "press  COVER" }, { group: "Cover", name: "Label" }], checks: [] }, "merge");
  assert.deepEqual(res, { added: 1, matched: 1 });
  assert.equal(s.steps.length, 6);
  assert.equal(s.steps.find((st) => st.name === "Label").groupId, s.groups[1].id);

  importSteps(s, { groups: [], steps: [{ group: "New", name: "Only step" }], checks: [] }, "replace");
  assert.equal(s.steps.length, 1);
  assert.equal(s.groups.length, 1);
  assert.equal(s.rows[0].stepId, UNASSIGNED);

  importSteps(s, { groups: [], steps: [{ group: "New", name: "Another" }], checks: [] }, "append");
  assert.equal(s.groups.length, 2, "append always makes new groups");
  assert.ok(s.revisions.some((r) => r.field === "step"));
});

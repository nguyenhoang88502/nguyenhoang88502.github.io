import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDelimited, guessMapping, rowsToItems, guessDelimiter } from "../js/tsv.js";

test("TSV from the Excel clipboard, with a quoted multi-line cell", () => {
  const text = 'Step\tFailure mode\tCause\r\nOP-10\t"Part not seated\r\nfully"\tFixture worn\r\nOP-20\tLoose bolt\t"""Quick"" torque"\r\n';
  const rows = parseDelimited(text);
  assert.equal(rows.length, 3);
  assert.equal(rows[1][1], "Part not seated\nfully");
  assert.equal(rows[2][2], '"Quick" torque', "doubled quotes inside a quoted cell");
});

test("CSV and semicolon CSV", () => {
  assert.deepEqual(parseDelimited('a,"b, c",d\n1,2,3'), [["a", "b, c", "d"], ["1", "2", "3"]]);
  assert.equal(guessDelimiter("a;b;c\n1;2;3"), ";");
  assert.deepEqual(parseDelimited("a;b\n1;2"), [["a", "b"], ["1", "2"]]);
});

test("WVN headers map to fields", () => {
  const header = ["No.", "Item / Function", "Potential Failure Mode(s)", "Potential Effect(s) of Failure", "Sev", "Potential Cause(s)/ Mechanism(s) of Failure", "Prob", "Current Design Controls", "Det", "RPN", "Recommended Action(s)", "Responsibility & Target Completion Date", "Actions Taken", "New Sev"];
  const { hasHeader, mapping } = guessMapping([header]);
  assert.equal(hasHeader, true);
  assert.deepEqual(mapping, [null, "step", "failureMode", "effect", "S", "cause", "O", "detection", "D", null, "action", "owner", null, null]);
});

test("Vietnamese headers map to fields", () => {
  const { mapping } = guessMapping([["Công đoạn", "Dạng lỗi", "Nguyên nhân", "Ảnh hưởng", "Mức độ nghiêm trọng", "Tần suất", "Khả năng phát hiện"]]);
  assert.deepEqual(mapping, ["step", "failureMode", "cause", "effect", "S", "O", "D"]);
});

test("rowsToItems keeps user cells, marks userFilled, validates scores", () => {
  const rows = [
    ["Step", "Failure mode", "Cause", "Effect", "S", "O", "D"],
    ["OP-20", "Loose bolt", "", "Rattle", "7", "11", ""],
    ["", "", "", "", "", "", ""],
    ["OP-30", "", "Gauge not calibrated", "", "", "", "6"],
  ];
  const items = rowsToItems(rows, guessMapping(rows));
  assert.equal(items.length, 2);
  assert.equal(items[0].step, "OP-20");
  assert.equal(items[0].S, 7);
  assert.equal(items[0].O, null, "11 is out of range");
  assert.deepEqual(items[0].userFilled, { failureMode: true, effect: true, S: true });
  assert.deepEqual(items[1].userFilled, { cause: true, D: true });
});

test("headerless paste guesses FM / cause / effect by position", () => {
  const rows = [["Loose bolt", "Worn bit", "Rattle"]];
  const g = guessMapping(rows);
  assert.equal(g.hasHeader, false);
  const [item] = rowsToItems(rows, g);
  assert.equal(item.failureMode, "Loose bolt");
  assert.equal(item.effect, "Rattle");
});

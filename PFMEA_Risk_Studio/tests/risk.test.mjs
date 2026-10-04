import { test } from "node:test";
import assert from "node:assert/strict";
import { rpn, band, actionPriority, rankOrder, ranks, kpis, pareto, suggestedAction } from "../js/risk.js";
import { levelLabel, scaleTable } from "../js/scales.js";

const row = (id, S, O, D, extra = {}) => ({ id, S, O, D, status: "confirmed", ...extra });

test("rpn is null unless S, O and D are all integers 1–10", () => {
  assert.equal(rpn(row("a", 7, 5, 6)), 210);
  assert.equal(rpn(row("a", null, 5, 6)), null);
  assert.equal(rpn(row("a", 7, 0, 6)), null);
  assert.equal(rpn(row("a", 7, 11, 6)), null);
  assert.equal(rpn(row("a", 7, 5.5, 6)), null);
  assert.equal(rpn(row("a", "7", 5, 6)), null);
  assert.equal(rpn(null), null);
});

test("band thresholds", () => {
  assert.equal(band(row("a", 5, 5, 8)), "red");      // 200
  assert.equal(band(row("a", 5, 6, 6)), "orange");   // 180 > 100
  assert.equal(band(row("a", 5, 5, 4)), "amber");    // 100 is not > 100
  assert.equal(band(row("a", 5, 5, 2)), "amber");    // 50
  assert.equal(band(row("a", 7, 7, 1)), "green");    // 49
  assert.equal(band(row("a", 3, 4, 4)), "green");    // 48
  assert.equal(band(row("a", null, 4, 4)), null);
});

test("band respects a custom threshold", () => {
  assert.equal(band(row("a", 5, 5, 4), 80), "orange");
  assert.equal(band(row("a", 5, 6, 6), 190), "amber");
});

test("severity 9+ is red unless O ≤ 2 and D ≤ 3", () => {
  assert.equal(band(row("a", 9, 1, 1)), "green");
  assert.equal(band(row("a", 9, 2, 3)), "amber", "S=9,O=2,D=3 → RPN 54, not red");
  assert.equal(band(row("a", 9, 2, 4)), "red");
  assert.equal(band(row("a", 9, 3, 1)), "red");
  assert.equal(band(row("a", 10, 1, 1)), "green");
  assert.equal(band(row("a", 10, 1, 4)), "red");
});

test("WVN AP rule", () => {
  assert.equal(actionPriority(row("a", 5, 5, 8)), "High");   // red
  assert.equal(actionPriority(row("a", 5, 6, 6)), "High");   // orange
  assert.equal(actionPriority(row("a", 5, 5, 2)), "Medium"); // amber
  assert.equal(actionPriority(row("a", 7, 1, 7)), "Medium"); // green by RPN 49, but S≥7 and D≥7
  assert.equal(actionPriority(row("a", 7, 1, 6)), "Low");
  assert.equal(actionPriority(row("a", 2, 2, 2)), "Low");
  assert.equal(actionPriority(row("a", 2, null, 2)), null);
});

test("rank: RPN descending, ties broken by S then O, unscored last", () => {
  const rows = [
    row("low", 2, 2, 2),       // 8
    row("tieO", 6, 5, 4),      // 120, S6 O5
    row("none", null, 3, 3),
    row("tieS", 8, 3, 5),      // 120, S8
    row("tieO2", 6, 4, 5),     // 120, S6 O4
    row("top", 9, 5, 6),       // 270
  ];
  assert.deepEqual(rankOrder(rows).map((r) => r.id), ["top", "tieS", "tieO", "tieO2", "low", "none"]);
  const r = ranks(rows);
  assert.equal(r.get("top"), 1);
  assert.equal(r.get("tieO2"), 4);
  assert.equal(r.has("none"), false);
});

test("kpis", () => {
  const rows = [
    row("a", 5, 6, 6),                      // 180
    row("b", 2, 2, 5, { status: "draft" }), // 20
    row("c", null, 2, 2, { status: "draft" }),
  ];
  const k = kpis(rows, { threshold: 100, staged: 3 });
  assert.equal(k.maxRpn, 180);
  assert.equal(k.avgRpn, 100);
  assert.equal(k.aboveThreshold, 1);
  assert.equal(k.drafts, 5);
  assert.deepEqual(kpis([]).maxRpn, null);
});

test("pareto keeps top N and folds the rest into 'others'", () => {
  const rows = Array.from({ length: 25 }, (_, i) => row(`r${i}`, 1, 1, 10 - (i % 10) || 1));
  const { bars, total } = pareto(rows, 20);
  assert.equal(bars.length, 21);
  assert.equal(bars[20].others, true);
  assert.equal(bars[20].count, 5);
  assert.equal(Math.round(bars.at(-1).cumPct), 100);
  assert.equal(total, rows.reduce((s, r) => s + rpn(r), 0));
  for (let i = 1; i < 20; i++) assert.ok(bars[i - 1].value >= bars[i].value);
});

test("suggested action by AP", () => {
  assert.match(suggestedAction("High", "en", "2026-12-01"), /poka-yoke.*2026-12-01/);
  assert.equal(suggestedAction("Medium"), "Add first-piece / patrol check and update WI");
  assert.equal(suggestedAction("Low"), "Monitor; no action required");
  assert.equal(suggestedAction(null), "");
});

test("slider labels", () => {
  assert.equal(levelLabel("O", 7), "Occurrence 7 — High — about 1 in 20");
  assert.equal(levelLabel("O", 10), "Occurrence 10 — Very high — more than 1 in 2");
  assert.equal(levelLabel("S", 8), "Severity 8 — Very high — unit inoperable / unfit for use");
  assert.equal(levelLabel("D", 7), "Detection 7 — Very low — operator visual / tactile check at the station");
  assert.match(levelLabel("D", null), /not scored/);
  assert.equal(scaleTable("S").length, 10);
  assert.equal(scaleTable("S")[0].n, 10);
});

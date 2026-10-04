// Failure-row mutations: staging drafts, accepting them into the register,
// confirming, deleting. Call inside `mutate`. Every score change is logged
// with its source ("ai" | "user" | "refine").

import { emptyRow, logRevision, setRowField, UNASSIGNED } from "./store.js";
import { isScore } from "./risk.js";

const TEXT_FIELDS = ["failureMode", "cause", "effect", "prevention", "detection", "action", "owner", "targetDate"];

/**
 * Build a staging draft from an item (pasted row, one-at-a-time entry, or AI
 * output). `source` is where the scores came from.
 */
export function makeDraft(item, { stepId, source = "user" } = {}) {
  const row = emptyRow(stepId || item.stepId || UNASSIGNED);
  for (const f of TEXT_FIELDS) if (item[f]) row[f] = String(item[f]);
  for (const d of ["S", "O", "D"]) row[d] = isScore(item[d]) ? item[d] : null;
  row.reasons = { S: item.reasons?.S || "", O: item.reasons?.O || "", D: item.reasons?.D || "" };
  row.confidence = typeof item.confidence === "number" ? item.confidence : null;
  row.userFilled = { ...(item.userFilled || {}) };
  row.text = item.text || "";
  row.source = source;
  return row;
}

/** Move staged drafts into the register (status stays "draft" until confirmed). */
export function acceptDrafts(s, ids) {
  const take = s.drafts.filter((d) => ids.includes(d.id));
  s.drafts = s.drafts.filter((d) => !ids.includes(d.id));
  for (const d of take) {
    const row = { ...d };
    const source = row.source || "user";
    delete row.source; // staging-only fields
    delete row.text;
    s.rows.push(row);
    logRevision(s, { rowId: row.id, field: "row", from: null, to: row.failureMode || "(new)", source });
    for (const dim of ["S", "O", "D"]) {
      if (row[dim] !== null) logRevision(s, { rowId: row.id, field: dim, from: null, to: row[dim], source: row.userFilled?.[dim] ? "user" : source });
    }
  }
  return take.length;
}

export function isScored(row) {
  return isScore(row.S) && isScore(row.O) && isScore(row.D);
}

/** Confirm a register row. The first confirm freezes `initial`. Returns false if unscored. */
export function confirmRow(s, row, source = "user") {
  if (!isScored(row)) return false;
  if (row.status !== "confirmed") {
    logRevision(s, { rowId: row.id, field: "status", from: row.status, to: "confirmed", source });
    row.status = "confirmed";
  }
  if (!row.initial) row.initial = { S: row.S, O: row.O, D: row.D };
  return true;
}

export function confirmAllDrafts(s) {
  let confirmed = 0;
  let skipped = 0;
  for (const r of s.rows) {
    if (r.status !== "draft") continue;
    if (confirmRow(s, r)) confirmed++; else skipped++;
  }
  return { confirmed, skipped };
}

export function setScore(s, row, dim, value, source = "user", note = "") {
  const v = value === null ? null : Math.max(1, Math.min(10, Math.round(Number(value))));
  return setRowField(s, row, dim, v, source, note);
}

export function deleteRow(s, rowId) {
  const i = s.rows.findIndex((r) => r.id === rowId);
  if (i < 0) return null;
  const [row] = s.rows.splice(i, 1);
  logRevision(s, { rowId, field: "row", from: row.failureMode || "(row)", to: null });
  return { row, index: i };
}

export function undoDeleteRow(s, snap) {
  if (!snap) return;
  s.rows.splice(Math.min(snap.index, s.rows.length), 0, snap.row);
  logRevision(s, { rowId: snap.row.id, field: "row", from: null, to: "restored" });
}

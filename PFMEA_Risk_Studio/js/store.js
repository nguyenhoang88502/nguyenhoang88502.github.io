// One state object, mutated in place through `mutate`, which notifies
// subscribers. Derived values (RPN, band, rank, KPIs) are never stored.

let state = null;
const subscribers = new Set();

export function initStore(initial) {
  state = initial;
}

export function getState() {
  return state;
}

export function replaceState(next) {
  state = next;
  emit({ kind: "replace" });
}

/**
 * @param {(s: object) => void} fn
 * @param {{kind?: string, silent?: boolean}} [info] passed to subscribers so
 *   they can skip full re-renders (e.g. "slider" only needs numbers refreshed).
 */
export function mutate(fn, info = {}) {
  fn(state);
  if (!info.silent) emit(info);
}

export function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

function emit(info) {
  for (const fn of subscribers) fn(state, info);
}

export function newId(prefix) {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${Date.now().toString(36).slice(-4)}${rand}`;
}

// ---- revisions --------------------------------------------------------------

export const TRACKED_FIELDS = [
  "S", "O", "D", "failureMode", "cause", "effect", "prevention", "detection", "action",
];

export function logRevision(s, { rowId = null, field, from, to, source = "user", note = "" }) {
  s.revisions.push({
    ts: new Date().toISOString(),
    rowId, field,
    from: from ?? null,
    to: to ?? null,
    source, note,
  });
}

/**
 * Set a field on a row and log it when it is one of the tracked fields.
 * Returns true when the value actually changed.
 */
export function setRowField(s, row, field, value, source = "user", note = "") {
  const from = row[field];
  if (from === value) return false;
  row[field] = value;
  if (TRACKED_FIELDS.includes(field)) {
    logRevision(s, { rowId: row.id, field, from, to: value, source, note });
  }
  return true;
}

// ---- lookups ----------------------------------------------------------------

export function findRow(s, id) {
  return s.rows.find((r) => r.id === id) || null;
}

export function findStep(s, id) {
  return s.steps.find((st) => st.id === id) || null;
}

export function findGroup(s, id) {
  return s.groups.find((g) => g.id === id) || null;
}

export const UNASSIGNED = "__unassigned";

export function emptyRow(stepId) {
  return {
    id: newId("r"), stepId: stepId || UNASSIGNED,
    failureMode: "", cause: "", effect: "",
    prevention: "", detection: "",
    S: null, O: null, D: null,
    reasons: { S: "", O: "", D: "" }, confidence: null,
    status: "draft",
    initial: null,
    action: "", owner: "", targetDate: "", controlPlan: "", openStatus: "Open",
    userFilled: {},
  };
}

// localStorage holds the working state; IndexedDB holds the uploaded template,
// which is binary and can be several MB.

export const STATE_KEY = "pfmeaStudio.v1";
const DB_NAME = "pfmeaStudio";
const DB_STORE = "files";
const TEMPLATE_KEY = "template";

export function defaultState() {
  return {
    version: 1,
    stage: 1,
    ack: { privacy: false, aiEnabled: true },
    project: {
      name: "", dept: "", process: "", subProcess: "", model: "",
      docNumber: "", preparedBy: "", approveBy: "", revision: "", reviewDate: "",
      threshold: 100, defaultOwner: "",
    },
    sop: { text: "", checksFound: [] },
    sources: [],
    groups: [],
    steps: [],
    drafts: [],
    rows: [],
    revisions: [],
    sheet: { url: "", token: "", lastSync: null, synced: {} },
    ui: { selectedRowId: null, collapsed: {}, stage3Tab: "one", exportSheet: "" },
  };
}

// Fill in anything a stored state from an older build is missing, so a field
// added later never crashes a returning user.
export function migrate(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== "object" || raw.version !== 1) return base;
  const out = { ...base, ...raw };
  for (const key of ["ack", "project", "sop", "sheet", "ui"]) {
    out[key] = { ...base[key], ...(raw[key] || {}) };
  }
  for (const key of ["sources", "groups", "steps", "drafts", "rows", "revisions"]) {
    if (!Array.isArray(out[key])) out[key] = [];
  }
  out.stage = [1, 2, 3, 4].includes(out.stage) ? out.stage : 1;
  return out;
}

export function loadState() {
  try {
    const text = localStorage.getItem(STATE_KEY);
    return migrate(text ? JSON.parse(text) : null);
  } catch {
    return defaultState();
  }
}

let saveTimer = null;
let pending = null;

export function saveStateSoon(state, delay = 500) {
  pending = state;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, delay);
}

export function flushSave() {
  clearTimeout(saveTimer);
  if (!pending) return true;
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(pending));
    pending = null;
    return true;
  } catch (err) {
    console.error("[persist] save failed", err);
    return false;
  }
}

export function clearState() {
  pending = null;
  clearTimeout(saveTimer);
  try { localStorage.removeItem(STATE_KEY); } catch { /* private mode */ }
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("no_indexeddb")); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore(mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, mode);
      const req = fn(tx.objectStore(DB_STORE));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/** @returns {Promise<{name:string, buffer:ArrayBuffer, savedAt:string}|null>} */
export async function loadTemplate() {
  try { return (await withStore("readonly", (s) => s.get(TEMPLATE_KEY))) || null; }
  catch { return null; }
}

export function saveTemplate(name, buffer) {
  return withStore("readwrite", (s) => s.put({ name, buffer, savedAt: new Date().toISOString() }, TEMPLATE_KEY));
}

export function deleteTemplate() {
  return withStore("readwrite", (s) => s.delete(TEMPLATE_KEY)).catch(() => {});
}

// Boot, stage router and autosave wiring.

import { loadState, saveStateSoon, flushSave } from "./persist.js";
import { initStore, getState, mutate, subscribe } from "./store.js";
import { initLang, setLang, getLang, t, applyI18n, THEME_KEY } from "./i18n.js";
import { toast } from "./ui/dialogs.js";
import * as stage1 from "./ui/stage1-sop.js";
import * as stage2 from "./ui/stage2-steps.js";
import * as stage3 from "./ui/stage3-failures.js";
import * as stage4 from "./ui/stage4-register.js";
import * as kpi from "./ui/kpi.js";
import * as topbar from "./ui/topbar.js";

const STAGES = { 1: stage1, 2: stage2, 3: stage3, 4: stage4 };

initLang();
initStore(loadState());

for (const [n, mod] of Object.entries(STAGES)) mod.mount(document.getElementById(`stage${n}`));
topbar.mount({ goToStage, rerenderAll });

// ---- rendering --------------------------------------------------------------

let frame = 0;
let pendingInfo = null;

function scheduleRender(info) {
  // Merge info from every mutation in this frame; a full render wins over partial.
  pendingInfo = !pendingInfo ? info : (pendingInfo.kind === info.kind ? info : { kind: "full" });
  if (frame) return;
  // rAF keeps slider updates in the same frame; the timeout covers hidden tabs,
  // where rAF does not fire at all.
  const run = () => {
    if (!frame) return;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame = 0;
    const i = pendingInfo || {};
    pendingInfo = null;
    renderNow(i);
  };
  frame = requestAnimationFrame(run);
  const timer = setTimeout(run, 100);
}

function renderNow(info = {}) {
  const s = getState();
  for (const [n, mod] of Object.entries(STAGES)) {
    const panel = document.getElementById(`stage${n}`);
    const visible = Number(n) === s.stage;
    panel.hidden = !visible;
    if (visible) mod.render(s, info);
  }
  kpi.render(s);
  topbar.render(s);
}

function rerenderAll() {
  applyI18n();
  renderNow({ kind: "full" });
}

function goToStage(n) {
  mutate((s) => { s.stage = n; }, { kind: "stage" });
  window.scrollTo({ top: 0 });
}

subscribe((s, info) => {
  saveStateSoon(s);
  // "slider" mutations repaint themselves synchronously for zero lag and only
  // need the derived views (KPI, register numbers, Pareto) refreshed.
  scheduleRender(info || {});
});

// Persist immediately when the tab is hidden or closed, not after the debounce.
window.addEventListener("pagehide", flushSave);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && !flushSave()) toast(t("saveFailed"), { error: true });
});

// ---- theme & language ------------------------------------------------------------

export function setTheme(theme) {
  document.documentElement.dataset.theme = theme === "dark" ? "dark" : "light";
  try { localStorage.setItem(THEME_KEY, document.documentElement.dataset.theme); } catch { /* private mode */ }
  topbar.render(getState());
}

document.getElementById("themeToggle").addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

document.querySelectorAll(".lang-button").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.dataset.lang === getLang()) return;
    setLang(btn.dataset.lang);
    rerenderAll();
  });
});

rerenderAll();

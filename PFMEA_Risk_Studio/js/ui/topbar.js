// Top bar: project name, stage stepper, AI indicator, language/theme labels.
// Export, Sync and Settings attach their own handlers in their modules.

import { mutate } from "../store.js";
import { t, getLang } from "../i18n.js";

let projectInput;
let stepper;
let aiToggle;

export function mount({ goToStage }) {
  projectInput = document.getElementById("projectName");
  stepper = document.getElementById("stepper");
  aiToggle = document.getElementById("aiToggle");

  projectInput.addEventListener("input", () => {
    mutate((s) => { s.project.name = projectInput.value; }, { kind: "project" });
  });

  stepper.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-stage]");
    if (btn) goToStage(Number(btn.dataset.stage));
  });

  aiToggle.addEventListener("click", () => {
    mutate((s) => { s.ack.aiEnabled = !s.ack.aiEnabled; }, { kind: "full" });
  });
}

export function render(s) {
  if (document.activeElement !== projectInput) projectInput.value = s.project.name || "";

  const done = {
    1: s.steps.length > 0,
    2: s.steps.length > 0 && s.stage > 2,
    3: s.rows.length > 0,
    4: s.rows.length > 0 && s.rows.every((r) => r.status === "confirmed"),
  };
  stepper.querySelectorAll("button[data-stage]").forEach((btn) => {
    const n = Number(btn.dataset.stage);
    btn.classList.toggle("active", n === s.stage);
    btn.classList.toggle("done", n !== s.stage && done[n]);
    btn.setAttribute("aria-current", n === s.stage ? "step" : "false");
  });

  aiToggle.classList.toggle("on", !!s.ack.aiEnabled);
  aiToggle.textContent = s.ack.aiEnabled ? t("aiOn") : t("aiOff");
  aiToggle.setAttribute("aria-pressed", String(!!s.ack.aiEnabled));

  document.querySelectorAll(".lang-button").forEach((b) => b.classList.toggle("active", b.dataset.lang === getLang()));
  const dark = document.documentElement.dataset.theme === "dark";
  document.getElementById("themeToggle").textContent = dark ? `☀ ${t("lightMode")}` : `☾ ${t("darkMode")}`;
}

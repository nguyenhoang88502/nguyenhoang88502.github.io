// KPI strip (always visible from Stage 3 on): max RPN, average RPN, rows above
// the action threshold, drafts still to review.

import { kpis } from "../risk.js";
import { t } from "../i18n.js";
import { esc } from "../util.js";

export function render(s) {
  const strip = document.getElementById("kpiStrip");
  strip.hidden = s.stage < 3;
  if (strip.hidden) return;
  const k = kpis(s.rows, { threshold: s.project.threshold, staged: s.drafts.length });
  const tile = (value, label, cls = "") =>
    `<div class="kpi ${cls}"><span class="kpi-value">${value ?? "—"}</span><span class="kpi-label">${esc(label)}</span></div>`;
  strip.innerHTML =
    tile(k.maxRpn, t("kpiMax")) +
    tile(k.avgRpn, t("kpiAvg")) +
    tile(k.aboveThreshold, t("kpiAbove", { n: s.project.threshold }), k.aboveThreshold ? "alert" : "") +
    tile(k.drafts, t("kpiDrafts"), k.drafts ? "draft" : "");
}

// Pareto chart as hand-written SVG: bars by RPN (coloured by band) with a
// cumulative-% line. Clicking a bar selects that row.

import { pareto, band } from "../risk.js";
import { t } from "../i18n.js";
import { esc } from "../util.js";

const W = 640;
const H = 220;
const PAD = { l: 38, r: 38, t: 14, b: 26 };

export function paretoSvg(s, rowsById, selectedId) {
  const { bars } = pareto(s.rows, 20);
  if (!bars.length) return `<p class="muted small">${esc(t("paretoEmpty"))}</p>`;
  const max = Math.max(...bars.map((b) => b.value));
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const step = iw / bars.length;
  const bw = Math.max(4, step * 0.72);
  const y = (v) => PAD.t + ih - (v / max) * ih;
  const yPct = (p) => PAD.t + ih - (p / 100) * ih;

  const rects = bars.map((b, i) => {
    const x = PAD.l + i * step + (step - bw) / 2;
    const row = b.id ? rowsById.get(b.id) : null;
    const colour = row ? `var(--band-${band(row, s.project.threshold) || "none"})` : "var(--band-none)";
    const label = b.others
      ? t("paretoOthers", { n: b.count, v: b.value })
      : `#${i + 1} · RPN ${b.value} · ${row?.failureMode || ""}`;
    return `<rect class="pareto-bar${b.id && b.id === selectedId ? " selected" : ""}" ${b.id ? `data-row="${b.id}"` : ""}
      x="${x.toFixed(1)}" y="${y(b.value).toFixed(1)}" width="${bw.toFixed(1)}" height="${(PAD.t + ih - y(b.value)).toFixed(1)}"
      rx="2" fill="${colour}" tabindex="${b.id ? 0 : -1}" role="${b.id ? "button" : "img"}" aria-label="${esc(label)}"><title>${esc(label)}</title></rect>
      <text x="${(x + bw / 2).toFixed(1)}" y="${H - 9}" text-anchor="middle" font-size="9" fill="var(--muted)">${b.others ? "…" : i + 1}</text>`;
  }).join("");

  const pts = bars.map((b, i) => `${(PAD.l + i * step + step / 2).toFixed(1)},${yPct(b.cumPct).toFixed(1)}`).join(" ");
  const ticks = [0, 0.5, 1].map((f) => {
    const v = Math.round(max * f);
    return `<text x="${PAD.l - 6}" y="${y(v) + 3}" text-anchor="end" font-size="9" fill="var(--muted)">${v}</text>
      <line x1="${PAD.l}" x2="${W - PAD.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/>`;
  }).join("");
  const pctTicks = [0, 80, 100].map((p) =>
    `<text x="${W - PAD.r + 6}" y="${yPct(p) + 3}" font-size="9" fill="var(--muted)">${p}%</text>`).join("");

  return `
    <svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(t("paretoTitle"))}">
      ${ticks}${pctTicks}
      <line x1="${PAD.l}" x2="${W - PAD.r}" y1="${yPct(80)}" y2="${yPct(80)}" stroke="var(--muted)" stroke-dasharray="3 3" stroke-width="1" opacity="0.6"/>
      ${rects}
      <polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2"/>
      ${bars.map((b, i) => `<circle cx="${(PAD.l + i * step + step / 2).toFixed(1)}" cy="${yPct(b.cumPct).toFixed(1)}" r="2.5" fill="var(--accent)"/>`).join("")}
    </svg>`;
}

// KPI strip (shown from Stage 3 on).

export function render(s) {
  document.getElementById("kpiStrip").hidden = s.stage < 3;
}

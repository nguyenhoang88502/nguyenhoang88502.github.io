// Risk logic. Pure functions only: everything here is derived from S/O/D and
// never stored in state.

export const DEFAULT_THRESHOLD = 100;

export function isScore(n) {
  return Number.isInteger(n) && n >= 1 && n <= 10;
}

/** S×O×D, or null unless all three are integers 1–10. */
export function rpn(r) {
  if (!r || !isScore(r.S) || !isScore(r.O) || !isScore(r.D)) return null;
  return r.S * r.O * r.D;
}

/**
 * Colour band, matching the WVN template's conditional formatting
 * (> 100 highlighted, 50–100 second tier) plus a severity override.
 * @returns {"red"|"orange"|"amber"|"green"|null}
 */
export function band(r, threshold = DEFAULT_THRESHOLD) {
  const v = rpn(r);
  if (v === null) return null;
  if (v >= 200 || (r.S >= 9 && !(r.O <= 2 && r.D <= 3))) return "red";
  if (v > threshold) return "orange";
  if (v >= 50) return "amber";
  return "green";
}

/**
 * "WVN AP rule" — not the AIAG-VDA Action Priority table.
 * @returns {"High"|"Medium"|"Low"|null}
 */
export function actionPriority(r, threshold = DEFAULT_THRESHOLD) {
  const b = band(r, threshold);
  if (b === null) return null;
  if (b === "red" || b === "orange") return "High";
  if (b === "amber" || (r.S >= 7 && r.D >= 7)) return "Medium";
  return "Low";
}

/** Rows ordered by RPN descending; ties broken by S, then O. Unscored rows last. */
export function rankOrder(rows) {
  return [...rows].sort((a, b) => {
    const ra = rpn(a);
    const rb = rpn(b);
    if (ra === null || rb === null) return (ra === null) - (rb === null);
    return rb - ra || b.S - a.S || b.O - a.O;
  });
}

/** Map of row id → 1-based rank among scored rows. */
export function ranks(rows) {
  const out = new Map();
  let i = 0;
  for (const r of rankOrder(rows)) {
    if (rpn(r) === null) break;
    out.set(r.id, ++i);
  }
  return out;
}

/**
 * KPI strip values. `rows` is the register (draft + confirmed); `staged` is
 * the number of drafts still waiting in the Stage 3 staging area.
 */
export function kpis(rows, { threshold = DEFAULT_THRESHOLD, staged = 0 } = {}) {
  const values = rows.map(rpn).filter((v) => v !== null);
  return {
    maxRpn: values.length ? Math.max(...values) : null,
    avgRpn: values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null,
    aboveThreshold: values.filter((v) => v > threshold).length,
    drafts: rows.filter((r) => r.status === "draft").length + staged,
    scored: values.length,
    total: rows.length,
  };
}

/**
 * Pareto bars: scored rows by RPN descending with cumulative %. Rows past
 * `top` are folded into one "others" bar.
 */
export function pareto(rows, top = 20) {
  const scored = rankOrder(rows).filter((r) => rpn(r) !== null);
  const total = scored.reduce((sum, r) => sum + rpn(r), 0);
  const bars = [];
  let running = 0;
  scored.slice(0, top).forEach((r) => {
    running += rpn(r);
    bars.push({ id: r.id, value: rpn(r), cumPct: total ? (running / total) * 100 : 0, others: false });
  });
  const rest = scored.slice(top);
  if (rest.length) {
    const value = rest.reduce((sum, r) => sum + rpn(r), 0);
    running += value;
    bars.push({ id: null, value, count: rest.length, cumPct: total ? (running / total) * 100 : 0, others: true });
  }
  return { bars, total };
}

const SUGGESTED = {
  en: {
    High: "Error-proof the cause (fixture/poka-yoke) or add automatic detection that holds the part; review by {date}",
    Medium: "Add first-piece / patrol check and update WI",
    Low: "Monitor; no action required",
  },
  vi: {
    High: "Chống sai nguyên nhân (đồ gá/poka-yoke) hoặc thêm phát hiện tự động giữ sản phẩm lại; xem xét trước {date}",
    Medium: "Thêm kiểm tra sản phẩm đầu / tuần tra và cập nhật HDCV",
    Low: "Theo dõi; không cần hành động",
  },
};

/** Default recommended action by AP, used only when the action field is empty. */
export function suggestedAction(ap, lang = "en", targetDate = "") {
  const text = (SUGGESTED[lang] || SUGGESTED.en)[ap];
  if (!text) return "";
  const date = targetDate || (lang === "vi" ? "ngày mục tiêu" : "the target date");
  return text.replace("{date}", date);
}

export function actionOrSuggested(r, lang = "en", threshold = DEFAULT_THRESHOLD) {
  return r.action?.trim() || suggestedAction(actionPriority(r, threshold), lang, r.targetDate);
}

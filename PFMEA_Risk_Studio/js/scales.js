// WVN S/O/D scales, copied from the WVN PFMEA template's `SEv`, `Probability`
// and `Detectability` sheets. English is the original wording; the VI text and
// the short "on the line" hints live in SCALE_TEXT in i18n.js so they can be
// edited without touching this table.
//
// A second scale set (e.g. AIAG-VDA) can be added as another entry in SCALE_SETS
// once its official text is supplied; it must not be reproduced from memory.

import { SCALE_TEXT } from "./i18n.js";

export const DIMS = ["S", "O", "D"];

const WVN = {
  id: "wvn",
  name: "WVN",
  S: {
    10: ["Dangerously high", "could injure customer or employee"],
    9: ["Extremely high", "noncompliance with regulations"],
    8: ["Very high", "unit inoperable / unfit for use"],
    7: ["High", "high degree of customer dissatisfaction"],
    6: ["Moderate", "partial malfunction"],
    5: ["Low", "performance loss, customer complains"],
    4: ["Very low", "minor performance loss"],
    3: ["Minor", "nuisance, no performance loss"],
    2: ["Very minor", "not readily apparent"],
    1: ["None", "not noticeable"],
  },
  O: {
    10: ["Very high", "> 1 in 2"],
    9: ["Very high", "1 in 3"],
    8: ["High", "1 in 8"],
    7: ["High", "1 in 20"],
    6: ["Moderate", "1 in 80"],
    5: ["Moderate", "1 in 400"],
    4: ["Moderate", "1 in 2,000"],
    3: ["Low", "1 in 15,000"],
    2: ["Low", "1 in 150,000"],
    1: ["Remote", "< 1 in 1,500,000"],
  },
  D: {
    10: ["Absolute uncertainty", "control cannot detect"],
    9: ["Very remote", "very remote chance to detect"],
    8: ["Remote", "remote chance to detect"],
    7: ["Very low", "very low chance to detect"],
    6: ["Low", "low chance to detect"],
    5: ["Moderate", "moderate chance to detect"],
    4: ["Moderately high", "moderately high chance to detect"],
    3: ["High", "high chance to detect"],
    2: ["Very high", "very high chance to detect"],
    1: ["Almost certain", "almost certain to detect"],
  },
};

export const SCALE_SETS = { wvn: WVN };
export const DEFAULT_SCALE = "wvn";

export const DIM_NAMES = {
  en: { S: "Severity", O: "Occurrence", D: "Detection" },
  vi: { S: "Mức độ nghiêm trọng", O: "Tần suất xảy ra", D: "Khả năng phát hiện" },
};

export function dimName(dim, lang = "en") {
  return (DIM_NAMES[lang] || DIM_NAMES.en)[dim];
}

/** One level of a scale, in the requested language. */
export function level(dim, n, lang = "en", setId = DEFAULT_SCALE) {
  const set = SCALE_SETS[setId] || WVN;
  const base = set[dim]?.[n];
  if (!base) return null;
  const vi = lang === "vi" ? SCALE_TEXT.vi?.[dim]?.[n] : null;
  const hint = (SCALE_TEXT.hints[lang] || SCALE_TEXT.hints.en)[dim]?.[n] || "";
  return {
    n,
    short: vi?.[0] || base[0],
    long: vi?.[1] || base[1],
    original: `${base[0]} — ${base[1]}`,
    hint,
  };
}

function occurrenceRate(text, lang) {
  const words = lang === "vi"
    ? { gt: "hơn", lt: "ít hơn", about: "khoảng" }
    : { gt: "more than", lt: "fewer than", about: "about" };
  if (text.startsWith(">")) return `${words.gt} ${text.slice(1).trim()}`;
  if (text.startsWith("<")) return `${words.lt} ${text.slice(1).trim()}`;
  return `${words.about} ${text}`;
}

/**
 * Plain-language slider label, e.g. "Occurrence 7 — High — about 1 in 20".
 * Detection uses the process-control hint, because the WVN D wording is
 * written for design controls.
 */
export function levelLabel(dim, n, lang = "en") {
  if (!Number.isInteger(n)) return lang === "vi" ? `${dimName(dim, lang)} — chưa chấm` : `${dimName(dim, lang)} — not scored`;
  const lv = level(dim, n, lang);
  if (!lv) return "";
  let tail = lv.long;
  if (dim === "O") tail = occurrenceRate(SCALE_SETS[DEFAULT_SCALE].O[n][1], lang);
  if (dim === "D") tail = lv.hint || lv.long;
  return `${dimName(dim, lang)} ${n} — ${lv.short} — ${tail}`;
}

/** Full 1–10 table for the "?" popover and for the AI prompt (10 first). */
export function scaleTable(dim, lang = "en") {
  const out = [];
  for (let n = 10; n >= 1; n--) out.push(level(dim, n, lang));
  return out;
}

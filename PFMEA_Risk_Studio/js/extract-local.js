// Rule-based SOP step extractor, used in Manual mode and whenever AI fails.
// It never invents text: every step is a line (or sentence) of the input.

const L = "\\p{L}\\p{M}";
// Word match that works for Vietnamese (JS \b only knows ASCII letters).
const word = (w) => `(?<![${L}])${w}(?![${L}])`;

const ACTION_VERBS = [
  "load", "unload", "place", "insert", "put", "install", "assemble", "fit", "press", "torque",
  "tighten", "screw", "fasten", "weld", "solder", "glue", "apply", "clean", "inspect", "check",
  "verify", "test", "measure", "remove", "cut", "trim", "crimp", "wire", "connect", "attach",
  "align", "seat", "clamp", "mount", "pack", "label", "scan", "record", "move", "transfer",
  "lubricate", "oil", "grease", "set", "adjust", "close", "open", "push", "pull", "rotate", "turn",
  "lấy", "đặt", "lắp", "ráp", "gắn", "vặn", "siết", "bắt vít", "hàn", "dán", "bôi", "tra", "ép",
  "nhấn", "kiểm tra", "đo", "cắt", "nối", "đóng gói", "dán nhãn", "quét", "ghi", "chuyển",
  "vệ sinh", "lau", "cho vào", "bấm", "đẩy", "xoay", "kéo", "đóng", "mở", "cài", "luồn", "kẹp",
];

const CHECK_WORDS = [
  "inspect", "inspection", "check", "verify", "test", "measure", "audit", "gauge", "visual",
  "kiểm tra", "đo", "test dòng", "soi", "kiểm",
];

const ACTION_RE = new RegExp(ACTION_VERBS.map(word).join("|"), "iu");
const CHECK_RE = new RegExp(CHECK_WORDS.map(word).join("|"), "iu");

const OP_RE = /^(OP[-\s]?\d+(?:\.\d+)?)\s*[·:.\-–—)]?\s*/i;
const NUMBERED_RE = /^(?:(?:step|bước|b)\s*)?(\d+(?:\.\d+)*)\s*[.):\-–]\s*|^(?:step|bước)\s*(\d+)\s*/iu;
const BULLET_RE = /^[-*•●○▪►✓]\s+/;
const HEADING_RE = /^#{1,3}\s+(.+)$/;
const NOTE_RE = new RegExp(`^(${["chú ý", "chu y", "lưu ý", "note", "notes", "warning", "caution"].map(word).join("|")})\\s*[:：]`, "iu");

export function isCheckText(s) {
  return CHECK_RE.test(s);
}

export function hasActionVerb(s) {
  return ACTION_RE.test(s);
}

/** Split a pasted table row (tabs or pipes) and keep its most step-like cell. */
function tableCell(line) {
  const cells = line.split(/\t|\s\|\s|^\||\|$/).map((c) => c.trim()).filter(Boolean);
  if (cells.length < 2) return null;
  // Prefer a cell with an action verb; otherwise the longest non-numeric cell.
  const textual = cells.filter((c) => !/^[\d.,\s%]+$/.test(c));
  const opCell = cells.find((c) => OP_RE.test(c) && c.replace(OP_RE, "") === "");
  const pick = textual.find((c) => hasActionVerb(c) && !OP_RE.test(c)) ||
    textual.filter((c) => !OP_RE.test(c)).sort((a, b) => b.length - a.length)[0];
  if (!pick) return null;
  return { text: pick, op: opCell ? opCell.match(OP_RE)[1] : null };
}

/**
 * @param {string} text
 * @param {{defaultGroup?: string}} [opts]
 * @returns {{groups:{name:string}[], steps:{group:string, op:string, name:string, sourceQuote:string}[],
 *   checks:{text:string, stepIndex:number|null}[]}}
 */
export function extractLocal(text, opts = {}) {
  const defaultGroup = opts.defaultGroup || "Process";
  const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n").map((l) => l.trim());

  const candidates = [];
  let group = defaultGroup;
  for (const raw of lines) {
    if (!raw) continue;
    const h = HEADING_RE.exec(raw);
    if (h) { group = h[1].trim(); candidates.push({ kind: "heading", group }); continue; }

    let line = raw;
    let op = null;
    let structured = false;
    let isTable = false;

    const cell = /\t|\s\|\s/.test(line) ? tableCell(line) : null;
    if (cell) { line = cell.text; op = cell.op; structured = true; isTable = true; }

    const opm = OP_RE.exec(line);
    if (opm) { op = opm[1].toUpperCase().replace(/\s/, "-"); line = line.slice(opm[0].length); structured = true; }
    const num = NUMBERED_RE.exec(line);
    if (num && line.length > num[0].length) { line = line.slice(num[0].length); structured = true; }
    const bullet = BULLET_RE.exec(line);
    if (bullet) { line = line.slice(bullet[0].length); structured = true; }

    line = line.trim();
    if (!line) continue;
    candidates.push({ kind: "line", group, text: line, raw, op, structured, isTable, note: NOTE_RE.test(line) });
  }

  const anyStructured = candidates.some((c) => c.kind === "line" && c.structured && !c.note);
  const groups = [];
  const steps = [];
  const checks = [];
  const seenGroups = new Set();
  const useGroup = (name) => {
    if (!seenGroups.has(name)) { seenGroups.add(name); groups.push({ name }); }
  };

  const pushStep = (c, name, quote) => {
    useGroup(c.group);
    steps.push({ group: c.group, op: c.op || "", name, sourceQuote: quote });
    if (isCheckText(name)) checks.push({ text: name, stepIndex: steps.length - 1 });
  };

  for (const c of candidates) {
    if (c.kind !== "line") continue;
    const isStep = !c.note && (anyStructured ? c.structured : hasActionVerb(c.text));

    const sentences = anyStructured ? [] : c.text.split(/(?<=[.!?;])\s+/).filter(hasActionVerb);
    if (isStep && sentences.length > 1) {
      // A paragraph line: one step per sentence that carries an action verb.
      for (const sentence of sentences) pushStep(c, sentence.replace(/[.;]$/, ""), sentence);
    } else if (isStep) {
      pushStep(c, c.text, c.isTable ? c.text : c.raw);
    } else if (c.note || isCheckText(c.text)) {
      checks.push({ text: c.text.replace(NOTE_RE, "").trim() || c.text, stepIndex: steps.length ? steps.length - 1 : null });
    }
  }

  // Paragraph input with no line breaks at all.
  if (!steps.length && candidates.length) {
    const joined = candidates.filter((c) => c.kind === "line").map((c) => c.text).join(" ");
    for (const sentence of joined.split(/(?<=[.!?;])\s+/)) {
      if (hasActionVerb(sentence)) {
        useGroup(defaultGroup);
        const name = sentence.replace(/[.;]$/, "");
        steps.push({ group: defaultGroup, op: "", name, sourceQuote: sentence });
        if (isCheckText(name)) checks.push({ text: name, stepIndex: steps.length - 1 });
      }
    }
  }

  return { groups, steps, checks };
}

/** OP-10, OP-20… for steps that came without their own OP number. */
export function fillOpNumbers(steps) {
  let n = 0;
  return steps.map((s) => {
    n += 10;
    return { ...s, op: s.op || `OP-${n}` };
  });
}

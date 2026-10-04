// Paste-table parser: Excel clipboard (TSV) or CSV → rows, plus a column
// guesser that knows EN/VI synonyms and the WVN PFMEA headers.

/** Parse delimited text, honouring quoted fields with embedded newlines/quotes. */
export function parseDelimited(text, delimiter) {
  const src = String(text || "").replace(/\r\n?/g, "\n").replace(/\n+$/, "");
  const delim = delimiter || guessDelimiter(src);
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  let atStart = true;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += ch;
      continue;
    }
    if (ch === '"' && atStart) { quoted = true; atStart = false; continue; }
    if (ch === delim) { row.push(field); field = ""; atStart = true; continue; }
    if (ch === "\n") { row.push(field); rows.push(row); row = []; field = ""; atStart = true; continue; }
    field += ch;
    atStart = false;
  }
  row.push(field);
  rows.push(row);
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ""));
}

export function guessDelimiter(text) {
  const firstLines = text.split("\n").slice(0, 5).join("\n");
  if (firstLines.includes("\t")) return "\t";
  const semis = (firstLines.match(/;/g) || []).length;
  const commas = (firstLines.match(/,/g) || []).length;
  return semis > commas ? ";" : ",";
}

export const FIELDS = ["step", "failureMode", "cause", "effect", "S", "O", "D", "prevention", "detection", "action", "owner", "targetDate", "text"];

// Order matters: the first matching field wins for a header.
const SYNONYMS = [
  ["S", /^(s|sev\.?|severity|mức độ nghiêm trọng|mức nghiêm trọng|nghiêm trọng)$/iu],
  ["O", /^(o|occ\.?|prob\.?|occurrence|probability|tần suất|tần suất xảy ra|khả năng xảy ra)$/iu],
  ["D", /^(d|det\.?|detection|detectability|khả năng phát hiện|phát hiện)$/iu],
  ["failureMode", /failure\s*mode|dạng lỗi|kiểu lỗi|lỗi tiềm ẩn|hiện tượng lỗi/iu],
  ["effect", /effect|ảnh hưởng|hậu quả|tác động/iu],
  ["cause", /cause|mechanism|nguyên nhân/iu],
  ["prevention", /prevent|phòng ngừa/iu],
  ["detection", /current.*control|detection control|controls?$|biện pháp kiểm soát|kiểm soát hiện tại|phương pháp phát hiện/iu],
  ["action", /recommended action|action|hành động|biện pháp đề xuất/iu],
  ["owner", /responsib|owner|người phụ trách|trách nhiệm/iu],
  ["targetDate", /target|due date|completion date|ngày hoàn thành|hạn/iu],
  ["step", /^(process\s*step|step|operation|op\.?|item\s*\/\s*function|item|function|process|công đoạn|bước|thao tác|tên công đoạn)$/iu],
  ["text", /description|what could go wrong|mô tả|ghi chú|note/iu],
];

function headerField(h) {
  const clean = String(h || "").replace(/\s+/g, " ").replace(/[:*]+$/, "").trim();
  if (!clean) return null;
  for (const [field, re] of SYNONYMS) if (re.test(clean)) return field;
  return null;
}

/**
 * Guess which column holds which field.
 * @returns {{hasHeader:boolean, mapping:(string|null)[]}} mapping[i] = field name for column i
 */
export function guessMapping(rows) {
  const header = rows[0] || [];
  const mapping = header.map(headerField);
  const used = new Set();
  for (let i = 0; i < mapping.length; i++) {
    if (!mapping[i]) continue;
    if (used.has(mapping[i])) mapping[i] = null; // keep the first column for a field
    else used.add(mapping[i]);
  }
  const hits = mapping.filter(Boolean).length;
  if (hits >= 2 || (hits === 1 && header.length === 1)) return { hasHeader: true, mapping };

  // No recognisable header: guess by position for a typical FM / cause / effect paste.
  const width = Math.max(...rows.map((r) => r.length));
  const byPosition = ["failureMode", "cause", "effect", "S", "O", "D"];
  return { hasHeader: false, mapping: Array.from({ length: width }, (_, i) => (width === 1 ? "text" : byPosition[i] || null)) };
}

function toScore(v) {
  const n = Number(String(v).trim());
  return Number.isInteger(n) && n >= 1 && n <= 10 ? n : null;
}

/**
 * Rows → items for scoring. Each item records which fields the user filled,
 * so AI never overwrites them.
 */
export function rowsToItems(rows, { hasHeader, mapping }) {
  const body = hasHeader ? rows.slice(1) : rows;
  return body.map((r) => {
    const item = { step: "", failureMode: "", cause: "", effect: "", prevention: "", detection: "", action: "", owner: "", targetDate: "", text: "", S: null, O: null, D: null, userFilled: {} };
    mapping.forEach((field, i) => {
      if (!field) return;
      const raw = (r[i] ?? "").trim();
      if (!raw) return;
      if (field === "S" || field === "O" || field === "D") {
        const n = toScore(raw);
        if (n !== null) { item[field] = n; item.userFilled[field] = true; }
      } else {
        item[field] = item[field] ? `${item[field]} ${raw}` : raw;
        if (field !== "step") item.userFilled[field] = true;
      }
    });
    return item;
  }).filter((it) => FIELDS.some((f) => f !== "step" && it[f] !== null && it[f] !== ""));
}

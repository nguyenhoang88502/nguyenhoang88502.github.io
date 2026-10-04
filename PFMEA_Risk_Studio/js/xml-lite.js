// Minimal string-level XML helpers for SpreadsheetML.
//
// The reader and the template writer work on the raw XML text instead of a
// DOM: it is fast on large sheets, runs the same in the browser and in Node
// tests, and lets the writer patch cells without re-serialising (and so
// without disturbing) anything it does not touch.

const ENTITY = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

export function decodeXml(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITY[e] ?? m;
  });
}

export function encodeXml(s) {
  return String(s)
    // Characters XML 1.0 forbids would make Excel refuse the file.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Parse the attributes of a start tag body (`a="1" b='2'`) into an object. */
export function parseAttrs(s) {
  const out = {};
  const re = /([\w:.-]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(s))) out[m[1]] = decodeXml(m[3] ?? m[4]);
  return out;
}

/** Text of every <t> inside a fragment, skipping phonetic runs (<rPh>). */
export function textOfRuns(fragment) {
  const noPhonetic = fragment.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "");
  let out = "";
  const re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g;
  let m;
  while ((m = re.exec(noPhonetic))) out += m[1] ? decodeXml(m[1]) : "";
  return out;
}

// ---- cell addresses --------------------------------------------------------------

export function colToNum(col) {
  let n = 0;
  for (const ch of col.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}

export function numToCol(n) {
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export function parseAddr(addr) {
  const m = /^\$?([A-Z]+)\$?(\d+)$/i.exec(addr);
  if (!m) return null;
  return { c: colToNum(m[1]), r: Number(m[2]) };
}

export function addr(r, c) {
  return `${numToCol(c)}${r}`;
}

export function parseRange(ref) {
  const [a, b] = ref.split(":");
  const p = parseAddr(a);
  const q = parseAddr(b || a);
  if (!p || !q) return null;
  return {
    r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c),
    r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c),
    ref,
  };
}

/** Resolve a relationship target (relative to `baseDir`) to a zip path. */
export function resolvePath(baseDir, target) {
  if (target.startsWith("/")) return target.slice(1);
  const parts = baseDir.split("/").filter(Boolean);
  for (const seg of target.split("/")) {
    if (seg === "..") parts.pop();
    else if (seg !== ".") parts.push(seg);
  }
  return parts.join("/");
}

/** Relationships file → array of {id, type, target}. */
export function parseRels(xml) {
  const out = [];
  if (!xml) return out;
  const re = /<Relationship\b([^>]*?)\/?>/g;
  let m;
  while ((m = re.exec(xml))) {
    const a = parseAttrs(m[1]);
    out.push({ id: a.Id, type: a.Type || "", target: a.Target || "", mode: a.TargetMode || "" });
  }
  return out;
}

/** Ordered sheet list from workbook.xml + its rels: [{name, rid, hidden, path}]. */
export function listSheets(workbookXml, relsXml) {
  const rels = new Map(parseRels(relsXml).map((r) => [r.id, r]));
  const out = [];
  const re = /<sheet\b([^>]*?)\/?>/g;
  let m;
  while ((m = re.exec(workbookXml))) {
    const a = parseAttrs(m[1]);
    const rid = a["r:id"] || Object.entries(a).find(([k]) => /:id$/.test(k))?.[1];
    const rel = rels.get(rid);
    if (!rel || !/worksheet$/.test(rel.type)) continue; // skip chartsheets/dialogs
    out.push({
      name: a.name,
      rid,
      hidden: a.state === "hidden" || a.state === "veryHidden",
      path: resolvePath("xl", rel.target),
    });
  }
  return out;
}

export function relsPathFor(partPath) {
  const i = partPath.lastIndexOf("/");
  return `${partPath.slice(0, i)}/_rels/${partPath.slice(i + 1)}.rels`;
}

export function dirOf(partPath) {
  return partPath.slice(0, partPath.lastIndexOf("/"));
}

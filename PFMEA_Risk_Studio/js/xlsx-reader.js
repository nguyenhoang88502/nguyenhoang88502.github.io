// Read-only .xlsx/.xlsm reader: JSZip + string XML scanning.
//
// Only the XML parts are read. Pictures are counted from the drawing parts
// but their binaries are never touched, which keeps a 17 MB work instruction
// full of photos fast to open.

import {
  decodeXml, parseAttrs, textOfRuns, parseAddr, parseRange, addr,
  listSheets, parseRels, relsPathFor, resolvePath, dirOf,
} from "./xml-lite.js";

export const MAX_FILE_BYTES = 40 * 1024 * 1024;

export class ReadError extends Error {
  constructor(code, detail) {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

/** Refuse files we cannot or should not read, before unzipping anything. */
export function checkFile(name, size) {
  const lower = String(name).toLowerCase();
  if (lower.endsWith(".xls")) throw new ReadError("xls_old_format");
  if (lower.endsWith(".csv") || lower.endsWith(".txt")) throw new ReadError("use_paste_box");
  if (!/\.(xlsx|xlsm)$/.test(lower)) throw new ReadError("unsupported_type");
  if (size > MAX_FILE_BYTES) throw new ReadError("too_large");
}

/** Normalise cell text: unify newlines, collapse runs of spaces, trim lines. */
export function normalizeCellText(s) {
  return String(s)
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t ]+/g, " ")
    .split("\n").map((l) => l.trim()).join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const out = [];
  const re = /<si>([\s\S]*?)<\/si>|<si\/>/g;
  let m;
  while ((m = re.exec(xml))) out.push(m[1] ? textOfRuns(m[1]) : "");
  return out;
}

function parseSheetXml(xml, shared) {
  const cells = new Map();
  let maxRow = 0;
  let maxCol = 0;

  const re = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
  let m;
  while ((m = re.exec(xml))) {
    const inner = m[2];
    if (!inner) continue;
    const a = parseAttrs(m[1]);
    const pos = a.r && parseAddr(a.r);
    if (!pos) continue;

    let text = "";
    if (a.t === "inlineStr") {
      const is = /<is>([\s\S]*?)<\/is>/.exec(inner);
      text = is ? textOfRuns(is[1]) : "";
    } else {
      const v = /<v>([\s\S]*?)<\/v>/.exec(inner);
      const raw = v ? decodeXml(v[1]) : "";
      if (a.t === "s") text = shared[Number(raw)] ?? "";
      else if (a.t === "b") text = raw === "1" ? "TRUE" : raw ? "FALSE" : "";
      else text = raw; // numbers, cached formula results ("str"), errors
    }
    text = normalizeCellText(text);
    if (!text) continue;
    cells.set(a.r.toUpperCase(), text);
    if (pos.r > maxRow) maxRow = pos.r;
    if (pos.c > maxCol) maxCol = pos.c;
  }

  const merges = [];
  const mre = /<mergeCell\b[^>]*\bref="([^"]+)"/g;
  while ((m = mre.exec(xml))) {
    const rg = parseRange(m[1]);
    if (rg) merges.push(rg);
  }
  return { cells, maxRow, maxCol, merges };
}

async function countPictures(zip, sheetPath) {
  const relsFile = zip.file(relsPathFor(sheetPath));
  if (!relsFile) return 0;
  const rels = parseRels(await relsFile.async("string"));
  let count = 0;
  for (const rel of rels) {
    if (!/\/drawing$/.test(rel.type)) continue;
    const drawing = zip.file(resolvePath(dirOf(sheetPath), rel.target));
    if (!drawing) continue;
    const xml = await drawing.async("string");
    count += (xml.match(/<xdr:pic\b/g) || []).length;
  }
  return count;
}

/**
 * @param {ArrayBuffer|Uint8Array} data
 * @param {{JSZip?: any}} [opts] JSZip constructor (defaults to the global one)
 * @returns {Promise<{sheets: Array<{name:string, hidden:boolean, cells:Map<string,string>,
 *   maxRow:number, maxCol:number, merges:Array, pictures:number}>}>}
 */
export async function readWorkbook(data, opts = {}) {
  const JSZipCtor = opts.JSZip || globalThis.JSZip;
  if (!JSZipCtor) throw new ReadError("jszip_missing");

  let zip;
  try {
    zip = await JSZipCtor.loadAsync(data);
  } catch (err) {
    throw new ReadError("not_a_zip", err?.message);
  }
  const wbFile = zip.file("xl/workbook.xml");
  if (!wbFile) throw new ReadError("no_workbook");

  const [wbXml, relsXml, sharedXml] = await Promise.all([
    wbFile.async("string"),
    zip.file("xl/_rels/workbook.xml.rels")?.async("string") ?? "",
    zip.file("xl/sharedStrings.xml")?.async("string") ?? "",
  ]);
  const shared = parseSharedStrings(sharedXml);

  const sheets = [];
  for (const info of listSheets(wbXml, relsXml)) {
    const file = zip.file(info.path);
    if (!file) continue;
    const parsed = parseSheetXml(await file.async("string"), shared);
    sheets.push({
      name: info.name,
      hidden: info.hidden,
      ...parsed,
      pictures: await countPictures(zip, info.path),
    });
  }
  return { sheets };
}

// ---- cell access helpers for the layout detectors ---------------------------------

export function cellText(sheet, r, c) {
  return sheet.cells.get(addr(r, c)) || "";
}

export function mergeAt(sheet, r, c) {
  return sheet.merges.find((m) => r >= m.r1 && r <= m.r2 && c >= m.c1 && c <= m.c2) || null;
}

/** Text at (r,c), falling back to the anchor of the merged range it sits in. */
export function cellOrAnchor(sheet, r, c) {
  const own = cellText(sheet, r, c);
  if (own) return own;
  const m = mergeAt(sheet, r, c);
  return m ? cellText(sheet, m.r1, m.c1) : "";
}

/** Every non-empty cell, ordered by row then column. */
export function allCells(sheet) {
  const out = [];
  for (const [a, text] of sheet.cells) {
    const p = parseAddr(a);
    out.push({ r: p.r, c: p.c, text, addr: a });
  }
  return out.sort((x, y) => x.r - y.r || x.c - y.c);
}

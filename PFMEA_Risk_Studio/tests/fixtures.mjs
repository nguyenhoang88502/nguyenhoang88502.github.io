// Builds synthetic .xlsx files in code, so no real company file is ever
// needed (or committed) for testing.
//
// buildXlsx({ sheets: [{ name, hidden?, cells: { A1: "text" | 12 | {v, s, f, rich} },
//   merges?: ["A1:B2"], pictures?: n, pictureBytes?: n, rowStyles?: {} }],
//   calcChain?: bool })

import JSZip from "jszip";

export { JSZip };

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function colNum(col) {
  let n = 0;
  for (const ch of col) n = n * 26 + ch.charCodeAt(0) - 64;
  return n;
}

function split(addr) {
  const m = /^([A-Z]+)(\d+)$/.exec(addr);
  return { col: m[1], c: colNum(m[1]), r: Number(m[2]) };
}

export async function buildXlsx(spec) {
  const zip = new JSZip();
  const shared = [];
  const sharedIndex = new Map();
  const si = (text) => {
    if (!sharedIndex.has(text)) { sharedIndex.set(text, shared.length); shared.push(text); }
    return sharedIndex.get(text);
  };

  const overrides = [];
  const wbRels = [];
  const sheetsXml = [];
  let drawingNo = 0;
  let mediaNo = 0;

  spec.sheets.forEach((sheet, i) => {
    const n = i + 1;
    const rows = new Map();
    for (const [a, val] of Object.entries(sheet.cells || {})) {
      const p = split(a);
      if (!rows.has(p.r)) rows.set(p.r, []);
      rows.get(p.r).push({ a, ...p, val });
    }
    const rowXml = [...rows.keys()].sort((x, y) => x - y).map((r) => {
      const cells = rows.get(r).sort((x, y) => x.c - y.c).map(({ a, val }) => {
        const v = val && typeof val === "object" ? val : { v: val };
        const s = v.s !== undefined ? ` s="${v.s}"` : "";
        if (v.f) return `<c r="${a}"${s}><f>${esc(v.f)}</f>${v.v !== undefined ? `<v>${v.v}</v>` : ""}</c>`;
        if (v.v === undefined || v.v === null) return `<c r="${a}"${s}/>`;
        if (typeof v.v === "number") return `<c r="${a}"${s}><v>${v.v}</v></c>`;
        if (v.inline) return `<c r="${a}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(v.v)}</t></is></c>`;
        return `<c r="${a}"${s} t="s"><v>${si(v.v)}</v></c>`;
      }).join("");
      const rs = sheet.rowStyles?.[r] ? ` s="${sheet.rowStyles[r]}" customFormat="1"` : "";
      return `<row r="${r}"${rs}>${cells}</row>`;
    }).join("");

    const merges = sheet.merges?.length
      ? `<mergeCells count="${sheet.merges.length}">${sheet.merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>`
      : "";
    const cf = sheet.conditionalFormatting || "";
    let drawingTag = "";
    if (sheet.pictures) {
      drawingNo++;
      const pics = [];
      const drawRels = [];
      for (let p = 0; p < sheet.pictures; p++) {
        mediaNo++;
        const bytes = new Uint8Array(sheet.pictureBytes || 64);
        for (let b = 0; b < bytes.length; b += 4096) bytes[b] = (b / 4096) & 255; // not all zeros
        zip.file(`xl/media/image${mediaNo}.png`, bytes, { compression: "STORE" });
        drawRels.push(`<Relationship Id="rId${p + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${mediaNo}.png"/>`);
        pics.push(`<xdr:twoCellAnchor><xdr:from><xdr:col>1</xdr:col><xdr:row>1</xdr:row></xdr:from><xdr:to><xdr:col>3</xdr:col><xdr:row>5</xdr:row></xdr:to><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${p + 2}" name="Picture ${p + 1}"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${p + 1}"/></xdr:blipFill><xdr:spPr/></xdr:pic><xdr:clientData/></xdr:twoCellAnchor>`);
      }
      zip.file(`xl/drawings/drawing${drawingNo}.xml`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${pics.join("")}</xdr:wsDr>`);
      zip.file(`xl/drawings/_rels/drawing${drawingNo}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${drawRels.join("")}</Relationships>`);
      zip.file(`xl/worksheets/_rels/sheet${n}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${drawingNo}.xml"/></Relationships>`);
      overrides.push(`<Override PartName="/xl/drawings/drawing${drawingNo}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
      drawingTag = `<drawing r:id="rId1"/>`;
    }

    zip.file(`xl/worksheets/sheet${n}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="A1"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="20" width="14" customWidth="1"/></cols><sheetData>${rowXml}</sheetData>${merges}${cf}<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/><headerFooter><oddFooter>&amp;L Synthetic</oddFooter></headerFooter>${drawingTag}</worksheet>`);
    overrides.push(`<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
    wbRels.push(`<Relationship Id="rId${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${n}.xml"/>`);
    sheetsXml.push(`<sheet name="${esc(sheet.name)}" sheetId="${n}"${sheet.hidden ? ' state="hidden"' : ""} r:id="rId${n}"/>`);
  });

  const k = spec.sheets.length;
  wbRels.push(`<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>`);
  wbRels.push(`<Relationship Id="rId${k + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`);
  if (spec.calcChain) {
    wbRels.push(`<Relationship Id="rId${k + 3}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/calcChain" Target="calcChain.xml"/>`);
    zip.file("xl/calcChain.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><calcChain xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><c r="J9" i="1"/></calcChain>`);
    overrides.push(`<Override PartName="/xl/calcChain.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.calcChain+xml"/>`);
  }

  zip.file("xl/sharedStrings.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${shared.length}" uniqueCount="${shared.length}">${shared.map((s) => (s.startsWith("RICH:") ? `<si><r><t>${esc(s.slice(5, 9))}</t></r><r><rPr><b/></rPr><t xml:space="preserve">${esc(s.slice(9))}</t></r></si>` : `<si><t xml:space="preserve">${esc(s)}</t></si>`)).join("")}</sst>`);

  zip.file("xl/styles.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFFF00"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/><xf borderId="1" applyBorder="1"><alignment wrapText="1" vertical="top"/></xf><xf borderId="1" applyBorder="1"><alignment horizontal="center"/></xf></cellXfs></styleSheet>`);

  zip.file("xl/workbook.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${sheetsXml.join("")}</sheets><calcPr calcId="191029"/></workbook>`);
  zip.file("xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wbRels.join("")}</Relationships>`);
  zip.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.file("[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${overrides.join("")}</Types>`);

  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}

// ---- synthetic WI layouts ("Bracket assembly", OP-10…OP-50) -----------------------

/** VN HDCV-like: 2 station sheets × 3 STs blocks, plus a legend sheet and a 5S block. */
export function hdcvSpec({ pictureBytes = 64, pictures = 1 } = {}) {
  const station = (title, steps) => {
    const cells = {
      A1: "WORK INSTRUCTION / HƯỚNG DẪN CÔNG VIỆC",
      A2: "TITLE:", C2: title,
      A3: "SOP #", C3: "PROD-WI-0001",
      E3: "Model:", F3: "BRK-100",
      A4: "Date of Issue", C4: "2026-01-15",
      E4: "Made By", F4: "Synthetic Author",
    };
    // Two STs blocks in the left column and one on the right, same row as the first.
    const places = [["A8", "B8"], ["G8", "H8"], ["A14", "B14"]];
    steps.forEach((text, i) => {
      const [lab, val] = places[i];
      cells[lab] = "STs";
      cells[val] = text;
    });
    cells.A20 = "5S";
    cells.A22 = "STs";
    cells.B22 = "Keep the bench clean";
    return cells;
  };
  return {
    sheets: [
      {
        name: "CĐ1",
        cells: station("RÁP THÂN BRACKET", [
          "Lấy thân bracket đặt vào đồ gá\nChú ý: mặt phẳng hướng lên",
          "Bắt 2 vít M4",
          "Siết vít lực 1.2 Nm\nKiểm tra vít không lỏng",
        ]),
        merges: ["B8:E12", "H8:K12", "B14:E18", "C2:F2", "A20:F20"],
        pictures, pictureBytes,
      },
      {
        name: "CĐ2",
        cells: station("LẮP NẮP", [
          "Đặt nắp lên thân",
          "Ép nắp bằng máy ép",
          "Note: test kín khí 5 giây",
        ]),
        merges: ["B8:E12", "H8:K12", "B14:E18"],
      },
      { name: "List of legends", cells: { A1: "STs", B1: "Standard step symbol" } },
    ],
  };
}

/** Ningbo SOP-like: two station sheets T01/T02 + a "Bảng sắp xếp" motion table. */
export function ningboSpec() {
  const station = (code, name, method, standard) => ({
    A1: "BẢN HƯỚNG DẪN CÔNG VIỆC",
    H1: "WAHL ME WI GY 0001",
    A3: "Công đoạn", B3: code,
    D3: "Tên công việc", E3: name,
    A5: "Phương pháp làm việc", E5: "Tiêu chuẩn chất lượng",
    A6: method, E6: standard,
    A12: "Công cụ, đồ gá", A13: "Tua vít điện",
    E12: "Vật tư sử dụng", E13: "Vít M4",
  });
  return {
    sheets: [
      { name: "T01", cells: station("T01", "Lắp thân", "Như Hình 1, đặt thân vào đồ gá\nNhư Hình 2, bắt vít M4", "1. Vít không lỏng 2. Không trầy xước"), merges: ["A6:D10", "E6:H10"] },
      { name: "T02", cells: station("T02", "Lắp nắp", "1. Đặt nắp\n2. Ép nắp", "1. Nắp kín đều"), merges: ["A6:D10", "E6:H10"] },
      {
        name: "Bảng sắp xếp công đoạn",
        cells: {
          A1: "Trạm làm việc", B1: "Phân rã động tác",
          A2: "T01", B2: "Lấy thân bracket",
          B3: "Đặt thân vào đồ gá",
          B4: "Bắt vít M4",
          B5: "Chuyển sang công đoạn tiếp theo",
          A6: "T02", B6: "Đặt nắp",
          B7: "Ép nắp",
        },
        merges: ["A2:A5", "A6:A7"],
      },
    ],
  };
}

/** Control-plan-like: 2-row header, STT/Tên công đoạn merged down. */
export function cpSpec() {
  return {
    sheets: [{
      name: "Control Plan",
      cells: {
        A1: "CONTROL PLAN",
        A3: "STT", B3: "Tên công đoạn", C3: "Quy trình", D3: "Yêu cầu quy trình & Lưu ý", E3: "Phương pháp đo",
        A4: "", B4: "Process Name", C4: "Operation", D4: "Requirement", E4: "Measurement",
        A5: "10", B5: "Lắp thân", C5: "Đặt thân vào đồ gá", D5: "Đúng chiều", E5: "Mắt",
        C6: "Bắt vít M4", D6: "Lực 1.2 Nm", E6: "Tua vít lực",
        A7: "20", B7: "Lắp nắp", C7: "Ép nắp", D7: "Kín khí", E7: "Máy test kín",
      },
      merges: ["A5:A6", "B5:B6"],
    }],
  };
}

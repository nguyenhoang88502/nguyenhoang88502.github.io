# PFMEA Risk Studio — Build Plan for Claude Code

**Target:** `https://nguyenhoang88502.github.io/PFMEA_Risk_Studio/`
**Repo:** `nguyenhoang88502/nguyenhoang88502.github.io` (GitHub Pages, static) and `portfolio-ai-proxy` (existing Vercel proxy repo)
**Owner:** Hoang (Wahl Vietnam NPI)

> Read this whole file before writing code. Work phase by phase (§10). Commit at the end of each phase with the phase name in the message. Don't touch other folders in the Pages repo except the one tool card in `NPI_tool/tool.html` (Phase 9).

---

## 0. What we are building (one paragraph)

The app is a browser tool with four stages:
1. **Drop in** a Work Instruction / SOP Excel file (`.xlsx` / `.xlsm`) or paste text. The file is read **in the browser**, and the app extracts the process steps and the checks they mention.
2. The user reviews the steps and can **add, remove, rename, reorder or regroup** them.
3. The user adds failure modes, one at a time or by pasting a table. AI drafts the failure mode, cause, effect, S/O/D, a reason for each score, and a confidence value. Drafts wait in a staging area.
4. The user reviews the rows in a register with an inspector: S/O/D sliders with plain-language labels, live RPN, risk colour, rank, a KPI strip and a Pareto chart. The user can "Refine with note" and Confirm rows.

Exports:
- **Excel:** the user uploads the Wahl VN (WVN) PFMEA template; the app writes values into it cell by cell and leaves the formatting untouched. There is also a generic fallback layout.
- **Google Sheet** (optional, via Apps Script): keeps initial vs current S/O/D, logs every change in a Revisions tab, and adds a PFMEA menu.

Full feature description: see `SPEC.md` (copy of Hoang's "What It Is and What It Does" text; save it into the folder in Phase 0).

---

## 1. Hard constraints & decisions (do not change without asking Hoang)

1. **Static frontend, no build step.** This matches the rest of the repo. Use plain ES modules (`<script type="module">`). Libraries come from CDN only:
   - **JSZip** (cdnjs) — required. It is used both for **reading** dropped WI/SOP `.xlsx` files and for the template export. Don't add SheetJS: `.xlsx` is just zipped XML, and one library covers both jobs.
   - **ExcelJS** (cdnjs) — optional, only for the generic fallback export. It may be lazy-loaded.
   - Nothing else. The Pareto chart is hand-written SVG, not a chart library.
2. **The public repo must never contain company data.** That means no Wahl template file, no real SOP, no real PFMEA rows, and no Wahl part numbers in fixtures. Test fixtures and demo data are synthetic: a generic "Bracket assembly" process, OP-10…OP-50. Generate the test template in code (§9).
3. **The API key never reaches the browser.** All AI calls go through the existing Vercel proxy repo `portfolio-ai-proxy` as a new endpoint `/api/pfmea`. Reuse its `ALLOWED_ORIGIN` pattern.
4. **Data-privacy gate.** SOP text and failure modes are company-internal. Sending them to DeepSeek is a policy decision Hoang must clear with Wahl IT/QA.
   - On first use, the app shows a one-time notice that must be acknowledged.
   - The app has a **Manual mode** (AI off) in which every stage still works without any network calls. A local rule-based step extractor (§6.4) is the fallback.
5. **The AI provider is swappable.** The proxy reads `AI_PROVIDER`, `AI_BASE_URL`, `AI_MODEL` and `AI_API_KEY` from env. Default: DeepSeek (`https://api.deepseek.com`, OpenAI-compatible `/chat/completions`, model `deepseek-chat`, `response_format: {type: "json_object"}`). **Verify these values against current DeepSeek docs before coding.**
6. **The AI never decides; it drafts.** Nothing enters the register as Confirmed without a user click. Every score change carries a `source` (`ai` | `user` | `refine`) and goes into the revision log.
7. **Scales come from data, not code.** The default scale set is the WVN one (§4), copied from the company template's `SEv`, `Probability` and `Detectability` sheets. The spec mentions AIAG-VDA. Support a second scale set only if Hoang supplies the text; do not reproduce AIAG-VDA handbook tables from memory.
8. **UI language is EN/VI with a light/dark theme,** like `NPI_tool/tool.html`. Store the choice in localStorage keys `pfmeaStudioLang` and `pfmeaStudioTheme`.

---

## 2. Folder layout

```
PFMEA_Risk_Studio/
  index.html              # app shell (one page, four stages)
  SPEC.md                 # Hoang's product description (verbatim)
  PLAN.md                 # this file
  README.md               # setup guide for the one-time admin (Phase 9)
  css/
    app.css
  js/
    main.js               # boot, router between stages, autosave wiring
    store.js              # single state object + subscribe/emit + undo-free mutations
    persist.js            # localStorage (state) + IndexedDB (template file)
    i18n.js               # EN/VI strings
    scales.js             # WVN S/O/D tables + label helpers
    risk.js               # RPN, band, AP, rank, KPIs, pareto data
    ai.js                 # calls to proxy, schema validation, retries
    extract-local.js      # rule-based SOP step extractor (manual mode / fallback)
    xlsx-reader.js        # JSZip → { sheets:[{name, cells:Map, merges, images:n}] } (read-only)
    wi-detect.js          # layout detectors: VN HDCV, Ningbo SOP, Ningbo/WVN CP, generic table, generic text
    tsv.js                # paste-table parser (Excel clipboard → rows)
    xlsx-template.js      # JSZip XML-patch writer into uploaded template
    xlsx-generic.js       # fallback 13-col export (ExcelJS)
    sheet-sync.js         # Google Apps Script client
    ui/
      stage1-sop.js         # drop zone + paste box + sheet picker + "text to be sent" preview
      stage2-steps.js
      stage3-failures.js
      stage4-register.js
      inspector.js
      pareto.js
      kpi.js
      dialogs.js          # scale "?" popover, privacy notice, export preview
  apps-script/
    Code.gs               # Google Sheet backend (copy-paste deploy)
    appsscript.json
  tests/
    risk.test.mjs
    tsv.test.mjs
    wi-detect.test.mjs      # synthetic HDCV / Ningbo SOP / CP layouts built in code
    xlsx-template.test.mjs  # builds synthetic WVN-like template in code
    e2e.spec.mjs            # Playwright smoke (optional)
```

The proxy lives in a separate repo (`portfolio-ai-proxy`): add `api/pfmea.js` there. Add `prompts/pfmea-*.md` as well if the prompts are kept as files.

---

## 3. Data model (single state object, versioned)

```js
// localStorage key: "pfmeaStudio.v1"   (debounced autosave 500 ms on every mutation)
{
  version: 1,
  stage: 1,                              // 1..4, restored on reload
  ack: { privacy: false, aiEnabled: true },
  project: { name: "", dept: "", process: "", subProcess: "", model: "",
             docNumber: "", preparedBy: "", approveBy: "", revision: "", reviewDate: "",
             threshold: 100, defaultOwner: "" },
  sop: { text: "", checksFound: [ { text, stepId|null } ] },
  sources: [ { id: "f_01", fileName: "WI_3031169.xlsx", kind: "hdcv"|"ningbo_sop"|"cp"|"table"|"text",
               sheetsUsed: ["CĐ1","CĐ2"], docNo: "", model: "", importedAt } ],   // file itself NOT stored
  groups: [ { id: "g_1", name: "CĐ1 – Ráp thân clipper 1" } ],     // station / Item-Function; ordered
  steps: [ { id: "s_ab12", groupId: "g_1", op: "OP-10", name: "Load part onto fixture",
             sourceQuote: "…", sourceRef: "f_01!CĐ1!B14",          // file/sheet/cell it came from
             origin: "file"|"ai"|"manual", flagged: false } ],       // ordered array = order
  drafts: [ FailureRow ],                 // staging area, NOT in register
  rows:   [ FailureRow ],                 // register (draft or confirmed)
  revisions: [ { ts, rowId, field, from, to, source, note } ],
  sheet: { url: "", token: "", lastSync: null }
}

FailureRow = {
  id: "r_xy34", stepId: "s_ab12",
  failureMode: "", cause: "", effect: "",
  prevention: "", detection: "",          // current controls, kept separate internally
  S: 7, O: 5, D: 6,
  reasons: { S: "", O: "", D: "" }, confidence: 0.72,
  status: "draft" | "confirmed",
  initial: { S, O, D } | null,            // set at first confirm, never changed after
  action: "", owner: "", targetDate: "", controlPlan: "", openStatus: "Open"|"Closed",
  userFilled: { failureMode: true, cause: false, … }   // from paste: never overwritten by AI
}
```

Rules:
- RPN, band, AP, rank and the KPIs are **derived**, never stored.
- Every change to S/O/D, failure mode, cause, effect, the controls or the action pushes one entry to `revisions`.
- **Deleting a step:**
  - If the step has no rows, delete it immediately and show an "Undo" toast for 10 s.
  - If the step has rows, show a confirm dialog with two choices: move its rows to another step (a picker), or move them to "Unassigned". Rows are never deleted silently.
- **Deleting a group** follows the same rule for its steps.
- **OP numbering:**
  - OP numbers are user-editable text.
  - A "Renumber" button rewrites them as 10, 20, 30… in list order. Sub-steps under a group get 10.1, 10.2, … when the layout is two-level. It asks for confirmation first, because confirmed rows keep their step link by `id`, not by OP.
- Steps can be added, removed or moved at any time, including from the Stage 4 register (step menu "Add step below / Rename / Move / Delete"). Each such change is logged in `revisions` with field `step`.

---

## 4. Scales (`scales.js`) — WVN defaults

Source: the WVN template's `SEv`, `Probability` and `Detectability` sheets. Keep the English original. Add a VI translation and a short "on the line" hint per level, and mark those hints as editable text in `i18n.js`.

| # | Severity (WVN `SEv`) | Occurrence (WVN `Probability`) | Detection (WVN `Detectability`) |
|---|---|---|---|
| 10 | Dangerously high — could injure customer or employee | Very high — > 1 in 2 | Absolute uncertainty — control cannot detect |
| 9 | Extremely high — noncompliance with regulations | Very high — 1 in 3 | Very remote chance to detect |
| 8 | Very high — unit inoperable / unfit for use | High — 1 in 8 | Remote |
| 7 | High — high degree of customer dissatisfaction | High — 1 in 20 | Very low |
| 6 | Moderate — partial malfunction | Moderate — 1 in 80 | Low |
| 5 | Low — performance loss, customer complains | Moderate — 1 in 400 | Moderate |
| 4 | Very low — minor performance loss | Moderate — 1 in 2,000 | Moderately high |
| 3 | Minor — nuisance, no performance loss | Low — 1 in 15,000 | High |
| 2 | Very minor — not readily apparent | Low — 1 in 150,000 | Very high |
| 1 | None — not noticeable | Remote — < 1 in 1,500,000 | Almost certain |

**Process-control hints for D.** The WVN D wording is written for design controls. Add these hints as labels under the slider, and give the AI the same hints:
- 10 = no check exists
- 8–9 = check after the step / random audit
- 7 = operator visual / tactile check at the station
- 5–6 = operator gauge / scale reading, or a machine alarm only
- 3–4 = machine detects and holds the part
- 1–2 = poka-yoke

Slider label format: `"Occurrence 7 — High — about 1 in 20"`. The "?" button opens the full 1–10 table for that dimension.

---

## 5. Risk logic (`risk.js`) — pure functions, unit-tested

- `rpn(r) = S*O*D`, but only when all three are integers from 1 to 10; otherwise `null`.
- **Band** (colour). These match the WVN template's conditional formatting (> 100 highlighted, 50–100 second tier):
  - **red**: RPN ≥ 200, or (S ≥ 9 and not (O ≤ 2 and D ≤ 3))
  - **orange**: RPN > threshold (default 100)
  - **amber**: RPN 50–threshold
  - **green**: RPN < 50
- **Action Priority** (label it "WVN AP rule" in the UI and the docs; it is *not* the AIAG-VDA AP table):
  - **High** = band red or orange
  - **Medium** = band amber, or (S ≥ 7 and D ≥ 7)
  - **Low** = otherwise
- **Rank** = position by RPN descending; ties are broken by S, then O.
- **KPIs**: max RPN, average RPN (confirmed + drafts in the register), count of rows with RPN > threshold, count of drafts.
- **Pareto**: rows sorted by RPN descending, each with its bar value and cumulative %. Show the top 20 and an "others" bar.
- **Suggested action by AP** (used only when the action field is empty):
  - High → "Error-proof the cause (fixture/poka-yoke) or add automatic detection that holds the part; review by …"
  - Medium → "Add first-piece / patrol check and update WI"
  - Low → "Monitor; no action required".

---

## 5b. Reading dropped WI / SOP files (`xlsx-reader.js`, `wi-detect.js`)

**Input**
- Accept files by drag-and-drop onto the Stage 1 drop zone, or through a "Choose file" button. Several files at once are allowed, e.g. the VN WI plus the Ningbo SOP for the same model.
- Accepted types: `.xlsx`, `.xlsm`.
- `.xls` (old binary format) is refused with the message "Open in Excel → Save As .xlsx". `.csv` / `.txt` go to the paste box.
- Maximum size is 40 MB per file. Real HDCV files are ~17 MB because of the pictures; read only the XML parts and **never decode images**.
- Everything happens locally. The file itself is not uploaded anywhere and is not stored. Only the extracted text is kept in state, and that text is sent to AI only after the user clicks Extract.

**Reader (`xlsx-reader.js`)**
- Use JSZip and `DOMParser` to read:
  - `xl/workbook.xml` — sheet names, order and hidden state;
  - `xl/sharedStrings.xml` — join rich-text runs `<r><t>`;
  - each sheet's XML — values (`t="s"`, `inlineStr`, `str`, numbers, cached formula values) and `<mergeCell>` ranges;
  - the per-sheet count of drawings, used only to show "N pictures (not read)".
- Output: `{ sheets: [ { name, hidden, cells: Map("B14" → text), maxRow, maxCol, merges } ] }`.
- Normalise text: replace `\r\n` with `\n`, trim, collapse runs of spaces, and keep the Vietnamese and Chinese characters unchanged.

**Layout detectors (`wi-detect.js`).** Each detector returns `{ kind, score, groups, steps, checks, meta }`; the highest score wins. The user can override the detected kind from a dropdown. Base every rule on **label text**, never on fixed cell addresses, because templates drift between models.

1. **VN HDCV / Work Instruction** (`PROD-WI-…`).
   - **Signals:**
     - a sheet containing "Work Instruction" or "Hướng Dẫn Công Việc";
     - cells labelled `STs`;
     - the labels `TITLE:`, `SOP #`, `Model:`.
   - **Groups and steps:**
     - One group per sheet, named `<sheet name> – <TITLE value>` (e.g. "CĐ1 – RÁP THÂN CLIPPER 1").
     - Every `STs` label cell → the step text is the first non-empty cell to its right on the same row (or the merged anchor).
     - Steps are ordered by row, then column.
     - Lines starting with "Chú ý:" / "Note:" inside the step text become **checks** attached to that step. Lines like "Kiểm tra …", "Test …", "Đo …" also become checks.
   - **Meta:** SOP number, model, Date of Issue, Made By.
   - **Skip:** sheets named like "List of legends", and blocks titled "LAYOUT STANDARD" / "5S".
2. **Ningbo SOP** (`WAHL ME WI GY …`, "BẢN HƯỚNG DẪN CÔNG VIỆC", sheets T01…T0n).
   - **Signals:**
     - the labels "Tên công việc", "Phương pháp làm việc", "Tiêu chuẩn chất lượng";
     - a sheet named "Bảng sắp xếp…".
   - **Groups:** one per station sheet. The name is the "Tên công việc" value, prefixed by the "Công đoạn" code (T01…).
   - **Steps:**
     - Split the "Phương pháp làm việc" text on "Như Hình n," / "Hình n" / numbered lines.
     - If the "Bảng sắp xếp" table exists, offer it as a **finer** alternative: use its "Phân rã động tác" rows, grouped by "Trạm làm việc". Exclude rows that are only "Lấy …" (pick) or "Chuyển sang công đoạn tiếp theo" (pass); the user can switch them back on.
   - **Checks:** the numbered items in "Tiêu chuẩn chất lượng".
   - **Meta:** document number, model, tools ("Công cụ, đồ gá"), materials ("Vật tư sử dụng").
   - Show a banner: "Ningbo document — reference only; confirm against VN WI".
3. **Control Plan** (Ningbo `…控制计划`, or the WVN CP template).
   - **Signal:** a header row containing "Tên công đoạn" / "Process Name" together with "Phương pháp đo" / "Measurement".
   - **Groups:** taken from the STT / Tên công đoạn column. Its merged cells are expanded down to every row they cover.
   - **Steps:** from "Quy trình" / Operation.
   - **Checks:** from "Yêu cầu quy trình & Lưu ý" combined with the measurement method.
4. **Generic table.**
   - **Signal:** a sheet with a header row whose labels match a step or operation column (Step, Operation, Công đoạn, Bước, Thao tác…).
   - **Mapping:** a column-mapping UI, the same one as the Stage 3 paste.
5. **Generic text** (fallback).
   - Flatten all visible sheets row by row into text, keeping the sheet name as a heading.
   - Then use `extract-local.js` or AI `extract_steps`.

**Sheet picker** (shown after the drop)
- One row per sheet, with: a checkbox, the detected kind, the number of steps and checks found, and the picture count.
- Hidden sheets are unchecked by default.
- A preview pane shows **exactly the text that would be sent to AI**. It is editable, so the user can redact names or part numbers before sending.

**Import modes** (when steps already exist)
- **Replace:** confirm first, then replace the steps; rows of removed steps go to "Unassigned".
- **Append as new groups.**
- **Merge:** match by normalised step name; unmatched steps are added.

**Optional AI cleanup**
- The detectors' output is usually good enough to skip AI.
- An "Improve with AI" button calls `extract_steps`, sending the detector's structured output instead of raw text. AI may only **rename, split or join** steps; it may not invent steps.
- The `sourceQuote` / `sourceRef` check (§6.4) still applies.

---

## 6. AI layer

### 6.1 Proxy endpoint (in `portfolio-ai-proxy`: `api/pfmea.js`)

- `POST /api/pfmea`, body `{ task, payload, lang }`, where `task` is one of `extract_steps`, `score`, `score_batch` or `refine`.
- Checks, in order:
  - method is POST;
  - `Origin` is in `ALLOWED_ORIGINS` (comma list: `https://nguyenhoang88502.github.io,http://localhost:8000`);
  - optional `X-App-Passcode` header matches `APP_PASSCODE` when that env var is set;
  - body ≤ 60 KB; SOP text ≤ 30 000 chars; batch ≤ 40 rows.
- Simple per-IP rate limit, held in memory (best-effort): 30 requests per 10 minutes.
- Upstream call: `temperature: 0.2`, `response_format: json_object`, timeout 45 s. Return `{ ok, data }` or `{ ok:false, error }`.
- The system prompt is built server-side per task. It **includes the scale tables from §4 as JSON**, so the model anchors to WVN levels. The client sends only data, never prompts.
- Env vars: `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY`, `ALLOWED_ORIGINS`, `APP_PASSCODE` (optional). Keep the existing `/api/chat` unchanged.

### 6.2 Task contracts (the model must return exactly this JSON; the client validates it)

**extract_steps**: input `{ sopText }`, or `{ structured: { groups, steps, checks } }` when the input came from a file. Output:
```json
{ "groups": [ { "name": "CĐ1 – …" } ],
  "steps": [ { "group": "CĐ1 – …", "op": "OP-10", "name": "…", "sourceQuote": "exact substring of SOP" } ],
  "checks": [ { "text": "visual inspection for leaks", "op": "OP-30" } ] }
```

**score / score_batch**: input `{ steps:[{id,op,name}], checks:[…], items:[{ stepId, text?, failureMode?, cause?, effect?, prevention?, detection? }] }`. Output, per item:
```json
{ "stepId":"…", "failureMode":"…", "cause":"…", "effect":"…",
  "prevention":"…", "detection":"…",
  "S":7, "O":5, "D":6,
  "reasons":{"S":"…","O":"…","D":"…"}, "confidence":0.0-1.0 }
```

**refine**: input `{ row, note }`. Output is the same row shape plus a `changed` list naming the fields that changed.

### 6.3 Prompt rules (write them into the system prompt)

- PFMEA only. A failure mode is *how the step fails its requirement*, not a requirement or a part name.
- A cause must be specific and actionable. "Operator error" or "material defect" alone is not allowed.
- An effect names who is affected and how: end user, next station or plant.
- Detection is scored on the **existing** check found in the SOP (`checks`). If there is no check, D = 10. An operator visual check is ≥ 7.
- O is based on frequency evidence in the text, if any. Otherwise score it from the prevention control and keep confidence ≤ 0.6.
- Each reason starts with the level label, e.g. "Occurrence 7 — 1 in 20: …".
- Never invent steps that are not in the SOP. Every `sourceQuote` must be copied verbatim.
- Fields the user filled (`userFilled`) are returned unchanged.
- Answer in the requested `lang` (`en` or `vi`). Keep the numbers as integers.

### 6.4 Client validation (`ai.js`)

- Parse the JSON, clamp S/O/D to integers 1–10 and confidence to 0–1, and drop unknown `stepId`s.
- **Anti-hallucination check:** each extracted step's `sourceQuote` must be found in the SOP (normalised whitespace, case-insensitive). If it isn't, set `flagged: true` and show a warning chip "not found in SOP".
- On invalid JSON, retry once with "Return only valid JSON matching the schema". On a second failure, show an error and keep the user's input.
- Re-apply the `userFilled` protection on the client too.
- **Manual mode / AI failure fallback:** `extract-local.js` splits the SOP on numbered lines, bullets, table rows or sentences containing an action verb. It numbers steps OP-10, OP-20… and finds checks with a keyword list (inspect, check, verify, test, measure, kiểm tra, đo, test dòng…). In manual mode, scoring sliders start empty and nothing is auto-filled.

---

## 7. UI (single page, four stages)

**Layout**
- Top bar: app name, project name, stage stepper (1–4), EN/VI toggle, theme toggle, Export menu, Sync button, AI on/off indicator.
- KPI strip (always visible from Stage 3 on): max RPN, average RPN, number above threshold, number of drafts.

**Stage 1 — Drop file or paste SOP**
- A large drop zone: "Drop WI / SOP Excel here (.xlsx) — or click to choose". It accepts several files.
- Below it, a "…or paste text" textarea with a character counter.
- After a drop:
  - a file card per file (name, detected kind, document no., model);
  - the sheet picker and text preview from §5b;
  - buttons "Use detected steps" (no AI) and "Improve with AI".
- The privacy notice blocks the first AI call until it has been acknowledged.
- Parse errors are shown on the file card. They never wipe existing work.

**Stage 2 — Review steps (add / remove / edit)**
- A two-level list: **group (station / Item-Function) → steps**. A single-level SOP shows one default group.
- **Per step:**
  - inline-edit the OP and the name;
  - ↑ / ↓ buttons and drag-and-drop (within a group or across groups);
  - "Insert step below";
  - Duplicate;
  - Delete (follows the rules in §3: Undo toast, or a picker for steps that have rows);
  - a source chip (`file` / `ai` / `manual`) whose tooltip shows `sourceRef`, e.g. "WI_3031169.xlsx › CĐ2 › I23";
  - a warning chip when the step is `flagged`.
- **Per group:** rename, add step, move the group up/down, delete the group, collapse.
- **Toolbar:** "+ Add group", "+ Add step", "Renumber OP", "Select several → Delete / Move to group", and an "Import more from file" button (Replace / Append / Merge).
- **Keyboard:**
  - Enter in a name field adds a step below.
  - Ctrl/Cmd + ↑/↓ moves the step.
  - Delete on an empty name removes the step.
- A "checks found" sidebar: each check shows the step it belongs to and can be reassigned by dropdown or drag. Checks can be added and deleted too.
- "Confirm steps" moves on to Stage 3. Steps stay editable later, from this stage via the stepper and from the Stage 4 step menu.

**Stage 3 — Add failure modes**
- Tab A, one at a time: step dropdown + free-text box → "Draft with AI".
- Tab B, paste a table: paste from Excel (TSV) or CSV. A column-mapping row is shown; it is auto-guessed from the headers (EN/VI synonyms, and the WVN headers "Potential Failure Mode(s)", "Potential Cause(s)/ Mechanism(s) of Failure", "Sev", "Prob", "Det", "Current Design Controls"). Rows with a step name that doesn't match an existing step get mapped manually.
- The staging list shows each draft card with its scores, reasons and a confidence chip, plus Accept / Edit / Discard. "Accept all" moves the drafts into the register as **status draft (violet)**.

**Stage 4 — Register + Inspector**
- Left side:
  - The register, grouped by step in collapsible sections. Each section header shows the row count and max RPN.
  - Row columns: FM, cause, effect, S, O, D, RPN, AP pill, band colour bar, status.
  - The Pareto SVG below the register; clicking a bar selects that row.
- Right side, the inspector:
  - RPN (big), band label, "Rank 3 of 27".
  - Three sliders, each with its live label and a "?" popover.
  - The reason text from the AI.
  - Editable fields: FM, cause, effect, prevention, detection, action, owner, target date.
  - Buttons: "Refine with note" (modal → `refine` → shows a diff → Apply), "Confirm", "Delete".
- "Confirm all drafts" in the toolbar opens a count dialog.
- Every slider move updates RPN, band, rank, KPIs and Pareto in the same frame (via `requestAnimationFrame`). There is no save button: autosave runs.

**Accessibility**
- Sliders are `<input type=range>` with `aria-valuetext` set to the label.
- Colour is never the only signal: show the band name as text.
- Every action is reachable by keyboard.

**Visual style**
- Match the `NPI_tool/tool.html` look: CSS variables, light/dark.
- Use the WVN band colours (green / amber / orange / red); drafts are violet.

---

## 8. Exports

### 8.1 Template export (`xlsx-template.js`) — the critical piece

**Approach.** Patch the template's XML with JSZip. **Do not** load the template into SheetJS or ExcelJS and re-save it: that loses images, conditional formatting and header/footer. This approach has already been proven on the WVN file manually.

**Algorithm**
1. Store the uploaded template's ArrayBuffer in IndexedDB (`pfmeaStudio/template`) so it is only uploaded once. Show its filename with a "replace" button.
2. Unzip it and read `xl/workbook.xml` and `xl/_rels/workbook.xml.rels` to list the sheets. The user picks the target sheet; default to the first sheet whose header row matches.
2b. **Group / step mapping:**
   - If the template has a `Step` column (the 7065 layout): `Item / Function` ← group name and `Step` ← step name.
   - Otherwise: `Item / Function` ← the step name, prefixed by its group when there is more than one group.
3. **Find the header row:** scan rows 1–15 for a cell whose shared or inline string matches `/Potential Failure Mode/i`. Then map columns by matching header text, case-insensitively and allowing the WVN typo variants:
   - `No.` → item
   - `Item / Function` → step
   - `Step` → sub-step (optional; present in the 7065 layout)
   - `Potential Failure Mode(s)` → FM
   - `Potential Effect(s)` → effect
   - `Sev` → S
   - `Potential Cause(s)` → cause
   - `Prob` / `Occ` → O
   - `Current … Controls` → controls
   - `Det` → D
   - `RPN` → RPN
   - `Recommended Action(s)` → action
   - `Responsibility…` → owner + date
   - `Actions Taken`, `New Sev/Occ/Det/RPN` → result columns
4. Data start row = header row + 2 when the header spans two rows (there is a merged range on the header row, or the next row contains "Actions Taken"); otherwise header row + 1.
5. **Header block:** for the labels `Dept:`, `Process:`, `Sub-Process:`, `Doc. Number`, `Prepared By`, `Approve by`, `Revison/Revision`, `Review Date`, write the matching project field into the first cell to the right of the label (or the anchor of the merged range to its right), but only if that cell is empty.
6. **Find the first empty data row:** the first row ≥ data start whose FM, cause and S cells are all empty.
7. **Merges inside the data region:** the WVN template keeps stale merges from old data (e.g. `A9:A10`, `B11:B15`).
   - Remove every `<mergeCell>` that lies entirely below the data start row.
   - Then add new merges for the item-number and step columns over each step group, WVN style: one merged No./Item cell per step.
8. **Writing cells:**
   - Text goes in as `t="inlineStr"` with `<is><t xml:space="preserve">…</t></is>`.
   - Numbers go in as `<v>`.
   - Keep each cell's existing `s` (style) attribute.
   - If a target row or cell doesn't exist, clone the style of the last formatted data row in that column.
   - **Never overwrite a cell that has `<f>`.** If the RPN column has a formula, leave it alone and delete its cached `<v>`. If the template has no formula there, write `S*O*D` as a formula `<f>`.
   - For rows beyond the template's formula rows, add the formula following the same pattern, with the references shifted.
9. **Controls column:** the WVN template has a single "Current Design Controls" column. Write it as `PC: <prevention> | DC: <detection>`.
10. **Owner and date** go together into "Responsibility & Target Completion Date" as `<owner> – <yyyy-mm-dd>`.
11. Delete `xl/calcChain.xml` along with its rel and its content-type override. Set `<calcPr fullCalcOnLoad="1"/>` in `workbook.xml`.
12. Zip with `[Content_Types].xml` first, DEFLATE, and download it as `<project>_PFMEA_<yyyymmdd>.xlsx`.
13. **Preview dialog before download:** one line per step, e.g. "OP-20 · Torque station — 3 rows, max RPN 216". Show the target sheet name, the first data row, and a warning if any rows had to be added beyond the template's formatted area.

**Fallback.** When no template is uploaded, `xlsx-generic.js` builds a generic 13-column sheet with ExcelJS:
- Columns: Item, Process Step, Failure Mode, Cause, Effect, S, O, D, RPN (formula), AP, Recommended Action, Owner, Target Date.
- Bold header, frozen header row, autofilter, column widths.

**Phase 8 (optional): Control Plan export** into Hoang's `WVN_ControlPlan_Template.xlsx`, using the same writer. Mapping per confirmed row:
- process no. ← OP
- product char ← the requirement / FM inverse
- special char class ← S (※ for S 9–10, ● for 7–8, ○ otherwise)
- control method ← detection
- reaction plan ← empty, for the user
- PFMEA Ref ← row item no.

### 8.2 Project file
"Download project (.json)" and "Open project (.json)" let users move between machines without the Sheet.

---

## 9. Google Sheet backend (`apps-script/Code.gs`)

**Tabs** (created by `setupSheets()`):
- `Register`, with columns: RowID | Step | OP | Failure Mode | Cause | Effect | S_init | O_init | D_init | RPN_init | S_cur | O_cur | D_cur | RPN_cur | AP | Control Plan | Owner | Target Date | Status | Last Updated
- `Revisions`: Timestamp | RowID | Field | From | To | Source | Note | User
- `Config`: Project | Threshold | Default Owner | Owner Email | Token

**Web app**
- Deploy as "Execute as me" with access for "Anyone with the link".
- `doPost(e)` reads `JSON.parse(e.postData.contents)`. The client sends a **text/plain** POST so the browser skips CORS preflight, the same pattern as `saigon_bucketlist`.
- It returns `ContentService…setMimeType(JSON)`.
- Check `payload.token === Config!Token`. If it doesn't match, reject.
- Wrap all writes in `LockService.getScriptLock()`.

**Action `sync`** (`{rows, revisions}`):
- **New RowID:** write `init` = `cur` = the current scores.
- **Existing RowID:** update only the `cur` fields, AP, control plan, owner, date, status and last-updated. **Never touch the `_init` columns.**
- Append every client revision that is newer than the last sync timestamp stored in the sheet. Also append a server-side diff for any field that changed and wasn't already logged.
- RPN columns are sheet formulas (`=S*O*D`) so they can be recalculated.

**Menu** (`onOpen`), titled "PFMEA":
- Set up sheets
- Recalculate all RPNs (rewrites formulas)
- Show only open items (filter Status ≠ Closed)
- Clear filter
- Email register to owner (MailApp to Config Owner Email; requires a confirm dialog; this is the only place email is sent)
- Show revision history (sidebar filtered to the selected RowID)

**Client (`sheet-sync.js`)**
- Settings: the Sheet web-app URL and the token, stored in state.
- The Sync button posts the full register.
- Show the last-sync time and per-row "synced/unsynced" dots.
- Sync runs on demand (and optionally after Confirm). It never runs silently on every keystroke.

---

## 10. Phases (each ends with a commit and its acceptance checks)

| Phase | Deliverable | Acceptance |
|---|---|---|
| **0** Scaffold | Folder, `index.html` shell, CSS variables, i18n EN/VI, theme toggle, `SPEC.md`, `store.js`, `persist.js` | Page loads at `/PFMEA_Risk_Studio/`, toggles persist, refresh restores stage |
| **1** Domain logic | `scales.js`, `risk.js` + `tests/risk.test.mjs` | `node --test` passes: RPN null on missing scores, band/AP rules incl. S=9,O=2,D=3 → not red; rank tie-break |
| **2a** File import | `xlsx-reader.js`, `wi-detect.js` (HDCV, Ningbo SOP, CP, generic table, generic text), drop zone, sheet picker, editable "text to send" preview, Replace/Append/Merge; `tests/wi-detect.test.mjs` with **synthetic** fixtures built in code that mimic each layout (`STs` blocks; T01 sheets with "Phương pháp làm việc"; CP header with merged STT) | HDCV-like fixture with 2 sheets × 3 `STs` blocks → 2 groups, 6 steps in row/col order, "Chú ý:" lines become checks; a 17 MB file with images parses in < 3 s and images aren't decoded; `.xls` shows the re-save message |
| **2b** Stage 1–2 (paste + editor) | Paste box + local extractor; two-level step editor: insert / duplicate / delete with undo / delete-with-rows picker / drag across groups / add-rename-delete groups / multi-select / renumber / keyboard shortcuts; checks sidebar | Synthetic SOP of 6 numbered lines → 6 steps OP-10…OP-60; delete step with 2 rows → rows reassigned, never lost; Undo restores a deleted empty step; reload keeps everything |
| **3** Stage 3–4 (manual) | One-at-a-time + TSV paste (with `tsv.test.mjs`), staging, register grouped by step, inspector sliders with labels + "?" popover, KPI strip, Pareto SVG, Confirm / Confirm all, revisions log | Moving a slider updates RPN/band/rank/KPI/Pareto in the same frame; revisions recorded with `source:user` |
| **4** Proxy | `api/pfmea.js` in `portfolio-ai-proxy` (origin allowlist, passcode, limits, provider env, schemas in prompt) | `curl` from a wrong Origin → 403; valid call returns schema-valid JSON for synthetic SOP |
| **5** AI wiring | `ai.js` (validate, clamp, retry, sourceQuote check, userFilled protection), privacy notice, AI on/off, Refine with note (diff + apply) | Extract on synthetic SOP flags an injected fake step; paste batch keeps user cells untouched |
| **6** Excel export | `xlsx-template.js` + `tests/xlsx-template.test.mjs` (builds a WVN-like template in code: header block, 2-row header, stale merges, RPN formulas, a drawing), preview dialog, generic fallback | Test asserts: styles ids unchanged, drawing rel kept, stale merges removed, formulas kept, new rows have formula, values in right columns, `calcChain` removed. Manual: Hoang opens output from the real WVN template in Excel with no repair prompt |
| **7** Google Sheet | `Code.gs`, `appsscript.json`, `sheet-sync.js`, settings UI | First sync: init=cur; change D 7→3 + note → `_init` unchanged, `RPN_cur` drops, Revisions row with note |
| **8** Control Plan export (optional) | Writer mapping into WVN CP template | Confirmed rows land under correct columns, ※/●/○ from S |
| **9** Docs & listing | `README.md` (admin setup: Vercel env, Apps Script deploy, passcode, privacy note), tool card in `NPI_tool/tool.html` (EN/VI strings, `data-type="quality"`) | A non-developer can follow README end-to-end; card search finds "pfmea", "rủi ro" |

---

## 11. Testing

- **Unit tests:** run with `node --test tests/` (no dependencies; for the xlsx test, install JSZip as a dev dependency in a local `package.json` that only lives under `tests/`, or vendor JSZip as an ES module).
- **E2E (optional):** Playwright against `python -m http.server 8000` from the repo root.
  - Run 1: drop a synthetic WI `.xlsx` (generated in the test) → detected groups and steps → add one step, delete one, move one across groups → add 3 failure modes → move sliders → confirm → export the generic xlsx → reload → state intact.
  - Run 2: the same, with AI mocked by intercepting `/api/pfmea` and using the fixture JSON.
- **Real-template check:** done by Hoang locally, using the real WVN template. It is never committed.

---

## 12. Security & privacy checklist (verify before Phase 9)

- [ ] No API key and no company file in the Pages repo (`git grep -i -E "sk-|deepseek_api|wahl.*xlsx"` returns nothing relevant).
- [ ] Proxy rejects other origins; passcode supported; body-size and rate limits active.
- [ ] Privacy notice shown before the first AI call; Manual mode works fully offline.
- [ ] Apps Script token checked; `_init` columns never written after creation.
- [ ] Email only from the explicit menu item, with a confirm dialog.
- [ ] localStorage holds only this project; a "Clear all data" button exists in settings.

---

## 13. Open questions for Hoang (ask before the phase that needs them)

1. Has Wahl IT/QA approved sending SOP text to DeepSeek? (Needed before Phase 5.) If not, use Manual mode only, or another provider.
2. Should the proxy be gated by a team passcode? (Phase 4.)
3. Which WVN sheet layout is the default export target: `6275` (with header block), `9649` or `7065` (with the Step column)? (Phase 6.)
4. Should the Control Plan export be included now, or later? (Phase 8.)
5. Can you share one **already sanitised** WI and one Ningbo SOP locally (never committed) to check the detectors against? Otherwise rely on synthetic fixtures only. (Phase 2a.)
6. For Ningbo SOPs, should the default step source be the coarse "Phương pháp làm việc" steps or the finer "Bảng sắp xếp" motion rows? (Phase 2a.)
7. Should the "Responsibility & Target Completion Date" column hold "owner – date" in one cell (current plan), or should the template get a split column?

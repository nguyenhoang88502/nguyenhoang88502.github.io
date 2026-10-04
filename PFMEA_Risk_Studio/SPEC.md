PFMEA Risk Studio — What It Is and What It Does
In one sentence
A web tool that reads your Work Instruction or SOP, helps you list what could go wrong at each step, uses AI to suggest the standard PFMEA risk scores, lets you adjust them by hand, and exports everything into your company's existing PFMEA Excel file — with an optional Google Sheet that tracks how much risk you've removed after applying controls.
---
1. Who this is for
Quality engineers, process engineers, and manufacturing team leads who have to produce or update a Process FMEA but find the current way of doing it slow, inconsistent, or dependent on one person's memory.
You don't need to know what "Severity 7" means before you start. The tool teaches you as you go.
---
2. The problem it solves
Today, PFMEA work usually looks like this:
Someone reads the SOP, manually writes down each process step.
They think up every way each step could fail.
They guess at three numbers (Severity, Occurrence, Detection) based on experience.
They type it all into a template that only one person understands.
Six months later, a control was added on the line but nobody updated the FMEA.
An auditor asks "why did this score change?" and no one can answer.

This tool fixes three things:
Reading the SOP is automated — you paste it, you get steps.
The scoring is assisted — AI proposes the numbers with reasons, you approve or adjust.
The history is kept — every score change is logged with a timestamp and reason, so you can prove improvement.

---
3. How you use it — the four stages
Stage 1 — Paste your SOP
You copy the text of a Work Instruction, SOP, or process description and paste it into a big box. It can be formatted as a numbered list, a table, or just a paragraph — the tool doesn't care.
You click one button. The tool reads it and pulls out the process steps.
What you get back: a clean, ordered list of steps like:
OP-10 · Load part onto fixture
OP-20 · Torque flange bolts to 45 Nm
OP-30 · Visual inspection for leaks

The tool also notes the checks it found in the SOP — things like "visual inspection" or "torque audit" — because those matter when it later suggests a Detection score.
Stage 2 — Review the steps
The tool shows you the steps it found. You can:
Fix the wording if it got a name slightly wrong.
Reorder them using up/down arrows.
Delete any that aren't real steps.
Add a step it missed.

When the list looks right, you confirm it. This becomes the backbone of your FMEA — every failure mode you add later will attach to one of these steps.
Stage 3 — Add failure modes
This is where you say what could go wrong. Two ways to do it:
One at a time. You pick a step from a dropdown, then type what could go wrong in plain language. For example: "The operator might not fully seat the part before clamping, causing a misaligned weld." You submit it, and the AI drafts the scores.
Many at once. If you already have a spreadsheet with failure modes, causes, and effects, you paste the whole block in — the tool reads it like a table. Each row gets scored. If you already filled in some cells, the tool keeps your text and only adds the missing pieces. If you left a cell blank, the tool fills it in.
What you get back for each failure mode:
A named failure mode, cause, and effect.
Three proposed scores: Severity, Occurrence, Detection.
A plain-language reason for each score, e.g. "Occurrence 7 — the description says it happens on 5% of units."
A confidence percentage so you know how much the AI was guessing.

Important: nothing is saved to the register yet. Drafts sit in a staging area until you accept them. This is deliberate — you're the engineer, the AI is a fast assistant.
Stage 4 — Review, adjust, and finalise
Now the failure modes are in the register, grouped under their process step. You click any row and the inspector opens on the right.
What the inspector shows:
The current RPN (Risk Priority Number), which is Severity × Occurrence × Detection.
A colour-coded risk label — green, amber, orange, or red.
Where this row ranks compared to all the others.
Three sliders, one for each score.

Why the sliders matter: under each slider, in plain words, the tool shows what the current number means. For example, if you drag Occurrence to 7, it says underneath: "Occurrence 7 — Frequent — about 1 in 20."
If you're not sure what any number means, a small "?" button next to it opens a full 1–10 explanation for that dimension, with a description for every level.
What updates as you drag: the RPN, the risk colour, the ranking, the KPI strip at the top, and the Pareto chart on the left. All in the same instant. No save button.
If you disagree with an AI score: there's a "Refine with note" button. You type a sentence in plain English — "the shaft is now being reworked every shift, so bump Occurrence" — and the AI re-scores that one row. Your note and the change are logged.
When you're happy with a row: you click Confirm. It loses its violet "Draft" colour and becomes a proper, reviewed entry.
If you have many drafts: a "Confirm all drafts" button at the top saves you twenty clicks. Individual review is still available.
---
4. What you see while you work
Top strip — four numbers, always visible:
Highest RPN in your register.
Average RPN.
How many rows are above your action threshold (default 100).
How many drafts still need your review.

Left side — the register and a chart:
The register, grouped by process step. Each step is a collapsible section.
A Pareto chart — a bar chart that shows which failure modes contribute the most risk. The tall bars on the left are the ones worth fixing first.

Right side — the inspector for whichever row you clicked.
Everything saves automatically. Close the tab, come back tomorrow, your work is still there — including your SOP text, your step list, your register, and which stage you were on.
---
5. Exporting to your company PFMEA file
You click one button. The first time, you upload your company's existing PFMEA Excel template.
The tool does something important here: it does not rebuild the file from scratch. It opens your template, finds the first empty data row, and writes your failure modes in — cell by cell — leaving all your formatting, merged headers, colour fills, and column widths exactly as they were.
If you don't have a template, it falls back to a clean, generic 13-column layout that opens fine in Excel.
What gets written into each row:
Item number
Process step
Failure mode
Cause
Effect
Severity, Occurrence, Detection
RPN
Action Priority (derived from the scores — High, Medium, or Low)
A suggested recommended action, based on the priority
Owner and target date

Before you download, a preview shows you a summary per step: "OP-20 · Torque station — 3 rows, max RPN 216." So you can see the shape of the register before committing.
---
6. The Google Sheet — the part that tracks improvement
The FMEA you export is a snapshot. It's what the process risk looks like today. But six months later, when you've added a control plan and things are better, you need to prove it.
The Google Sheet is that proof.
What it stores
One row per failure mode, with the scores shown twice:
S / O / D (initial) — what the risk was when you first assessed it.
S / O / D (current) — what the risk is now, after controls.
RPN (initial) and RPN (current) — so you can see the improvement at a glance.
Action Priority, Control Plan, Owner, Target Date, Status, Last Updated.

Every change is logged in a separate Revisions tab: what changed, from what, to what, when, and who did it. If an auditor asks "why did Detection go from 7 to 3 on this row?", the answer is right there with a timestamp.
A Config tab holds your project name, RPN threshold, and default owner — one place to change, everywhere updates.
How it gets updated
Whenever you save your work from the web app, it sends everything to the Google Sheet. The first save writes the initial scores and the current scores as the same number. Every save after that only updates the current scores, and every changed field goes into the revision log.
Applying a control plan
When you've actually added a control on the line — say, a torque trace on a smart tool that used to be sampling-only inspection — you update the Detection score in the app.
The app sends the update. The sheet:
Keeps the initial Detection score untouched (proving what the risk used to be).
Updates the current Detection score.
Recalculates the current RPN.
Logs the change with a timestamp and your note.

What you end up with: a row that visibly shows the risk dropped from 216 to 81, with a dated log of exactly when and why.
The menu inside the sheet
A small PFMEA menu appears at the top of the sheet with shortcuts:
Set up sheets (first-time only).
Recalculate all RPNs.
Show only open items.
Clear filter.
Email the register to the owner.
Show revision history.

---
7. What you need to do once, before using it
Someone with a bit of technical comfort sets up the two pieces (the web tool and the Google Sheet). This is a one-time job — paste a few things, click deploy, share a link.
After that, anyone on your team can open the web tool, paste an SOP, and start scoring.

The person setting it up needs:
A free DeepSeek API key (for the AI scoring — it's cheap).
A Vercel account (free tier is fine) — this is where the AI requests are brokered so the API key never lands in a browser.
A GitHub account (to host the web page — free).
A Google account (for the sheet).

None of this needs a server, a database, or an IT ticket.
---
8. What the tool will not do
It won't replace your judgement. The AI suggests; you decide. Drafts sit in a staging area until you approve them.
It won't invent process steps that aren't in your SOP. If your SOP is vague, you'll get vague steps and you'll need to add them yourself.
It won't write your SOP for you. It reads what you paste.
It won't touch your company template's formatting. It writes values into empty cells only.
It won't email anyone without you clicking a button.
It won't work for DFMEA (Design FMEA). This is a Process FMEA tool — the failure modes are about how a step is performed, not how a part is designed.
It won't replace your QMS. The exported file still needs to go through whatever review and approval process your company requires.

---
9. Why this is faster than doing it by hand
Reading the SOP: minutes instead of an hour.
Listing failure modes: you type what you already know, the AI fills the gaps.
Scoring: the AI anchors to the standard AIAG-VDA 1–10 tables, so you're not guessing what "Occurrence 5" means.
Adjusting: sliders with plain-language labels — no need to memorise the tables.
Exporting: one click, and it lands in your existing file.
Proving improvement: the sheet logs every score change with a timestamp, automatically. No more "I think we updated it last quarter."
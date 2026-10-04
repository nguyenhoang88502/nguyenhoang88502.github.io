// Modal dialogs and toasts. Feature dialogs (scale table, privacy notice,
// export preview) build on `openDialog`.

import { t, getLang } from "../i18n.js";
import { scaleTable, dimName } from "../scales.js";
import { esc, html } from "../util.js";

// ---- toasts -------------------------------------------------------------------

/**
 * @param {string} message
 * @param {{action?: string, onAction?: () => void, ms?: number, error?: boolean}} [opts]
 */
export function toast(message, opts = {}) {
  const host = document.getElementById("toastHost");
  const el = html(`<div class="toast${opts.error ? " error" : ""}" role="status"><span>${esc(message)}</span></div>`);
  if (opts.action) {
    const btn = html(`<button type="button" class="btn btn-link">${esc(opts.action)}</button>`);
    btn.addEventListener("click", () => { remove(); opts.onAction?.(); });
    el.appendChild(btn);
  }
  host.appendChild(el);
  const timer = setTimeout(remove, opts.ms ?? (opts.action ? 10000 : 3500));
  function remove() { clearTimeout(timer); el.remove(); }
  return remove;
}

// ---- dialogs ------------------------------------------------------------------

/**
 * @param {{title: string, body: string|Node, wide?: boolean,
 *          buttons?: {label: string, kind?: string, onClick?: (close: Function, el: HTMLElement) => any}[],
 *          onClose?: () => void}} opts
 *   A button's onClick returning `false` keeps the dialog open.
 */
export function openDialog({ title, body, buttons = [], wide = false, onClose }) {
  const host = document.getElementById("dialogHost");
  const backdrop = html(`
    <div class="dialog-backdrop">
      <div class="dialog${wide ? " wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <header><h3>${esc(title)}</h3><button type="button" class="btn btn-ghost btn-icon" data-close aria-label="${esc(t("close"))}">✕</button></header>
        <div class="body"></div>
        <footer></footer>
      </div>
    </div>`);
  const dialog = backdrop.querySelector(".dialog");
  const bodyEl = backdrop.querySelector(".body");
  if (typeof body === "string") bodyEl.innerHTML = body;
  else if (body) bodyEl.appendChild(body);

  const footer = backdrop.querySelector("footer");
  if (!buttons.length) footer.remove();
  for (const b of buttons) {
    const btn = html(`<button type="button" class="btn ${b.kind || "btn-ghost"}">${esc(b.label)}</button>`);
    btn.addEventListener("click", async () => {
      const keep = b.onClick ? await b.onClick(close, dialog) : undefined;
      if (keep !== false) close();
    });
    footer.appendChild(btn);
  }

  const previousFocus = document.activeElement;
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener("keydown", onKey, true);
    backdrop.remove();
    onClose?.();
    if (previousFocus && previousFocus.focus) previousFocus.focus();
  }
  function onKey(e) {
    if (e.key === "Escape") { e.stopPropagation(); close(); }
    if (e.key === "Tab") trapFocus(e, dialog);
  }

  backdrop.querySelector("[data-close]").addEventListener("click", close);
  backdrop.addEventListener("mousedown", (e) => { if (e.target === backdrop) close(); });
  document.addEventListener("keydown", onKey, true);
  host.appendChild(backdrop);

  const first = dialog.querySelector(".body input, .body select, .body textarea, footer .btn-primary, footer .btn");
  (first || dialog.querySelector("[data-close]")).focus();
  return { close, el: dialog };
}

function trapFocus(e, root) {
  const nodes = [...root.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")]
    .filter((n) => !n.disabled && n.offsetParent !== null);
  if (!nodes.length) return;
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

export function confirmDialog(title, message, { okLabel, danger = false } = {}) {
  return new Promise((resolve) => {
    let result = false;
    openDialog({
      title,
      body: `<p>${esc(message)}</p>`,
      buttons: [
        { label: t("cancel") },
        { label: okLabel || t("confirm"), kind: danger ? "btn-danger" : "btn-primary", onClick: () => { result = true; } },
      ],
      onClose: () => resolve(result),
    });
  });
}

/** Ask for one line of text. Resolves to the string, or null when cancelled. */
export function promptDialog(title, { label = "", value = "", multiline = false, okLabel } = {}) {
  return new Promise((resolve) => {
    let result = null;
    const input = multiline
      ? `<textarea rows="4" data-input>${esc(value)}</textarea>`
      : `<input type="text" data-input value="${esc(value)}" />`;
    const { el } = openDialog({
      title,
      body: `<label class="field"><span>${esc(label)}</span>${input}</label>`,
      buttons: [
        { label: t("cancel") },
        { label: okLabel || t("confirm"), kind: "btn-primary", onClick: (_c, d) => { result = d.querySelector("[data-input]").value; } },
      ],
      onClose: () => resolve(result),
    });
    const field = el.querySelector("[data-input]");
    if (!multiline) {
      field.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); el.querySelector("footer .btn-primary").click(); }
      });
    }
  });
}

// ---- feature dialogs -------------------------------------------------------------

/** Full 1–10 table for one dimension, current level highlighted ("?" button). */
export function showScaleDialog(dim, current) {
  const lang = getLang();
  const rows = scaleTable(dim, lang).map((lv) => `
    <tr class="${lv.n === current ? "current" : ""}">
      <td>${lv.n}</td>
      <td><strong>${esc(lv.short)}</strong> — ${esc(lv.long)}${lang === "vi" ? `<div class="small muted">${esc(lv.original)}</div>` : ""}</td>
      <td class="small muted">${esc(lv.hint)}</td>
    </tr>`).join("");
  openDialog({
    title: `${dimName(dim, lang)} (1–10) · WVN`,
    wide: true,
    body: `<table class="plain scale-table"><thead><tr><th>#</th><th>${esc(t("scaleLevel"))}</th><th>${esc(t("scaleOnLine"))}</th></tr></thead><tbody>${rows}</tbody></table>
      ${dim === "D" ? `<p class="small muted" style="margin:10px 0 0">${esc(t("scaleDNote"))}</p>` : ""}`,
  });
}

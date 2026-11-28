// Tiện ích giao diện dùng chung: template an toàn, định dạng, badge trạng thái, skeleton,
// empty/error state, toast, modal, khối tải độc lập, danh sách vô hạn (IntersectionObserver).

/* ---------- template an toàn ---------- */
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(String(s ?? ''));
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rend = (v) => (v == null || v === false ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(rend).join('') : esc(v));
export function html(strings, ...vals) {
  let out = '';
  strings.forEach((s, i) => { out += s; if (i < vals.length) out += rend(vals[i]); });
  return new Raw(out);
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export function setHTML(el, h) { el.innerHTML = h instanceof Raw ? h.s : String(h); return el; }

/* ---------- định dạng ---------- */
export const fmt = {
  money: (n) => (n == null || n === '' || isNaN(n) ? '—' : Math.round(Number(n)).toLocaleString('vi-VN') + ' đ'),
  num: (n, d = 0) => (n == null || n === '' || isNaN(n) ? '—' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: d })),
  short: (n) => {
    n = Number(n) || 0;
    if (Math.abs(n) >= 1e9) return (n / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tỷ';
    if (Math.abs(n) >= 1e6) return (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tr';
    return n.toLocaleString('vi-VN');
  },
  date: (s) => { if (!s) return '—'; const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : s; },
  dateTime: (s) => { if (!s) return '—'; const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); return m ? `${m[4]}:${m[5]} ${m[3]}/${m[2]}/${m[1]}` : fmt.date(s); },
  ky: (s) => (s ? `${String(s).slice(5, 7)}/${String(s).slice(0, 4)}` : '—'),
  pct: (n) => (n == null || isNaN(n) ? '—' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%')
};
export const todayIso = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
export const addMonthsKy = (ky, n) => { let y = +ky.slice(0, 4), m = +ky.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return `${y}-${String(m + 1).padStart(2, '0')}`; };
export const addDaysIso = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

/* ---------- trạng thái: nhãn + màu thống nhất toàn app ---------- */
const S = {
  PHONG: { TRONG: ['Trống', 'green'], DA_THUE: ['Đã thuê', 'blue'], SAP_TRONG: ['Sắp trống', 'yellow'], DANG_SUA: ['Đang sửa', 'red'] },
  HD: { DU_THAO: ['Dự thảo', 'secondary'], CHO_BAN_GIAO: ['Chờ bàn giao', 'cyan'], HIEU_LUC: ['Hiệu lực', 'green'], CHO_THANH_LY: ['Chờ thanh lý', 'orange'], DA_THANH_LY: ['Đã thanh lý', 'dark'], HUY: ['Hủy', 'red'] },
  HDN: { DU_THAO: ['Dự thảo', 'secondary'], DA_PHAT_HANH: ['Đã phát hành', 'blue'], TT_MOT_PHAN: ['TT một phần', 'yellow'], DA_THANH_TOAN: ['Đã thanh toán', 'green'], HUY: ['Hủy', 'red'] },
  LOAI_HDN: { THANG: ['Tháng', 'azure'], DIEU_CHINH: ['Điều chỉnh', 'purple'], THANH_LY: ['Thanh lý', 'orange'] },
  CS: { NHAP: ['Nháp', 'secondary'], DA_XAC_NHAN: ['Đã khóa sổ', 'green'] },
  YC: { MOI: ['Mới', 'azure'], DA_NHAN: ['Đã nhận', 'indigo'], DANG_XU_LY: ['Đang xử lý', 'yellow'], HOAN_THANH: ['Hoàn thành', 'teal'], DONG: ['Đóng', 'green'] },
  MUC: { THAP: ['Thấp', 'secondary'], TRUNG_BINH: ['Trung bình', 'blue'], CAO: ['Cao', 'orange'], KHAN_CAP: ['Khẩn cấp', 'red'] },
  SUCO: { DIEN: ['Điện', 'yellow'], NUOC: ['Nước', 'cyan'], THIET_BI: ['Thiết bị', 'purple'], KHAC: ['Khác', 'secondary'] },
  LOAI_PHONG: { PHONG_DON: ['Phòng đơn', 'secondary'], STUDIO: ['Studio', 'azure'], '1PN': ['1 phòng ngủ', 'indigo'], '2PN': ['2 phòng ngủ', 'purple'] },
  PT: { THU_HOA_DON: ['Thu hóa đơn', 'green'], THU_COC: ['Thu cọc', 'blue'], HOAN_COC: ['Hoàn cọc', 'orange'], CAN_TRU_COC: ['Cấn trừ cọc', 'purple'] },
  PTTT: { TIEN_MAT: ['Tiền mặt', 'secondary'], CHUYEN_KHOAN: ['Chuyển khoản', 'azure'] },
  TUOI: { DA_TT: ['Đã thanh toán', 'green'], CHUA_DEN_HAN: ['Chưa đến hạn', 'blue'], QUA_HAN_1_15: ['Quá hạn 1–15 ngày', 'yellow'], QUA_HAN_TREN_15: ['Quá hạn >15 ngày', 'red'] },
  ROLE: { BGD: ['Ban giám đốc', 'navy'], QLTN: ['Quản lý tòa nhà', 'blue'], KD: ['Kinh doanh – CSKH', 'teal'], KT: ['Kế toán', 'purple'], KTV: ['Kỹ thuật viên', 'orange'], KHACH: ['Khách thuê', 'green'] },
  TB: { TOT: ['Tốt', 'green'], CAN_SUA: ['Cần sửa', 'yellow'], HONG: ['Hỏng', 'red'] },
  NV: { DANG_LAM: ['Đang làm', 'green'], NGHI_VIEC: ['Nghỉ việc', 'secondary'] },
  LOAITB: { DIEU_HOA: ['Điều hòa', ''], NUOC_NONG: ['Nước nóng', ''], BEP: ['Bếp', ''], TU_LANH: ['Tủ lạnh', ''], MAY_GIAT: ['Máy giặt', ''], KHAC: ['Khác', ''] }
};
export const label = (g, v) => (S[g] && S[g][v] ? S[g][v][0] : v || '—');
export const color = (g, v) => (S[g] && S[g][v] ? S[g][v][1] : 'secondary');
export const statusMap = (g) => S[g];
export function badge(g, v, extra = '') {
  if (!v) return html`<span class="text-secondary">—</span>`;
  const c = color(g, v);
  const cls = c === 'navy' ? 'bg-navy' : `bg-${c}-lt`;
  return html`<span class="badge ${cls} ${extra}">${label(g, v)}</span>`;
}

/* ---------- ảnh lazy: khung cố định, nền mờ, fallback ---------- */
export function img(src, { w = 400, h = 225, alt = '', cls = '', ratio = true, eager = false } = {}) {
  return html`<div class="img-frame ${cls}" style="${ratio ? `aspect-ratio:${w}/${h}` : `width:${w}px;height:${h}px`}">
    <img src="${src}" width="${w}" height="${h}" alt="${alt}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"
      onload="this.classList.add('loaded');this.parentNode.classList.add('loaded')"
      onerror="this.parentNode.classList.add('error');this.remove()"></div>`;
}

/* ---------- skeleton (Tabler placeholder) ---------- */
const ph = (col = 8, cls = '') => html`<span class="placeholder col-${col} ${cls}"></span>`;
export function skelTable(cols, rows = 20, withHead = true) {
  const widths = [9, 7, 10, 6, 8, 5, 7, 9];
  return html`<div class="table-responsive placeholder-glow"><table class="table table-vcenter card-table">
    ${withHead ? html`<thead><tr>${Array.from({ length: cols }, () => html`<th>${ph(6, 'placeholder-xs')}</th>`)}</tr></thead>` : ''}
    <tbody>${Array.from({ length: rows }, (_, r) => html`<tr class="skel-row">${Array.from({ length: cols }, (_, c) => html`<td>${ph(widths[(r + c) % widths.length])}</td>`)}</tr>`)}</tbody></table></div>`;
}
/** Chỉ các dòng <tr> skeleton (cho tbody của danh sách vô hạn). */
export function skelRows(cols, rows = 20) {
  const widths = [9, 7, 10, 6, 8, 5, 7, 9];
  return html`${Array.from({ length: rows }, (_, r) => html`<tr class="skel-row placeholder-glow">${Array.from({ length: cols }, (_, c) => html`<td>${ph(widths[(r + c) % widths.length])}</td>`)}</tr>`)}`;
}
export function skelKpi(n = 4) {
  return html`${Array.from({ length: n }, () => html`<div class="col-sm-6 col-xl-3"><div class="card kpi-card"><div class="card-body placeholder-glow">
    <div class="d-flex align-items-center mb-2"><span class="placeholder kpi-icon me-3" style="width:44px;height:44px"></span>${ph(6)}</div>
    <div class="kpi-value">${ph(8, 'placeholder-lg')}</div><div class="mt-2">${ph(10, 'placeholder-sm')}</div></div></div></div>`)}`;
}
export function skelCard(lines = 4, height = 0) {
  return html`<div class="card"><div class="card-body placeholder-glow">
    <div class="mb-3">${ph(5, 'placeholder-lg')}</div>
    ${height ? html`<div class="placeholder w-100 rounded" style="height:${height}px"></div>` : Array.from({ length: lines }, (_, i) => html`<div class="mb-2">${ph([10, 8, 11, 7, 9][i % 5])}</div>`)}
  </div></div>`;
}
export function skelList(n = 5) {
  return html`<div class="list-group list-group-flush placeholder-glow">${Array.from({ length: n }, (_, i) => html`<div class="list-group-item"><div class="d-flex"><span class="placeholder avatar avatar-sm me-3"></span><div class="flex-fill">${ph([7, 9, 6][i % 3])}<div>${ph(4, 'placeholder-xs')}</div></div></div></div>`)}</div>`;
}
export function skelGrid(n = 4, h = 260) {
  return html`${Array.from({ length: n }, () => html`<div class="col-sm-6 col-xl-3"><div class="card placeholder-glow"><div class="placeholder w-100 ratio-card" style="height:auto"></div>
    <div class="card-body">${ph(8, 'placeholder-lg')}<div class="mt-2">${ph(10, 'placeholder-sm')}</div><div class="mt-2">${ph(6, 'placeholder-sm')}</div></div></div></div>`)}`;
}

/* ---------- empty / error ---------- */
export function emptyState({ img: im = 'no-data', title = 'Chưa có dữ liệu', text = '', action = '' } = {}) {
  return html`<div class="empty">
    <div class="empty-img"><img src="assets/img/illustrations/${im}.svg" height="128" width="200" alt="" loading="lazy" decoding="async"></div>
    <p class="empty-title">${title}</p>${text ? html`<p class="empty-subtitle text-secondary">${text}</p>` : ''}
    ${action ? html`<div class="empty-action">${raw(action)}</div>` : ''}</div>`;
}
export function errorState(el, message, retry) {
  setHTML(el, html`<div class="empty">
    <div class="empty-img"><img src="assets/img/illustrations/server-down.svg" height="128" width="200" alt="" decoding="async"></div>
    <p class="empty-title">Không tải được dữ liệu</p><p class="empty-subtitle text-secondary">${message || 'Đã có lỗi xảy ra.'}</p>
    <div class="empty-action"><button class="btn btn-primary" data-retry><i class="ti ti-refresh me-1"></i>Thử lại</button></div></div>`);
  el.querySelector('[data-retry]').onclick = retry;
}

/**
 * Tải 1 khối độc lập: skeleton -> dữ liệu -> render | empty | lỗi (nút Thử lại).
 */
export async function block(el, { skeleton, load, render, isEmpty, empty }) {
  if (!el) return;
  setHTML(el, skeleton || skelCard());
  el.setAttribute('aria-busy', 'true');
  try {
    const data = await load();
    if (!el.isConnected) return;
    if (isEmpty && isEmpty(data)) setHTML(el, emptyState(empty || {}));
    else { const out = render(data); if (out !== undefined) setHTML(el, out); }
  } catch (e) {
    if (e?.code === 'ABORTED' || !el.isConnected) return;
    errorState(el, e?.message, () => block(el, { skeleton, load, render, isEmpty, empty }));
  } finally { el.removeAttribute('aria-busy'); }
}

/* ---------- toast & modal (component Tabler) ---------- */
export function toast(type, message, title) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const icon = { success: 'circle-check', danger: 'alert-circle', warning: 'alert-triangle', info: 'info-circle' }[type] || 'info-circle';
  const t = document.createElement('div');
  t.className = 'toast show';
  t.setAttribute('role', 'alert');
  setHTML(t, html`<div class="toast-header"><i class="ti ti-${icon} text-${type} me-2"></i><strong class="me-auto">${title || { success: 'Thành công', danger: 'Lỗi', warning: 'Lưu ý', info: 'Thông báo' }[type]}</strong>
    <button type="button" class="ms-2 btn-close" aria-label="Đóng"></button></div><div class="toast-body">${message}</div>`);
  t.querySelector('.btn-close').onclick = () => t.remove();
  box.appendChild(t);
  setTimeout(() => t.remove(), type === 'danger' ? 7000 : 4000);
}

export function modal({ title, body, footer = '', size = '', onShown } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'modal modal-blur fade';
  wrap.tabIndex = -1;
  setHTML(wrap, html`<div class="modal-dialog modal-dialog-centered ${size ? 'modal-' + size : ''}"><div class="modal-content">
    <div class="modal-header"><h5 class="modal-title">${title}</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Đóng"></button></div>
    <div class="modal-body">${body}</div>${footer ? html`<div class="modal-footer">${footer}</div>` : ''}</div></div>`);
  document.body.appendChild(wrap);
  const M = window.tabler?.Modal || window.bootstrap?.Modal;
  const inst = new M(wrap);
  wrap.addEventListener('hidden.bs.modal', () => { inst.dispose(); wrap.remove(); });
  if (onShown) wrap.addEventListener('shown.bs.modal', () => onShown(wrap), { once: true });
  inst.show();
  return { el: wrap, close: () => inst.hide() };
}

export function confirmDialog(title, text, { okText = 'Xác nhận', danger = false } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const m = modal({
      title, size: 'sm', body: html`<div class="text-secondary">${text}</div>`,
      footer: html`<button class="btn btn-link link-secondary" data-bs-dismiss="modal">Hủy</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${okText}</button>`
    });
    m.el.querySelector('[data-ok]').onclick = () => { done = true; resolve(true); m.close(); };
    m.el.addEventListener('hidden.bs.modal', () => { if (!done) resolve(false); });
  });
}

/* ---------- form helpers ---------- */
export function formData(form) {
  const o = {};
  new FormData(form).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; });
  form.querySelectorAll('input[type=checkbox][name]').forEach((c) => { o[c.name] = c.checked; });
  return o;
}
export function setBusy(btn, busy, text) {
  if (!btn) return;
  if (busy) { btn.dataset.txt = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>${text || 'Đang xử lý…'}`; }
  else { btn.disabled = false; if (btn.dataset.txt) btn.innerHTML = btn.dataset.txt; }
}
export function showFormError(el, e) {
  if (!el) return;
  if (!e) { el.innerHTML = ''; return; }
  const code = e.code && /^BR\d\d/.test(e.code) ? e.code : '';
  setHTML(el, html`<div class="alert alert-danger mb-3" role="alert"><div class="d-flex"><i class="ti ti-alert-circle me-2 mt-1"></i><div>
    ${code ? html`<span class="badge bg-red text-white me-1">${code}</span>` : ''}${e.message}</div></div></div>`);
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

export function debounce(fn, ms = 300) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

export function pageHeader(title, pre = '', actions = '') {
  return html`<div class="page-header d-print-none"><div class="row g-2 align-items-center">
    <div class="col">${pre ? html`<div class="page-pretitle">${pre}</div>` : ''}<h2 class="page-title">${title}</h2></div>
    ${actions ? html`<div class="col-auto ms-auto d-print-none"><div class="btn-list">${actions}</div></div>` : ''}</div></div>`;
}

/**
 * Danh sách phân trang server-side + infinite scroll (IntersectionObserver) + nút "Tải thêm" dự phòng.
 * fetchPage(page, signal) -> {data, meta}; renderRows(rows) -> html các <tr>/card
 */
export class InfiniteList {
  constructor({ body, footer, fetchPage, renderRows, skeletonRows, emptyHtml, onLoaded, pageSize = 20 }) {
    Object.assign(this, { body, footer, fetchPage, renderRows, skeletonRows, emptyHtml, onLoaded, pageSize });
    this.io = new IntersectionObserver((en) => { if (en[0].isIntersecting) this.more(); }, { rootMargin: '400px' });
  }
  reset() {
    this.ctl?.abort();
    this.page = 0; this.total = null; this.loaded = 0; this.busy = false; this.done = false;
    setHTML(this.body, this.skeletonRows(this.pageSize));
    setHTML(this.footer, '');
    return this.more(true);
  }
  async more(first = false) {
    if (this.busy || this.done) return;
    this.busy = true;
    this.ctl = new AbortController();
    const ctl = this.ctl;
    if (!first) {
      setHTML(this.footer, html`<div class="text-center py-2 text-secondary small"><span class="spinner-border spinner-border-sm me-2"></span>Đang tải thêm…</div>`);
    }
    try {
      const res = await this.fetchPage(this.page + 1, ctl.signal);
      if (ctl.signal.aborted) return;
      this.page += 1;
      this.total = res.meta?.total ?? res.data.length;
      const rowsHtml = this.renderRows(res.data);
      if (first) setHTML(this.body, res.data.length ? rowsHtml : (this.emptyHtml || ''));
      else this.body.insertAdjacentHTML('beforeend', String(rowsHtml));
      this.loaded += res.data.length;
      this.done = this.loaded >= this.total || !res.data.length;
      this.renderFooter();
      this.onLoaded?.(res, first);
    } catch (e) {
      if (e?.code === 'ABORTED') return;
      if (first) {
        setHTML(this.body, '');
        errorState(this.footer, e.message, () => this.reset());
      } else {
        setHTML(this.footer, html`<div class="text-center py-2"><button class="btn btn-sm" data-more>Thử lại</button></div>`);
        this.footer.querySelector('[data-more]').onclick = () => this.more();
      }
    } finally {
      if (ctl === this.ctl) this.busy = false;
    }
  }
  renderFooter() {
    if (!this.loaded) { setHTML(this.footer, ''); this.io.disconnect(); return; }
    setHTML(this.footer, html`<div class="d-flex align-items-center justify-content-between px-3 py-2 border-top">
      <span class="text-secondary small">Hiển thị <b>${this.loaded}</b> / ${this.total}</span>
      ${this.done ? html`<span class="text-secondary small">Đã tải hết</span>` : html`<button class="btn btn-sm btn-outline-primary" data-more><i class="ti ti-chevrons-down me-1"></i>Tải thêm</button>`}
      </div><div data-sentinel style="height:1px"></div>`);
    const b = this.footer.querySelector('[data-more]');
    if (b) b.onclick = () => this.more();
    this.io.disconnect();
    if (!this.done) this.io.observe(this.footer.querySelector('[data-sentinel]'));
  }
  destroy() { this.io.disconnect(); this.ctl?.abort(); }
}

/* ---------- QR giả lập (mẫu hình xác định theo chuỗi, KHÔNG phải QR thật) ---------- */
export function fakeQr(text, size = 132) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  const n = 25, cell = size / n;
  let rects = '';
  const finder = (x, y) => `<rect x="${x * cell}" y="${y * cell}" width="${7 * cell}" height="${7 * cell}" fill="#013c75"/><rect x="${(x + 1) * cell}" y="${(y + 1) * cell}" width="${5 * cell}" height="${5 * cell}" fill="#fff"/><rect x="${(x + 2) * cell}" y="${(y + 2) * cell}" width="${3 * cell}" height="${3 * cell}" fill="#013c75"/>`;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if ((x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)) continue;
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
    if ((h >>> 0) % 100 < 47) rects += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}"/>`;
  }
  return raw(`<svg class="qr-box" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mã QR chuyển khoản (giả lập)"><rect width="${size}" height="${size}" fill="#fff"/><g fill="#111">${rects}</g>${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</svg>`);
}

/* ---------- đồng hồ SLA "còn x giờ" theo HanXuLy ---------- */
const fmtH = (h) => (h >= 48 ? Math.round(h / 24) + ' ngày' : Math.round(h) + ' giờ');
export function slaChip(h) {
  if (h == null) return '';
  if (h < 0) return html`<span class="badge bg-red text-white sla-chip"><i class="ti ti-alarm me-1"></i>Quá hạn ${fmtH(-h)}</span>`;
  return html`<span class="badge ${h < 4 ? 'bg-orange-lt' : 'bg-green-lt'} sla-chip"><i class="ti ti-clock me-1"></i>Còn ${fmtH(h)}</span>`;
}

// Bảng danh sách dùng chung: tìm kiếm debounce 300 ms (hủy request cũ), bộ lọc, phân trang server-side
// + infinite scroll, skeleton đúng số dòng = pageSize, empty state.
import { apiList } from './api.js';
import { html, setHTML, InfiniteList, skelRows, debounce, emptyState } from './ui.js';
import { APP } from './config.js';
import { setQuery } from './data.js';

/**
 * opts: { el, entity, head: [..], row: (r)=>html, filters: html, getFilter: (root)=>obj, search: 'placeholder',
 *         sort, empty: {...}, query: {...} (giá trị khởi tạo), extraParams: ()=>obj, onLoaded }
 */
export function listView(opts) {
  const { el, entity, head, row, filters = '', search = 'Tìm kiếm…', empty = {}, query = {} } = opts;
  setHTML(el, html`<div class="card">
    <div class="card-body border-bottom py-3"><div class="d-flex flex-wrap gap-2 align-items-center">
      <div class="input-icon flex-grow-1" style="max-width:340px"><span class="input-icon-addon"><i class="ti ti-search"></i></span>
        <input type="search" class="form-control" placeholder="${search}" data-q value="${query.q || ''}" aria-label="Tìm kiếm"></div>
      ${filters}
      <span class="ms-auto text-secondary small" data-count></span>
    </div></div>
    <div class="table-responsive"><table class="table table-vcenter card-table table-hover">
      <thead><tr>${head.map((h) => html`<th class="${h.cls || ''}">${h.t ?? h}</th>`)}</tr></thead>
      <tbody data-body></tbody></table></div>
    <div data-foot></div></div>`);
  const qEl = el.querySelector('[data-q]');
  const params = () => {
    const f = opts.getFilter ? opts.getFilter(el) : {};
    return { q: qEl.value.trim(), filter: f, sort: opts.sort, ...(opts.extraParams ? opts.extraParams() : {}) };
  };
  const list = new InfiniteList({
    body: el.querySelector('[data-body]'),
    footer: el.querySelector('[data-foot]'),
    pageSize: APP.pageSize,
    skeletonRows: (n) => skelRows(head.length, n),
    emptyHtml: html`<tr><td colspan="${head.length}">${emptyState({ title: 'Không có kết quả', text: 'Thử đổi từ khóa hoặc bộ lọc.', ...empty })}</td></tr>`,
    fetchPage: (page, signal) => apiList(entity, { ...params(), page, pageSize: APP.pageSize }, { signal }),
    renderRows: (rows) => html`${rows.map(row)}`,
    onLoaded: (res) => {
      const c = el.querySelector('[data-count]');
      if (c) c.textContent = `${res.meta.total} kết quả`;
      opts.onLoaded?.(res);
    }
  });
  const reload = () => {
    const p = params();
    setQuery({ q: p.q, ...Object.fromEntries(Object.entries(p.filter || {}).map(([k, v]) => [k.charAt(0).toLowerCase() + k.slice(1), v])) });
    list.reset();
  };
  qEl.addEventListener('input', debounce(reload, 300));
  el.querySelectorAll('[data-filter]').forEach((s) => s.addEventListener('change', reload));
  list.reset();
  return { reload, destroy: () => list.destroy() };
}

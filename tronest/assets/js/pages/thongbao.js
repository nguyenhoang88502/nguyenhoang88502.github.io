// Trang thông báo (THONG_BAO): lọc chưa đọc, đánh dấu đã đọc.
import { api } from '../api.js';
import { html, setHTML, pageHeader, InfiniteList, skelList, emptyState } from '../ui.js';
import { notifItem, refreshBell } from '../layout.js';

export default async function ({ el }) {
  document.title = 'Thông báo · TroNest';
  setHTML(el, html`<div class="container-xl" style="max-width:860px">${pageHeader('Thông báo', 'Hộp thư', html`<button class="btn" data-all><i class="ti ti-checks me-1"></i>Đánh dấu tất cả đã đọc</button>`)}
    <div class="mb-3 btn-group"><button class="btn btn-primary" data-f="">Tất cả</button><button class="btn" data-f="1">Chưa đọc</button></div>
    <div class="card"><div class="list-group list-group-flush" data-body></div><div data-foot></div></div></div>`);
  let unread = '';
  const list = new InfiniteList({
    body: el.querySelector('[data-body]'), footer: el.querySelector('[data-foot]'), pageSize: 20,
    skeletonRows: () => skelList(8), emptyHtml: emptyState({ img: 'notify', title: 'Không có thông báo' }),
    fetchPage: (page, signal) => api('thongbao.list', { page, pageSize: 20, filter: { ChuaDoc: unread } }, { raw: true, signal }),
    renderRows: (rows) => html`${rows.map(notifItem)}`
  });
  el.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { unread = b.dataset.f; el.querySelectorAll('[data-f]').forEach((x) => { x.className = 'btn ' + (x === b ? 'btn-primary' : ''); }); list.reset(); }; });
  el.querySelector('[data-all]').onclick = async () => { await api('thongbao.doc', {}); refreshBell(); list.reset(); };
  el.querySelector('[data-body]').addEventListener('click', (e) => { const a = e.target.closest('[data-tb]'); if (a) api('thongbao.doc', { ids: [Number(a.dataset.tb)] }, { silent: true }).then(refreshBell).catch(() => { }); });
  list.reset();
  return () => list.destroy();
}

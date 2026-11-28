// Bảo trì – sự cố: kanban theo trạng thái + dạng bảng; KTV mặc định xem phiếu được giao (UC07, UC08).
import { apiList } from '../api.js';
import { html, setHTML, block, fmt, badge, label, pageHeader, statusMap, slaChip, debounce } from '../ui.js';
import { listView } from '../listview.js';
import { danhMuc, toaOptions, setQuery } from '../data.js';

export default async function ({ el, query, user }) {
  document.title = 'Bảo trì – sự cố · TroNest';
  const st = statusMap('YC');
  const isKTV = user.vaiTro === 'KTV';
  let view = query.view || (isKTV ? 'mine' : 'kanban');
  setHTML(el, html`<div class="container-xl">${pageHeader(isKTV ? 'Phiếu sửa chữa của tôi' : 'Bảo trì – sự cố', isKTV ? 'Kỹ thuật viên · Tòa ' + user.maToa : 'Yêu cầu sửa chữa',
    html`<a class="btn btn-primary" href="#/baotri/moi"><i class="ti ti-plus me-1"></i>Tạo yêu cầu</a>`)}
    <div class="d-flex flex-wrap gap-2 mb-3 align-items-center">
      <div class="btn-group" role="group">
        ${isKTV ? html`<button class="btn ${view === 'mine' ? 'btn-primary' : ''}" data-v="mine"><i class="ti ti-user-check me-1"></i>Của tôi</button>` : ''}
        <button class="btn ${view === 'kanban' ? 'btn-primary' : ''}" data-v="kanban"><i class="ti ti-layout-kanban me-1"></i>Kanban</button>
        <button class="btn ${view === 'table' ? 'btn-primary' : ''}" data-v="table"><i class="ti ti-table me-1"></i>Bảng</button></div>
      <select class="form-select w-auto" data-toa aria-label="Tòa"></select>
      <div class="input-icon" style="max-width:260px"><span class="input-icon-addon"><i class="ti ti-search"></i></span><input class="form-control" data-q placeholder="Tìm phòng, mô tả, mã phiếu…" aria-label="Tìm"></div>
    </div><div data-view></div></div>`);
  const $ = (s) => el.querySelector(s);
  const dm = await danhMuc();
  $('[data-toa]').innerHTML = toaOptions(dm.toa, user, query.toa || '');
  let lv = null;

  const card = (y) => html`<div class="kanban-card" onclick="location.hash='#/baotri/${y.MaYC}'">
    <div class="d-flex align-items-center mb-1"><b class="me-auto">${y.MaPhong}</b>${badge('MUC', y.MucUuTien)}</div>
    <div class="text-truncate-2 mb-1">${y.MoTa}</div>
    <div class="d-flex flex-wrap gap-1 align-items-center small text-secondary">
      <span>${y.MaYC}</span>·<span>${label('SUCO', y.LoaiSuCo)}</span>${y.MaYCTrung ? html`<span class="badge bg-orange-lt">trùng ${y.MaYCTrung}</span>` : ''}${y.LaBaoDuong ? html`<span class="badge bg-teal-lt">bảo dưỡng</span>` : ''}</div>
    <div class="d-flex align-items-center mt-2 small"><span class="me-auto text-secondary text-truncate"><i class="ti ti-user me-1"></i>${y.TenKTV || 'Chưa phân công'}</span>
      ${['MOI', 'DA_NHAN', 'DANG_XU_LY'].includes(y.TrangThai) ? slaChip(y.ConLaiGio) : html`<span class="text-secondary">${fmt.date(y.ThoiDiemHoanThanh || y.ThoiDiemTao)}</span>`}</div></div>`;

  function draw() {
    lv?.destroy(); lv = null;
    setQuery({ view, toa: $('[data-toa]').value });
    el.querySelectorAll('[data-v]').forEach((b) => { b.className = 'btn ' + (b.dataset.v === view ? 'btn-primary' : ''); });
    const box = $('[data-view]');
    const filter = { MaToa: $('[data-toa]').value, ...(view === 'mine' ? { CuaToi: user.id } : {}) };
    if (view === 'table') {
      lv = listView({
        el: box, entity: 'baotri', query: { q: $('[data-q]').value }, search: 'Tìm…',
        filters: html`<select class="form-select w-auto" data-filter="st" aria-label="Trạng thái"><option value="">Mọi trạng thái</option>${Object.keys(st).map((k) => html`<option value="${k}">${st[k][0]}</option>`)}</select>`,
        getFilter: (r) => ({ ...filter, TrangThai: r.querySelector('[data-filter=st]').value }),
        head: ['Mã phiếu', 'Phòng', 'Mô tả', 'Loại', 'Ưu tiên', 'KTV', 'Tạo lúc', 'Hạn xử lý', 'Trạng thái'],
        empty: { img: 'maintenance', title: 'Không có phiếu phù hợp' },
        row: (y) => html`<tr class="clickable" onclick="location.hash='#/baotri/${y.MaYC}'"><td><a href="#/baotri/${y.MaYC}">${y.MaYC}</a></td><td>${y.MaPhong}</td><td class="text-truncate" style="max-width:240px">${y.MoTa}</td>
          <td>${badge('SUCO', y.LoaiSuCo)}</td><td>${badge('MUC', y.MucUuTien)}</td><td class="small">${y.TenKTV || '—'}</td><td class="small">${fmt.dateTime(y.ThoiDiemTao)}</td>
          <td>${['MOI', 'DA_NHAN', 'DANG_XU_LY'].includes(y.TrangThai) ? slaChip(y.ConLaiGio) : html`<span class="small text-secondary">${fmt.dateTime(y.HanXuLy)}</span>`}</td><td>${badge('YC', y.TrangThai)}</td></tr>`
      });
      return;
    }
    block(box, {
      skeleton: html`<div class="kanban">${Object.keys(st).map((k) => html`<div class="kanban-col placeholder-glow"><h4>${st[k][0]}</h4>${[1, 2, 3].map(() => html`<div class="kanban-card"><span class="placeholder col-6"></span><div class="mt-2"><span class="placeholder col-10"></span></div><div class="mt-2"><span class="placeholder col-8 placeholder-xs"></span></div></div>`)}</div>`)}</div>`,
      load: () => apiList('baotri', { q: $('[data-q]').value, filter, pageSize: 300 }),
      render: (r) => {
        const by = {};
        Object.keys(st).forEach((k) => { by[k] = []; });
        r.data.forEach((y) => by[y.TrangThai]?.push(y));
        Object.keys(by).forEach((k) => by[k].sort((a, b) => (['MOI', 'DA_NHAN', 'DANG_XU_LY'].includes(k) ? (a.HanXuLy < b.HanXuLy ? -1 : 1) : (a.ThoiDiemTao < b.ThoiDiemTao ? 1 : -1))));
        const cols = view === 'mine' ? ['DA_NHAN', 'DANG_XU_LY', 'HOAN_THANH'] : Object.keys(st);
        return html`<div class="kanban" style="${view === 'mine' ? 'grid-template-columns:repeat(3,minmax(240px,1fr))' : ''}">${cols.map((k) => html`<div class="kanban-col">
          <h4><span>${badge('YC', k)}</span><span class="text-secondary">${by[k].length}</span></h4>
          ${by[k].length ? by[k].slice(0, k === 'DONG' ? 8 : 50).map(card) : html`<div class="text-center text-secondary small py-4">Trống</div>`}
          ${k === 'DONG' && by[k].length > 8 ? html`<div class="text-center small"><a href="#" data-v2="table">+${by[k].length - 8} phiếu đã đóng</a></div>` : ''}</div>`)}</div>`;
      }
    });
  }
  el.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { view = b.dataset.v; draw(); }; });
  el.addEventListener('click', (e) => { const a = e.target.closest('[data-v2]'); if (a) { e.preventDefault(); view = 'table'; draw(); } });
  $('[data-toa]').onchange = draw;
  $('[data-q]').addEventListener('input', debounce(() => { if (view !== 'table') draw(); }, 300));
  draw();
  return () => lv?.destroy();
}

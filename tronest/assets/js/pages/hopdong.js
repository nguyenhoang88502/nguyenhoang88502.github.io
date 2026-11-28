// Danh sách hợp đồng: lọc trạng thái, tòa, sắp hết hạn; phân trang server-side + infinite scroll.
import { html, setHTML, fmt, badge, pageHeader, statusMap } from '../ui.js';
import { listView } from '../listview.js';
import { danhMuc, toaOptions } from '../data.js';

export default async function ({ el, query, user }) {
  document.title = 'Hợp đồng · TroNest';
  const st = statusMap('HD');
  const canAdd = ['BGD', 'KD'].includes(user.vaiTro);
  setHTML(el, html`<div class="container-xl">${pageHeader('Hợp đồng thuê', 'Vòng đời hợp đồng', canAdd ? html`<a class="btn btn-primary" href="#/hopdong/moi"><i class="ti ti-file-plus me-1"></i>Lập hợp đồng</a>` : '')}
    <div class="mb-3 d-flex flex-wrap gap-2" data-tabs>
      ${[['', 'Tất cả'], ...Object.keys(st).map((k) => [k, st[k][0]])].map(([k, t]) => html`<button class="btn btn-sm ${(query.trangThai || '') === k ? 'btn-primary' : 'btn-outline-secondary'}" data-st="${k}">${t}</button>`)}
      <button class="btn btn-sm ${query.sapHetHan ? 'btn-warning' : 'btn-outline-warning'}" data-exp><i class="ti ti-alarm me-1"></i>Sắp hết hạn ≤45 ngày</button>
    </div><div data-list></div></div>`);
  const state = { st: query.trangThai || '', exp: query.sapHetHan ? '45' : '' };
  const lv = listView({
    el: el.querySelector('[data-list]'), entity: 'hopdong', query, search: 'Tìm mã HĐ, phòng, tên khách…',
    filters: html`<select class="form-select w-auto" data-filter="toa" aria-label="Tòa"><option value="">Tất cả tòa</option></select>`,
    getFilter: (root) => ({ TrangThai: state.st, MaToa: root.querySelector('[data-filter=toa]').value || query.toa || '', SapHetHan: state.exp }),
    head: ['Mã HĐ', 'Phòng', 'Khách thuê', 'Ngày ký', 'Thời hạn', { t: 'Giá thuê', cls: 'text-end' }, { t: 'Tiền cọc', cls: 'text-end' }, 'Trạng thái'],
    empty: { img: 'contract', title: 'Không có hợp đồng phù hợp' },
    row: (h) => html`<tr class="clickable" onclick="location.hash='#/hopdong/${h.MaHopDong}'">
      <td><a href="#/hopdong/${h.MaHopDong}">${h.MaHopDong}</a>${h.MaHopDongGoc ? html`<div class="small text-secondary"><i class="ti ti-refresh"></i> từ ${h.MaHopDongGoc}</div>` : ''}</td>
      <td>${h.MaPhong}</td><td>${h.TenKT}</td><td>${fmt.date(h.NgayKy)}</td>
      <td class="small">${fmt.date(h.NgayBatDau)} – ${fmt.date(h.NgayKetThuc)}
        ${h.TrangThai === 'HIEU_LUC' && !h.MaHopDongMoi && h.ConLaiNgay >= 0 && h.ConLaiNgay <= 45 ? html`<span class="badge ${h.ConLaiNgay <= 7 ? 'bg-red' : h.ConLaiNgay <= 30 ? 'bg-orange' : 'bg-yellow'} text-white ms-1">còn ${h.ConLaiNgay} ngày</span>` : ''}
        ${h.MaHopDongMoi ? html`<span class="badge bg-green-lt ms-1">đã gia hạn</span>` : ''}</td>
      <td class="text-end num">${fmt.money(h.GiaThue)}</td><td class="text-end num">${fmt.money(h.TienCoc)}</td><td>${badge('HD', h.TrangThai)}</td></tr>`
  });
  danhMuc().then((dm) => { const s = el.querySelector('[data-filter=toa]'); if (s) s.innerHTML = toaOptions(dm.toa, null, query.toa || (user.vaiTro === 'QLTN' ? user.maToa : '')); }).catch(() => { });
  el.querySelectorAll('[data-st]').forEach((b) => {
    b.onclick = () => {
      state.st = b.dataset.st; state.exp = '';
      el.querySelectorAll('[data-st]').forEach((x) => { x.className = 'btn btn-sm ' + (x === b ? 'btn-primary' : 'btn-outline-secondary'); });
      el.querySelector('[data-exp]').className = 'btn btn-sm btn-outline-warning';
      lv.reload();
    };
  });
  el.querySelector('[data-exp]').onclick = (e) => {
    state.exp = state.exp ? '' : '45'; state.st = '';
    e.currentTarget.className = 'btn btn-sm ' + (state.exp ? 'btn-warning' : 'btn-outline-warning');
    el.querySelectorAll('[data-st]').forEach((x) => { x.className = 'btn btn-sm ' + (!x.dataset.st && !state.exp ? 'btn-primary' : 'btn-outline-secondary'); });
    lv.reload();
  };
  return () => lv.destroy();
}

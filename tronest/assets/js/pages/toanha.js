// Danh sách tòa nhà: card có ảnh, tỷ lệ lấp đầy, đếm trạng thái phòng.
import { apiList } from '../api.js';
import { html, setHTML, block, fmt, img, pageHeader, skelGrid, statusMap } from '../ui.js';
import { toaImg } from '../data.js';

export default async function ({ el }) {
  document.title = 'Tòa nhà & phòng · TroNest';
  setHTML(el, html`<div class="container-xl">${pageHeader('Tòa nhà & phòng', 'Danh mục')}
    <div class="row row-cards" data-list></div></div>`);
  const box = el.querySelector('[data-list]');
  const st = statusMap('PHONG');
  block(box, {
    skeleton: skelGrid(4),
    load: () => apiList('toanha', { pageSize: 50 }),
    isEmpty: (r) => !r.data.length,
    empty: { img: 'house-searching', title: 'Chưa có tòa nhà', text: 'Bạn chưa được phân công tòa nhà nào.' },
    render: (r) => html`${r.data.map((t) => html`<div class="col-sm-6 col-xl-3">
      <a class="card card-link text-reset text-decoration-none h-100" href="#/toanha/${t.MaToa}">
        ${img(toaImg(t.MaToa), { w: 400, h: 225, alt: t.TenToa, cls: 'card-img-top' })}
        <div class="card-body">
          <div class="d-flex align-items-start mb-1"><h3 class="card-title mb-0 me-auto">${t.TenToa}</h3>
            <span class="badge ${t.TrangThai === 'HOAT_DONG' ? 'bg-green-lt' : 'bg-secondary-lt'}">${t.TrangThai === 'HOAT_DONG' ? 'Hoạt động' : 'Tạm ngưng'}</span></div>
          <div class="text-secondary small mb-3"><i class="ti ti-map-pin me-1"></i>${t.DiaChi}, ${t.QuanHuyen}</div>
          <div class="d-flex justify-content-between small mb-1"><span>Lấp đầy</span><b>${fmt.pct(t.TyLeLapDay)}</b></div>
          <div class="progress progress-sm mb-3"><div class="progress-bar" style="width:${t.TyLeLapDay}%"></div></div>
          <div class="d-flex flex-wrap gap-2 small">${Object.keys(st).map((k) => html`<span><span class="status-dot-legend rs-${k}"></span>${st[k][0]} <b>${t.DemTrangThai[k] || 0}</b></span>`)}</div>
        </div>
        <div class="card-footer small text-secondary d-flex justify-content-between">
          <span><i class="ti ti-door me-1"></i>${t.TongPhong} phòng · ${t.SoTang} tầng</span><span>${t.QuanLy ? 'QL: ' + t.QuanLy : ''}</span></div>
      </a></div>`)}`
  });
}

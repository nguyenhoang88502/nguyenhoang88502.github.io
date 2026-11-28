// Sơ đồ phòng dạng lưới theo tầng, màu theo trạng thái.
import { api } from '../api.js';
import { html, setHTML, block, fmt, label, pageHeader, statusMap, img } from '../ui.js';
import { toaImg } from '../data.js';

export default async function ({ el, params, user }) {
  const maToa = params.id;
  document.title = `Sơ đồ phòng tòa ${maToa} · TroNest`;
  const st = statusMap('PHONG');
  setHTML(el, html`<div class="container-xl">
    ${pageHeader(`Sơ đồ phòng – Tòa ${maToa}`, html`<a href="#/toanha" class="text-reset"><i class="ti ti-arrow-left"></i> Tòa nhà</a>`,
      ['BGD', 'KD'].includes(user.vaiTro) ? html`<a href="#/hopdong/moi" class="btn btn-primary"><i class="ti ti-file-plus me-1"></i>Lập hợp đồng</a>` : '')}
    <div class="card mb-3"><div class="card-body d-flex flex-wrap align-items-center gap-3">
      <div class="d-flex flex-wrap gap-3 small">${Object.keys(st).map((k) => html`<span data-filter="${k}" class="clickable"><span class="status-dot-legend rs-${k}"></span>${st[k][0]} <b data-c="${k}">·</b></span>`)}</div>
      <div class="ms-auto d-flex gap-2"><input class="form-control form-control-sm" placeholder="Tìm số phòng / khách…" data-q style="max-width:220px" aria-label="Tìm phòng"></div>
    </div></div>
    <div class="row g-3"><div class="col-lg-9"><div data-map></div></div><div class="col-lg-3"><div data-side></div></div></div></div>`);
  const map = el.querySelector('[data-map]'), side = el.querySelector('[data-side]');
  let data = null, filter = '';
  const draw = () => {
    const q = (el.querySelector('[data-q]').value || '').toLowerCase();
    setHTML(map, html`<div class="card"><div class="card-body">${data.tang.map((t) => html`<div class="floor-row">
      <div class="floor-label">T${t.Tang}</div>
      <div class="floor-rooms">${t.phong.map((p) => {
        const dim = (filter && p.TrangThai !== filter) || (q && !(`${p.SoPhong} ${p.TenKT}`.toLowerCase().includes(q)));
        return html`<button type="button" class="room-tile rs-${p.TrangThai}" style="${dim ? 'opacity:.25' : ''}" onclick="location.hash='#/phong/${p.MaPhong}'" title="${p.MaPhong} – ${label('PHONG', p.TrangThai)}">
          <div class="rt-no">${p.SoPhong}</div>
          <div class="rt-sub">${label('LOAI_PHONG', p.LoaiPhong)} · ${p.DienTich}m²</div>
          <div class="rt-sub">${p.TenKT || fmt.short(p.GiaNiemYet) + '/tháng'}</div>
          ${p.SuCoMo ? html`<span class="rt-flag" title="${p.SuCoMo} sự cố đang mở"><i class="ti ti-tool"></i></span>` : ''}
          ${p.TrangThai === 'SAP_TRONG' && p.ConLaiNgay != null ? html`<div class="rt-sub fw-bold">còn ${p.ConLaiNgay} ngày</div>` : ''}
        </button>`;
      })}</div></div>`)}</div></div>`);
  };
  block(map, {
    skeleton: html`<div class="card"><div class="card-body placeholder-glow">${[6, 5, 4, 3, 2, 1].map(() => html`<div class="floor-row"><div class="floor-label"><span class="placeholder col-8"></span></div>
      <div class="floor-rooms">${[1, 2, 3, 4].map(() => html`<div class="placeholder room-tile" style="min-height:84px"></div>`)}</div></div>`)}</div></div>`,
    load: () => api('phong.soDo', { MaToa: maToa }),
    render: (d) => {
      data = d;
      Object.keys(st).forEach((k) => { const b = el.querySelector(`[data-c="${k}"]`); if (b) b.textContent = d.toa.DemTrangThai[k] || 0; });
      setHTML(side, html`<div class="card">${img(toaImg(maToa), { w: 400, h: 225, alt: d.toa.TenToa })}<div class="card-body">
        <h3 class="card-title">${d.toa.TenToa}</h3><div class="text-secondary small mb-2">${d.toa.DiaChi}, ${d.toa.QuanHuyen}</div>
        <dl class="row small mb-0"><dt class="col-6">Tổng phòng</dt><dd class="col-6 text-end">${d.toa.TongPhong}</dd>
        <dt class="col-6">Lấp đầy</dt><dd class="col-6 text-end">${fmt.pct(d.toa.TyLeLapDay)}</dd>
        <dt class="col-6">Vận hành từ</dt><dd class="col-6 text-end">${fmt.date(d.toa.NgayVanHanh)}</dd>
        <dt class="col-6">Quản lý</dt><dd class="col-6 text-end">${d.toa.QuanLy || '—'}</dd></dl></div></div>`);
      draw();
    }
  });
  el.querySelector('[data-q]').oninput = () => data && draw();
  el.querySelectorAll('[data-filter]').forEach((s) => { s.onclick = () => { filter = filter === s.dataset.filter ? '' : s.dataset.filter; el.querySelectorAll('[data-filter]').forEach((x) => x.classList.toggle('fw-bold', x.dataset.filter === filter)); data && draw(); }; });
}

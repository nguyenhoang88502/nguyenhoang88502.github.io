// Chi tiết phòng: thông tin, thiết bị, lịch sử hợp đồng, lịch sử sửa chữa.
import { api } from '../api.js';
import { html, setHTML, block, fmt, badge, label, pageHeader, img, skelCard, emptyState } from '../ui.js';

export default async function ({ el, params, user }) {
  const id = params.id;
  document.title = `Phòng ${id} · TroNest`;
  setHTML(el, html`<div class="container-xl">${pageHeader(`Phòng ${id}`, html`<a href="#/toanha/${id.split('-')[0]}" class="text-reset"><i class="ti ti-arrow-left"></i> Sơ đồ tòa ${id.split('-')[0]}</a>`)}
    <div data-body></div></div>`);
  block(el.querySelector('[data-body]'), {
    skeleton: html`<div class="row g-3"><div class="col-lg-4">${skelCard(0, 220)}</div><div class="col-lg-8">${skelCard(8)}</div></div>`,
    load: () => api('phong.get', { id }),
    render: (d) => {
      const p = d.phong;
      return html`<div class="row g-3">
        <div class="col-lg-4">
          <div class="card">${img(p.AnhUrl, { w: 400, h: 267, alt: 'Ảnh ' + label('LOAI_PHONG', p.LoaiPhong) })}
            <div class="card-body">
              <div class="d-flex align-items-center mb-2"><h3 class="card-title m-0 me-auto">${p.MaPhong}</h3>${badge('PHONG', p.TrangThai)}</div>
              <div class="text-secondary mb-3">${p.MoTa}</div>
              <dl class="row small mb-0">
                <dt class="col-6">Loại phòng</dt><dd class="col-6 text-end">${label('LOAI_PHONG', p.LoaiPhong)}</dd>
                <dt class="col-6">Tầng</dt><dd class="col-6 text-end">${p.Tang}</dd>
                <dt class="col-6">Diện tích</dt><dd class="col-6 text-end">${p.DienTich} m²</dd>
                <dt class="col-6">Tối đa</dt><dd class="col-6 text-end">${p.SoNguoiToiDa} người</dd>
                <dt class="col-6">Giá niêm yết</dt><dd class="col-6 text-end num fw-bold">${fmt.money(p.GiaNiemYet)}</dd>
                <dt class="col-6">Khách hiện tại</dt><dd class="col-6 text-end">${p.TenKT || '—'}</dd>
              </dl>
            </div>
            <div class="card-footer d-flex gap-2 flex-wrap">
              ${p.MaHopDong ? html`<a class="btn btn-sm" href="#/hopdong/${p.MaHopDong}"><i class="ti ti-file-text me-1"></i>${p.MaHopDong}</a>` : ''}
              ${['BGD', 'KD'].includes(user.vaiTro) && (p.TrangThai === 'TRONG' || p.TrangThai === 'SAP_TRONG') ? html`<a class="btn btn-sm btn-primary" href="#/hopdong/moi?phong=${p.MaPhong}"><i class="ti ti-file-plus me-1"></i>Lập hợp đồng</a>` : ''}
              <a class="btn btn-sm" href="#/baotri/moi?phong=${p.MaPhong}"><i class="ti ti-tool me-1"></i>Báo sự cố</a>
            </div>
          </div>
        </div>
        <div class="col-lg-8">
          <div class="card mb-3"><div class="card-header"><h3 class="card-title">Thiết bị trong phòng <span class="badge bg-blue-lt ms-1">${d.thietBi.length}</span></h3></div>
            ${d.thietBi.length ? html`<div class="table-responsive"><table class="table table-vcenter card-table table-sm"><thead><tr><th>Mã</th><th>Thiết bị</th><th>Serial</th><th>Lắp đặt</th><th>Bảo dưỡng cuối</th><th class="text-end">Giá trị</th><th>Tình trạng</th></tr></thead>
              <tbody>${d.thietBi.map((t) => html`<tr><td>${t.MaTB}</td><td>${t.TenTB}</td><td class="text-secondary">${t.SoSerial}</td><td>${fmt.date(t.NgayLapDat)}</td><td>${fmt.date(t.NgayBaoDuongCuoi)}</td><td class="text-end num">${fmt.money(t.GiaTri)}</td><td>${badge('TB', t.TinhTrang)}</td></tr>`)}</tbody></table></div>`
              : html`<div class="card-body">${emptyState({ title: 'Chưa có thiết bị' })}</div>`}
          </div>
          <div class="card mb-3"><div class="card-header"><h3 class="card-title">Lịch sử hợp đồng</h3></div>
            ${d.hopDong.length ? html`<div class="table-responsive"><table class="table table-vcenter card-table table-sm"><thead><tr><th>Hợp đồng</th><th>Khách thuê</th><th>Thời hạn</th><th class="text-end">Giá thuê</th><th>Trạng thái</th></tr></thead>
              <tbody>${d.hopDong.map((h) => html`<tr class="clickable" onclick="location.hash='#/hopdong/${h.MaHopDong}'"><td><a href="#/hopdong/${h.MaHopDong}">${h.MaHopDong}</a>${h.MaHopDongGoc ? html`<div class="small text-secondary">gia hạn từ ${h.MaHopDongGoc}</div>` : ''}</td><td>${h.TenKT}</td>
                <td class="small">${fmt.date(h.NgayBatDau)} – ${fmt.date(h.NgayKetThuc)}</td><td class="text-end num">${fmt.money(h.GiaThue)}</td><td>${badge('HD', h.TrangThai)}</td></tr>`)}</tbody></table></div>`
              : html`<div class="card-body">${emptyState({ img: 'contract', title: 'Phòng chưa có hợp đồng' })}</div>`}
          </div>
          <div class="card"><div class="card-header"><h3 class="card-title">Lịch sử sửa chữa – bảo trì</h3></div>
            ${d.baoTri.length ? html`<div class="list-group list-group-flush">${d.baoTri.map((y) => html`<a class="list-group-item list-group-item-action" href="#/baotri/${y.MaYC}">
              <div class="d-flex gap-2 align-items-center"><span class="me-auto"><b>${y.MaYC}</b> · ${y.MoTa}<div class="small text-secondary">${fmt.dateTime(y.ThoiDiemTao)} · ${label('SUCO', y.LoaiSuCo)}${y.ChiPhi ? ' · Chi phí ' + fmt.money(y.ChiPhi) : ''}</div></span>${badge('YC', y.TrangThai)}</div></a>`)}</div>`
              : html`<div class="card-body">${emptyState({ img: 'maintenance', title: 'Chưa có lịch sử sửa chữa' })}</div>`}
          </div>
        </div></div>`;
    }
  });
}

// Cổng khách thuê: tổng quan phòng, hóa đơn của tôi, lịch sử thanh toán, gửi & theo dõi yêu cầu sửa chữa.
import { api, apiList } from '../api.js';
import { html, setHTML, block, fmt, badge, label, skelCard, skelList, img, emptyState, slaChip } from '../ui.js';

export default async function ({ el, params, user }) {
  const tab = params.tab || 'tongquan';
  document.title = 'Cổng khách thuê · TroNest';
  const tabs = [['tongquan', '#/cong', 'home', 'Phòng của tôi'], ['hoadon', '#/cong/hoadon', 'receipt', 'Hóa đơn'], ['baotri', '#/cong/baotri', 'tool', 'Sửa chữa']];
  setHTML(el, html`<div class="container-xl" style="max-width:960px">
    <div class="page-header"><div class="page-pretitle">Cổng khách thuê</div><h2 class="page-title">Xin chào, ${user.ten}</h2></div>
    <div class="btn-group w-100 mb-3" role="group">${tabs.map(([k, h, ic, t]) => html`<a href="${h}" class="btn ${k === tab ? 'btn-primary' : ''}"><i class="ti ti-${ic} me-1"></i>${t}</a>`)}</div>
    <div data-c></div></div>`);
  const box = el.querySelector('[data-c]');
  if (tab === 'hoadon') return hoaDon(box);
  if (tab === 'baotri') return baoTri(box);
  block(box, {
    skeleton: html`${skelCard(0, 180)}<div class="row g-3 mt-0"><div class="col-6">${skelCard(2)}</div><div class="col-6">${skelCard(2)}</div></div>`,
    load: () => api('portal.tongQuan'),
    render: (d) => {
      const h = d.hopDong[0];
      if (!d.phong) return emptyState({ img: 'house-searching', title: 'Bạn chưa có phòng đang thuê' });
      return html`<div class="card mb-3"><div class="row g-0"><div class="col-md-5">${img(d.phong.AnhUrl, { w: 400, h: 267, alt: 'Phòng ' + d.phong.MaPhong })}</div>
        <div class="col-md-7"><div class="card-body"><div class="d-flex align-items-center mb-1"><h3 class="m-0 me-auto">Phòng ${d.phong.MaPhong}</h3>${badge('HD', h.TrangThai)}</div>
          <div class="text-secondary small mb-3">${d.toa.TenToa} · ${d.toa.DiaChi}</div>
          <dl class="row small mb-0"><dt class="col-5">Loại phòng</dt><dd class="col-7">${label('LOAI_PHONG', d.phong.LoaiPhong)} · ${d.phong.DienTich}m²</dd>
          <dt class="col-5">Hợp đồng</dt><dd class="col-7">${h.MaHopDong}</dd><dt class="col-5">Thời hạn</dt><dd class="col-7">${fmt.date(h.NgayBatDau)} – ${fmt.date(h.NgayKetThuc)}</dd>
          <dt class="col-5">Giá thuê</dt><dd class="col-7 num">${fmt.money(h.GiaThue)}/tháng</dd><dt class="col-5">Hạn thanh toán</dt><dd class="col-7">Ngày ${h.NgayHanTT} hằng tháng</dd></dl></div></div></div></div>
        <div class="row g-3">
          <div class="col-6"><a class="card kpi-card text-reset text-decoration-none" href="#/cong/hoadon"><div class="card-body"><div class="subheader">Cần thanh toán</div>
            <div class="kpi-value num ${d.tongNo > 0 ? 'text-danger' : 'text-success'}">${d.tongNo > 0 ? fmt.money(d.tongNo) : 'Đã thanh toán đủ'}</div><div class="small text-secondary">${d.soHoaDonNo} hóa đơn chưa thanh toán</div></div></a></div>
          <div class="col-6"><a class="card kpi-card text-reset text-decoration-none" href="#/cong/baotri"><div class="card-body"><div class="subheader">Yêu cầu sửa chữa</div>
            <div class="kpi-value">${d.yeuCauMo}</div><div class="small text-secondary">đang được xử lý</div></div></a></div>
          <div class="col-12"><a class="btn btn-primary w-100" href="#/baotri/moi"><i class="ti ti-tool me-1"></i>Báo sự cố / yêu cầu sửa chữa</a></div></div>`;
    }
  });
}

function hoaDon(box) {
  setHTML(box, html`<div data-hd></div><h3 class="mt-4">Lịch sử thanh toán</h3><div data-pt></div>`);
  block(box.querySelector('[data-hd]'), {
    skeleton: html`<div class="card">${skelList(4)}</div>`,
    load: () => apiList('hoadon', { pageSize: 50, sort: '-KyThang' }),
    isEmpty: (r) => !r.data.length, empty: { img: 'receipt', title: 'Chưa có hóa đơn' },
    render: (r) => html`<div class="card"><div class="list-group list-group-flush">${r.data.filter((h) => h.TrangThai !== 'HUY' && h.TrangThai !== 'DU_THAO').map((h) => html`<a class="list-group-item list-group-item-action" href="#/hoadon/${h.MaHoaDon}">
      <div class="d-flex align-items-center gap-2"><span class="avatar bg-${h.ConNo > 0 ? 'red' : 'green'}-lt"><i class="ti ti-receipt"></i></span>
      <div class="flex-fill"><div class="fw-bold">Kỳ ${fmt.ky(h.KyThang)} <span class="small text-secondary fw-normal">${h.MaHoaDon}</span></div>
        <div class="small text-secondary">Hạn ${fmt.date(h.HanThanhToan)}${h.SoNgayQuaHan ? html` · <span class="text-danger">quá hạn ${h.SoNgayQuaHan} ngày</span>` : ''}</div></div>
      <div class="text-end"><div class="num fw-bold">${fmt.money(h.TongTien)}</div>${h.ConNo > 0 ? html`<div class="small text-danger num">còn ${fmt.money(h.ConNo)}</div>` : ''}<div>${badge('HDN', h.TrangThai)}</div></div></div></a>`)}</div></div>`
  });
  block(box.querySelector('[data-pt]'), {
    skeleton: html`<div class="card">${skelList(3)}</div>`,
    load: () => apiList('phieuthu', { pageSize: 50 }),
    isEmpty: (r) => !r.data.length, empty: { img: 'empty-wallet', title: 'Chưa có thanh toán' },
    render: (r) => html`<div class="card"><div class="table-responsive"><table class="table card-table table-vcenter table-sm"><thead><tr><th>Ngày</th><th>Phiếu</th><th>Nội dung</th><th class="text-end">Số tiền</th></tr></thead><tbody>
      ${r.data.map((p) => html`<tr><td>${fmt.date(p.NgayThu)}</td><td class="small">${p.MaPhieuThu}</td><td>${badge('PT', p.LoaiPhieu)} <span class="small text-secondary">${p.MaHoaDon || ''} ${label('PTTT', p.PhuongThuc)}</span></td><td class="text-end num">${fmt.money(p.SoTien)}</td></tr>`)}</tbody></table></div></div>`
  });
}

function baoTri(box) {
  setHTML(box, html`<a class="btn btn-primary w-100 mb-3" href="#/baotri/moi"><i class="ti ti-plus me-1"></i>Gửi yêu cầu mới</a><div data-l></div>`);
  block(box.querySelector('[data-l]'), {
    skeleton: html`<div class="card">${skelList(4)}</div>`,
    load: () => apiList('baotri', { pageSize: 50 }),
    isEmpty: (r) => !r.data.length, empty: { img: 'maintenance', title: 'Bạn chưa gửi yêu cầu nào' },
    render: (r) => html`<div class="card"><div class="list-group list-group-flush">${r.data.map((y) => html`<a class="list-group-item list-group-item-action" href="#/baotri/${y.MaYC}">
      <div class="d-flex align-items-start gap-2"><div class="flex-fill"><div class="fw-bold">${y.MoTa}</div><div class="small text-secondary">${y.MaYC} · ${fmt.dateTime(y.ThoiDiemTao)} · ${label('SUCO', y.LoaiSuCo)}</div>
        ${y.TenKTV ? html`<div class="small">KTV: ${y.TenKTV}</div>` : ''}</div><div class="text-end">${badge('YC', y.TrangThai)}<div class="mt-1">${['MOI', 'DA_NHAN', 'DANG_XU_LY'].includes(y.TrangThai) ? slaChip(y.ConLaiGio) : ''}</div></div></div></a>`)}</div></div>`
  });
}

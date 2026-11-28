// Phiếu báo tiền phòng dạng in (CSS @media print): bảng chi tiết, tổng, đã trả, còn nợ, QR chuyển khoản giả lập.
import { api } from '../api.js';
import { html, setHTML, block, fmt, skelCard, fakeQr } from '../ui.js';
import { APP } from '../config.js';

export default async function ({ el, params }) {
  const id = params.id;
  document.title = `Phiếu báo ${id} · TroNest`;
  setHTML(el, html`<div class="container-xl"><div class="d-flex gap-2 my-3 d-print-none">
      <a href="#/hoadon/${id}" class="btn"><i class="ti ti-arrow-left me-1"></i>Quay lại</a>
      <button class="btn btn-primary" onclick="window.print()"><i class="ti ti-printer me-1"></i>In phiếu báo</button>
      <span class="text-secondary small align-self-center ms-2">Khổ A4 – trình duyệt tự ẩn menu khi in</span></div>
    <div data-sheet></div></div>`);
  block(el.querySelector('[data-sheet]'), {
    skeleton: html`<div class="invoice-sheet">${skelCard(0, 600)}</div>`,
    load: () => api('hoadon.get', { id }),
    render: (d) => {
      const h = d.hoaDon, noTruoc = Math.max(d.tongNoHopDong - Math.max(d.conNo, 0), 0);
      const nd = `TRONEST ${h.MaHoaDon} ${h.MaPhong}`;
      return html`<div class="invoice-sheet card">
        <div class="inv-head d-flex align-items-start">
          <div class="me-auto"><div class="d-flex align-items-center gap-2"><span class="tn-logo bg-navy text-white"><i class="ti ti-building-community"></i></span><span class="h2 m-0 text-navy">TroNest</span></div>
            <div class="small text-secondary mt-1">${d.toa.TenToa} · ${d.toa.DiaChi}, ${d.toa.QuanHuyen}</div></div>
          <div class="text-end"><div class="h3 m-0 text-navy text-uppercase">${h.LoaiHoaDon === 'THANH_LY' ? 'Phiếu báo thanh lý' : h.LoaiHoaDon === 'DIEU_CHINH' ? 'Phiếu báo điều chỉnh' : 'Phiếu báo tiền phòng'}</div>
            <div class="small">Kỳ <b>${fmt.ky(h.KyThang)}</b> · Số: <b>${h.MaHoaDon}</b></div><div class="small text-secondary">Ngày lập ${fmt.date(h.NgayLap)}</div></div>
        </div>
        <div class="row small mb-3">
          <div class="col-6"><div><span class="text-secondary">Khách thuê:</span> <b>${d.khach.HoTen}</b></div><div><span class="text-secondary">Điện thoại:</span> ${d.khach.SoDienThoai || '—'}</div></div>
          <div class="col-6 text-end"><div><span class="text-secondary">Phòng:</span> <b>${h.MaPhong}</b> · HĐ ${h.MaHopDong}</div><div><span class="text-secondary">Hạn thanh toán:</span> <b class="text-danger">${fmt.date(h.HanThanhToan)}</b></div></div>
        </div>
        <table class="table table-bordered table-sm mb-3"><thead class="table-light"><tr><th style="width:36px">STT</th><th>Khoản mục</th><th class="text-end">Số lượng</th><th class="text-end">Đơn giá</th><th class="text-end">Thành tiền</th></tr></thead><tbody>
          ${d.chiTiet.map((l) => html`<tr><td class="text-center">${l.STT}</td><td>${l.DienGiai}</td><td class="text-end num">${fmt.num(l.SoLuong)} ${l.DonViTinh}</td><td class="text-end num">${fmt.money(l.DonGia)}</td><td class="text-end num">${fmt.money(l.ThanhTien)}</td></tr>`)}
        </tbody><tfoot>
          <tr><th colspan="4" class="text-end">Tổng tiền kỳ này</th><th class="text-end num">${fmt.money(h.TongTien)}</th></tr>
          <tr><td colspan="4" class="text-end">Đã thanh toán</td><td class="text-end num">${fmt.money(d.daTra)}</td></tr>
          ${noTruoc ? html`<tr><td colspan="4" class="text-end">Nợ các kỳ trước</td><td class="text-end num">${fmt.money(noTruoc)}</td></tr>` : ''}
          <tr class="table-active"><th colspan="4" class="text-end text-uppercase">Còn phải thanh toán</th><th class="text-end num text-danger fs-3">${fmt.money(Math.max(d.conNo, 0) + noTruoc)}</th></tr>
        </tfoot></table>
        <div class="row align-items-center g-3">
          <div class="col-auto">${fakeQr(nd)}<div class="small text-secondary text-center mt-1">QR giả lập (demo)</div></div>
          <div class="col small"><div class="fw-bold mb-1">Thông tin chuyển khoản</div>
            <div>Ngân hàng: <b>${APP.bank.name}</b></div><div>Số tài khoản: <b>${APP.bank.account}</b></div><div>Chủ tài khoản: <b>${APP.bank.owner}</b></div>
            <div>Nội dung: <code>${nd}</code></div>
            <div class="text-secondary mt-2">Vui lòng thanh toán trước ngày ${fmt.date(h.HanThanhToan)}. Quá hạn 15 ngày, hệ thống sẽ gửi nhắc nợ.</div></div>
          <div class="col-md-3 text-center small"><div class="fw-bold">Người lập phiếu</div><div style="height:56px"></div><div class="text-secondary">Kế toán TroNest</div></div>
        </div>
        <div class="text-center small text-secondary mt-4 pt-2 border-top">${APP.footer}</div>
      </div>`;
    }
  });
}

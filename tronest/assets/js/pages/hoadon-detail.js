// Chi tiết hóa đơn: dòng chi tiết, phiếu thu, ghi thanh toán (cho phép một phần – BR05), phát hành, hủy, điều chỉnh (BR04).
import { api } from '../api.js';
import { html, setHTML, block, fmt, badge, label, pageHeader, skelCard, modal, formData, setBusy, showFormError, toast, todayIso, confirmDialog } from '../ui.js';

export default async function ({ el, params, user }) {
  const id = params.id;
  document.title = `Hóa đơn ${id} · TroNest`;
  const isKT = ['BGD', 'KT'].includes(user.vaiTro);
  const back = user.vaiTro === 'KHACH' ? '#/cong/hoadon' : '#/hoadon';
  setHTML(el, html`<div class="container-xl"><div data-head>${pageHeader(id, html`<a href="${back}" class="text-reset"><i class="ti ti-arrow-left"></i> Hóa đơn</a>`)}</div><div data-body></div></div>`);
  const load = () => block(el.querySelector('[data-body]'), {
    skeleton: html`<div class="row g-3"><div class="col-lg-4">${skelCard(8)}</div><div class="col-lg-8">${skelCard(0, 260)}${skelCard(3)}</div></div>`,
    load: () => api('hoadon.get', { id }),
    render: (d) => { render(d); }
  });

  function render(d) {
    const h = d.hoaDon;
    const acts = [];
    const paidAny = d.phieuThu.length > 0;
    if (isKT && h.TrangThai === 'DU_THAO') acts.push(html`<button class="btn btn-primary" data-a="pub"><i class="ti ti-send me-1"></i>Phát hành</button>`);
    if (isKT && ['DA_PHAT_HANH', 'TT_MOT_PHAN'].includes(h.TrangThai)) acts.push(html`<button class="btn btn-success" data-a="pay"><i class="ti ti-cash me-1"></i>Ghi thanh toán</button>`);
    if (isKT && ['DA_PHAT_HANH', 'TT_MOT_PHAN', 'DA_THANH_TOAN'].includes(h.TrangThai) && h.LoaiHoaDon !== 'DIEU_CHINH') acts.push(html`<button class="btn btn-outline-primary" data-a="adj"><i class="ti ti-adjustments me-1"></i>Hóa đơn điều chỉnh</button>`);
    if (isKT && ['DU_THAO', 'DA_PHAT_HANH'].includes(h.TrangThai) && !paidAny) acts.push(html`<button class="btn btn-outline-danger" data-a="cancel"><i class="ti ti-x me-1"></i>Hủy</button>`);
    if (h.TrangThai !== 'HUY') acts.push(html`<a class="btn" href="#/hoadon/${id}/in"><i class="ti ti-printer me-1"></i>Phiếu báo (in)</a>`);
    setHTML(el.querySelector('[data-head]'), pageHeader(html`${id} ${badge('HDN', h.TrangThai, 'ms-2 align-middle')}`, html`<a href="${back}" class="text-reset"><i class="ti ti-arrow-left"></i> Hóa đơn</a>`, html`${acts}`));
    const pct = h.TongTien > 0 ? Math.min(100, Math.round((h.DaTra / h.TongTien) * 100)) : 100;
    setHTML(el.querySelector('[data-body]'), html`<div class="row g-3">
      <div class="col-lg-4">
        <div class="card mb-3"><div class="card-body">
          <div class="subheader">Còn phải thu</div>
          <div class="h1 mb-1 ${d.conNo > 0 ? 'text-danger' : 'text-success'} num">${fmt.money(Math.max(d.conNo, 0))}</div>
          <div class="progress progress-sm mb-2"><div class="progress-bar bg-green" style="width:${pct}%"></div></div>
          <div class="d-flex justify-content-between small"><span>Đã trả <b class="num">${fmt.money(d.daTra)}</b></span><span>Tổng <b class="num">${fmt.money(h.TongTien)}</b></span></div>
          ${h.TuoiNo && h.TuoiNo !== 'DA_TT' ? html`<div class="mt-2">${badge('TUOI', h.TuoiNo)}${h.SoNgayQuaHan ? html` <span class="small text-danger">${h.SoNgayQuaHan} ngày</span>` : ''}</div>` : ''}
        </div></div>
        <div class="card"><div class="card-body"><dl class="row small mb-0">
          <dt class="col-5">Loại</dt><dd class="col-7">${badge('LOAI_HDN', h.LoaiHoaDon)}${h.MaHoaDonGoc ? html` của <a href="#/hoadon/${h.MaHoaDonGoc}">${h.MaHoaDonGoc}</a>` : ''}</dd>
          <dt class="col-5">Kỳ</dt><dd class="col-7">${fmt.ky(h.KyThang)}</dd>
          <dt class="col-5">Hợp đồng</dt><dd class="col-7">${user.vaiTro === 'KHACH' ? h.MaHopDong : html`<a href="#/hopdong/${h.MaHopDong}">${h.MaHopDong}</a>`}</dd>
          <dt class="col-5">Phòng</dt><dd class="col-7">${h.MaPhong} · ${d.toa.TenToa || ''}</dd>
          <dt class="col-5">Khách thuê</dt><dd class="col-7">${d.khach.HoTen}</dd>
          <dt class="col-5">Ngày lập</dt><dd class="col-7">${fmt.date(h.NgayLap)}</dd>
          <dt class="col-5">Phát hành</dt><dd class="col-7">${fmt.date(h.NgayPhatHanh)}</dd>
          <dt class="col-5">Hạn thanh toán</dt><dd class="col-7 fw-bold">${fmt.date(h.HanThanhToan)}</dd>
        </dl></div></div>
      </div>
      <div class="col-lg-8">
        <div class="card mb-3"><div class="card-header"><h3 class="card-title">Chi tiết hóa đơn</h3></div>
          <div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>#</th><th>Khoản mục</th><th class="text-end">SL</th><th class="text-end">Đơn giá</th><th class="text-end">Thành tiền</th></tr></thead><tbody>
          ${d.chiTiet.map((l) => html`<tr><td class="text-secondary">${l.STT}</td><td>${l.DienGiai}<div class="small text-secondary">${l.TenDV}</div></td><td class="text-end num">${fmt.num(l.SoLuong)} <span class="text-secondary small">${l.DonViTinh}</span></td>
            <td class="text-end num">${fmt.money(l.DonGia)}</td><td class="text-end num ${l.ThanhTien < 0 ? 'text-success' : ''}">${fmt.money(l.ThanhTien)}</td></tr>`)}
          <tr class="fw-bold"><td colspan="4" class="text-end">Tổng cộng</td><td class="text-end num text-navy">${fmt.money(h.TongTien)}</td></tr></tbody></table></div></div>
        <div class="card mb-3"><div class="card-header"><h3 class="card-title">Lịch sử thanh toán</h3></div>
          ${d.phieuThu.length ? html`<div class="table-responsive"><table class="table card-table table-vcenter table-sm"><thead><tr><th>Mã phiếu</th><th>Ngày thu</th><th>Hình thức</th><th>Chứng từ</th><th class="text-end">Số tiền</th></tr></thead><tbody>
            ${d.phieuThu.map((p) => html`<tr><td>${p.MaPhieuThu}</td><td>${fmt.date(p.NgayThu)}</td><td>${badge('PTTT', p.PhuongThuc)}</td><td class="small">${p.SoChungTu || '—'}</td><td class="text-end num">${fmt.money(p.SoTien)}</td></tr>`)}</tbody></table></div>`
            : html`<div class="card-body text-secondary small">Chưa có thanh toán.</div>`}</div>
        ${d.dieuChinh.length ? html`<div class="card"><div class="card-header"><h3 class="card-title">Hóa đơn điều chỉnh liên quan</h3></div><div class="list-group list-group-flush">
          ${d.dieuChinh.map((x) => html`<a class="list-group-item list-group-item-action d-flex" href="#/hoadon/${x.MaHoaDon}"><span class="me-auto">${x.MaHoaDon} · ${fmt.date(x.NgayLap)}</span><span class="num me-3">${fmt.money(x.TongTien)}</span>${badge('HDN', x.TrangThai)}</a>`)}</div></div>` : ''}
      </div></div>`);
    const on = (k, fn) => { const b = el.querySelector(`[data-a=${k}]`); if (b) b.onclick = () => fn(d, b); };
    on('pub', async (dd, b) => { setBusy(b, true); try { await api('hoadon.phatHanh', { ids: [id] }); toast('success', 'Đã phát hành hóa đơn'); load(); } catch { setBusy(b, false); } });
    on('cancel', async () => { if (await confirmDialog('Hủy hóa đơn', `Hủy ${id}? Chỉ số điện nước liên quan sẽ được mở để lập lại.`, { okText: 'Hủy hóa đơn', danger: true })) { await api('hoadon.huy', { MaHoaDon: id }); toast('success', 'Đã hủy hóa đơn'); load(); } });
    on('pay', payModal);
    on('adj', adjModal);
  }

  const num = (v) => Number(String(v || '').replace(/\D/g, '')) || 0;
  function payModal(d) {
    const con = d.conNo;
    const m = modal({
      title: `Ghi thanh toán – ${id}`, body: html`<form data-f novalidate><div data-err></div>
        <div class="alert alert-info py-2 small mb-3">Còn nợ <b class="num">${fmt.money(con)}</b>. Cho phép thanh toán một phần (BR05): hóa đơn chuyển <b>TT một phần</b> cho đến khi trả đủ.</div>
        <div class="row g-3">
          <div class="col-md-6"><label class="form-label required">Số tiền thu</label><div class="input-group"><input class="form-control text-end fw-bold" name="SoTien" value="${con.toLocaleString('vi-VN')}" inputmode="numeric"><span class="input-group-text">đ</span></div>
            <div class="btn-group btn-group-sm mt-1"><button type="button" class="btn" data-p="0.5">50%</button><button type="button" class="btn" data-p="1">Toàn bộ</button></div></div>
          <div class="col-md-6"><label class="form-label">Ngày thu</label><input type="date" class="form-control" name="NgayThu" value="${todayIso()}"></div>
          <div class="col-md-6"><label class="form-label">Hình thức</label><select class="form-select" name="PhuongThuc"><option value="CHUYEN_KHOAN">Chuyển khoản</option><option value="TIEN_MAT">Tiền mặt</option></select></div>
          <div class="col-md-6"><label class="form-label">Số chứng từ</label><input class="form-control" name="SoChungTu" placeholder="Mã giao dịch (bắt buộc khi CK)"></div>
          <div class="col-12"><label class="form-label">Ghi chú</label><input class="form-control" name="GhiChu"></div>
        </div></form>`,
      footer: html`<button class="btn btn-link link-secondary" data-bs-dismiss="modal">Đóng</button><button class="btn btn-success" data-ok><i class="ti ti-check me-1"></i>Ghi phiếu thu</button>`
    });
    const f = m.el.querySelector('[data-f]');
    m.el.querySelectorAll('[data-p]').forEach((b) => {
      b.onclick = () => { f.SoTien.value = (b.dataset.p === '1' ? con : Math.round((con * 0.5) / 1000) * 1000).toLocaleString('vi-VN'); };
    });
    f.SoTien.addEventListener('blur', () => { f.SoTien.value = num(f.SoTien.value).toLocaleString('vi-VN'); });
    m.el.querySelector('[data-ok]').onclick = async (e) => {
      const b = e.currentTarget, v = formData(f), err = m.el.querySelector('[data-err]');
      const amt = num(v.SoTien);
      if (!(amt > 0)) return showFormError(err, { code: 'BR05_SO_TIEN', message: 'Số tiền phải lớn hơn 0' });
      if (amt > con) return showFormError(err, { code: 'BR05_VUOT_NO', message: `Số tiền vượt số còn nợ (${fmt.money(con)})` });
      setBusy(b, true);
      try {
        const r = await api('phieuthu.create', { MaHoaDon: id, ...v, SoTien: amt }, { silent: true });
        m.close();
        toast('success', `Đã ghi ${r.phieuThu.MaPhieuThu}: ${fmt.money(amt)} → ${label('HDN', r.hoaDon.TrangThai)}${r.hoaDon.ConNo > 0 ? ', còn nợ ' + fmt.money(r.hoaDon.ConNo) : ''}`);
        load();
      } catch (er) { showFormError(err, er); setBusy(b, false); }
    };
  }

  function adjModal() {
    const m = modal({
      title: `Hóa đơn điều chỉnh cho ${id}`, size: 'lg', body: html`<div data-err></div>
        <p class="text-secondary small">Hóa đơn đã phát hành <b>không được sửa</b> (BR04). Lập hóa đơn điều chỉnh có <b>MaHoaDonGoc = ${id}</b>. Số âm = giảm trừ, số dương = thu thêm.</p>
        <div class="row g-2" data-lines>${[0, 1].map((i) => html`<div class="col-8"><input class="form-control" data-dg="${i}" placeholder="Diễn giải" value="${i === 0 ? 'Giảm trừ do ghi sai chỉ số điện' : ''}"></div>
          <div class="col-4"><input class="form-control text-end" data-st="${i}" placeholder="vd: -150000" value="${i === 0 ? '-150000' : ''}"></div>`)}</div>`,
      footer: html`<button class="btn btn-link link-secondary" data-bs-dismiss="modal">Đóng</button><button class="btn btn-primary" data-ok>Lập hóa đơn điều chỉnh</button>`
    });
    m.el.querySelector('[data-ok]').onclick = async (e) => {
      const b = e.currentTarget;
      const Dong = [0, 1].map((i) => ({ DienGiai: m.el.querySelector(`[data-dg="${i}"]`).value, SoTien: Number(String(m.el.querySelector(`[data-st="${i}"]`).value).replace(/[^\d-]/g, '')) || 0 })).filter((x) => x.SoTien);
      setBusy(b, true);
      try { const r = await api('hoadon.dieuChinh', { MaHoaDonGoc: id, Dong }, { silent: true }); m.close(); toast('success', 'Đã lập ' + r.MaHoaDon); location.hash = '#/hoadon/' + r.MaHoaDon; }
      catch (er) { showFormError(m.el.querySelector('[data-err]'), er); setBusy(b, false); }
    };
  }
  load();
}

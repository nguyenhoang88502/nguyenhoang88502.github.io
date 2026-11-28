// Chi tiết hợp đồng: stepper vòng đời DU_THAO → … → DA_THANH_LY, thao tác theo vai trò (thu cọc, bàn giao,
// gia hạn, trả phòng, hóa đơn thanh lý, quyết toán cọc, thanh lý, hủy).
import { api } from '../api.js';
import { html, setHTML, block, fmt, badge, label, pageHeader, skelCard, modal, formData, setBusy, showFormError, toast, todayIso, emptyState, img } from '../ui.js';
import { refreshBell } from '../layout.js';

const FLOW = ['DU_THAO', 'CHO_BAN_GIAO', 'HIEU_LUC', 'CHO_THANH_LY', 'DA_THANH_LY'];

export default async function ({ el, params, user }) {
  const id = params.id;
  document.title = `Hợp đồng ${id} · TroNest`;
  setHTML(el, html`<div class="container-xl"><div data-head>${pageHeader(id, html`<a href="#/hopdong" class="text-reset"><i class="ti ti-arrow-left"></i> Hợp đồng</a>`)}</div><div data-body></div></div>`);
  const load = () => block(el.querySelector('[data-body]'), {
    skeleton: html`<div class="card mb-3"><div class="card-body placeholder-glow"><span class="placeholder col-12" style="height:40px"></span></div></div><div class="row g-3"><div class="col-lg-5">${skelCard(8)}</div><div class="col-lg-7">${skelCard(6)}${skelCard(4)}</div></div>`,
    load: () => api('hopdong.get', { id }),
    render: (d) => { render(d); }
  });

  function render(d) {
    const h = d.hopDong, r = user.vaiTro;
    const can = (...roles) => roles.includes(r);
    const hasTL = d.hoaDon.some((x) => x.LoaiHoaDon === 'THANH_LY' && x.TrangThai !== 'HUY');
    const acts = [];
    if (h.TrangThai === 'DU_THAO' && can('BGD', 'KT')) acts.push(['thuCoc', 'cash', 'btn-primary', 'Thu cọc']);
    if (h.TrangThai === 'CHO_BAN_GIAO' && can('BGD', 'QLTN')) acts.push(['banGiao', 'key', 'btn-primary', 'Bàn giao phòng']);
    if (h.TrangThai === 'HIEU_LUC' && !h.MaHopDongMoi && can('BGD', 'KD')) acts.push(['giaHan', 'refresh', 'btn-primary', 'Gia hạn']);
    if (h.TrangThai === 'HIEU_LUC' && can('BGD', 'KD', 'QLTN')) acts.push(['traPhong', 'door-exit', 'btn-outline-warning', 'Yêu cầu trả phòng']);
    if (h.TrangThai === 'CHO_THANH_LY' && !hasTL && can('BGD', 'KT')) acts.push(['taoThanhLy', 'file-invoice', 'btn-primary', 'Lập hóa đơn thanh lý']);
    if (h.TrangThai === 'CHO_THANH_LY' && hasTL && !d.coc.DaQuyetToan && d.coc.DaThu > 0 && can('BGD', 'KT')) acts.push(['quyetToan', 'scale', 'btn-outline-primary', 'Quyết toán cọc']);
    if (h.TrangThai === 'CHO_THANH_LY' && can('BGD', 'KT', 'QLTN')) acts.push(['thanhLy', 'circle-check', hasTL ? 'btn-success' : 'btn-outline-success', 'Thanh lý hợp đồng']);
    if (['DU_THAO', 'CHO_BAN_GIAO'].includes(h.TrangThai) && can('BGD', 'KD')) acts.push(['huy', 'x', 'btn-outline-danger', 'Hủy']);
    setHTML(el.querySelector('[data-head]'), pageHeader(html`${h.MaHopDong} ${badge('HD', h.TrangThai, 'ms-2 align-middle')}`,
      html`<a href="#/hopdong" class="text-reset"><i class="ti ti-arrow-left"></i> Hợp đồng</a>`,
      html`${acts.map(([k, ic, cls, t]) => html`<button class="btn ${cls}" data-act="${k}"><i class="ti ti-${ic} me-1"></i>${t}</button>`)}`));
    el.querySelectorAll('[data-act]').forEach((b) => { b.onclick = () => ACTIONS[b.dataset.act](d); });

    const idx = h.TrangThai === 'HUY' ? -1 : FLOW.indexOf(h.TrangThai);
    const lsMap = {};
    d.lichSu.forEach((l) => { lsMap[l.SangTrangThai] = l.ThoiDiem; });
    setHTML(el.querySelector('[data-body]'), html`
      <div class="card mb-3"><div class="card-body">
        ${h.TrangThai === 'HUY' ? html`<div class="alert alert-danger m-0"><i class="ti ti-ban me-1"></i>Hợp đồng đã hủy. ${h.GhiChu}</div>` : html`
        <ul class="steps steps-green steps-counter my-2">${FLOW.map((s, i) => html`<li class="step-item ${i === idx ? 'active' : ''}" title="${lsMap[s] ? fmt.dateTime(lsMap[s]) : ''}">${label('HD', s)}${lsMap[s] && i <= idx ? html`<div class="small text-secondary">${fmt.date(lsMap[s])}</div>` : ''}</li>`)}</ul>`}
        ${d.hopDongGoc || d.hopDongMoi ? html`<div class="text-center small mt-2">${d.hopDongGoc ? html`<i class="ti ti-arrow-back-up"></i> Gia hạn từ <a href="#/hopdong/${d.hopDongGoc}">${d.hopDongGoc}</a>` : ''}
          ${d.hopDongMoi ? html`<i class="ti ti-arrow-forward-up ms-2"></i> Đã gia hạn sang <a href="#/hopdong/${d.hopDongMoi}">${d.hopDongMoi}</a>` : ''}</div>` : ''}
      </div></div>
      <div class="row g-3">
        <div class="col-lg-5">
          <div class="card mb-3">${img(d.phong.AnhUrl, { w: 400, h: 180, alt: d.phong.MaPhong })}<div class="card-body">
            <dl class="row small mb-0">
              <dt class="col-5">Phòng</dt><dd class="col-7"><a href="#/phong/${h.MaPhong}">${h.MaPhong}</a> · ${label('LOAI_PHONG', d.phong.LoaiPhong)}</dd>
              <dt class="col-5">Khách thuê</dt><dd class="col-7"><a href="#/khachthue/${h.MaKT}">${d.khach.HoTen}</a><div class="text-secondary">${d.khach.SoDienThoai}</div></dd>
              <dt class="col-5">Ngày ký</dt><dd class="col-7">${fmt.date(h.NgayKy)} · ${h.TenNVLap}</dd>
              <dt class="col-5">Thời hạn</dt><dd class="col-7">${fmt.date(h.NgayBatDau)} – ${fmt.date(h.NgayKetThuc)}
                ${h.TrangThai === 'HIEU_LUC' && h.ConLaiNgay >= 0 ? html`<div class="text-secondary">còn ${h.ConLaiNgay} ngày</div>` : ''}</dd>
              <dt class="col-5">Giá thuê</dt><dd class="col-7 num fw-bold">${fmt.money(h.GiaThue)}/tháng</dd>
              <dt class="col-5">Tiền cọc</dt><dd class="col-7 num">${fmt.money(h.TienCoc)} <span class="text-secondary">(đã thu ${fmt.money(d.coc.DaThu)}${d.coc.DaHoan ? ', hoàn ' + fmt.money(d.coc.DaHoan) : ''}${d.coc.DaCanTru ? ', cấn trừ ' + fmt.money(d.coc.DaCanTru) : ''})</span></dd>
              <dt class="col-5">Hạn thanh toán</dt><dd class="col-7">Ngày ${h.NgayHanTT} hằng tháng</dd>
              ${h.NgayTraPhong ? html`<dt class="col-5">Ngày trả phòng</dt><dd class="col-7">${fmt.date(h.NgayTraPhong)}</dd>` : ''}
              <dt class="col-5">Công nợ</dt><dd class="col-7 ${d.congNo > 0 ? 'text-danger fw-bold' : 'text-success'}">${d.congNo > 0 ? fmt.money(d.congNo) : 'Không nợ'}</dd>
              ${h.GhiChu ? html`<dt class="col-5">Ghi chú</dt><dd class="col-7 text-secondary">${h.GhiChu}</dd>` : ''}
            </dl></div></div>
          <div class="card"><div class="card-header"><h3 class="card-title">Người ở cùng</h3></div>
            ${d.nguoiOCung.length ? html`<div class="list-group list-group-flush">${d.nguoiOCung.map((n) => html`<a class="list-group-item list-group-item-action" href="#/khachthue/${n.MaKT}">${n.HoTen} · <span class="text-secondary">${n.QuanHe}</span></a>`)}</div>`
              : html`<div class="card-body text-secondary small">Không có người ở cùng.</div>`}</div>
        </div>
        <div class="col-lg-7">
          <div class="card mb-3"><div class="card-header"><h3 class="card-title">Hóa đơn <span class="badge bg-blue-lt ms-1">${d.hoaDon.length}</span></h3></div>
            ${d.hoaDon.length ? html`<div class="table-responsive"><table class="table card-table table-vcenter table-sm"><thead><tr><th>Mã</th><th>Kỳ</th><th>Loại</th><th class="text-end">Tổng</th><th class="text-end">Còn nợ</th><th>Trạng thái</th></tr></thead><tbody>
              ${d.hoaDon.map((x) => html`<tr class="clickable" onclick="location.hash='#/hoadon/${x.MaHoaDon}'"><td><a href="#/hoadon/${x.MaHoaDon}">${x.MaHoaDon}</a></td><td>${fmt.ky(x.KyThang)}</td><td>${badge('LOAI_HDN', x.LoaiHoaDon)}</td>
                <td class="text-end num">${fmt.money(x.TongTien)}</td><td class="text-end num ${x.ConNo > 0 ? 'text-danger' : ''}">${x.ConNo > 0 ? fmt.money(x.ConNo) : '—'}</td><td>${badge('HDN', x.TrangThai)}</td></tr>`)}</tbody></table></div>`
              : html`<div class="card-body">${emptyState({ img: 'receipt', title: 'Chưa có hóa đơn' })}</div>`}</div>
          <div class="card mb-3"><div class="card-header"><h3 class="card-title">Phiếu thu / chi cọc</h3></div>
            ${d.phieuThu.length ? html`<div class="table-responsive"><table class="table card-table table-vcenter table-sm"><thead><tr><th>Mã phiếu</th><th>Loại</th><th>Ngày</th><th>Hình thức</th><th class="text-end">Số tiền</th></tr></thead><tbody>
              ${d.phieuThu.map((p) => html`<tr><td>${p.MaPhieuThu}<div class="small text-secondary">${p.MaHoaDon || ''}</div></td><td>${badge('PT', p.LoaiPhieu)}</td><td>${fmt.date(p.NgayThu)}</td><td class="small">${label('PTTT', p.PhuongThuc)}${p.SoChungTu ? ' · ' + p.SoChungTu : ''}</td><td class="text-end num">${fmt.money(p.SoTien)}</td></tr>`)}</tbody></table></div>`
              : html`<div class="card-body text-secondary small">Chưa có phiếu thu.</div>`}</div>
          <div class="card"><div class="card-header"><h3 class="card-title">Lịch sử trạng thái</h3></div><div class="card-body">
            ${d.lichSu.length ? html`<ul class="timeline timeline-simple">${d.lichSu.map((l) => html`<li class="timeline-event"><div class="timeline-event-icon bg-blue-lt"><i class="ti ti-arrow-right"></i></div>
              <div class="card timeline-event-card"><div class="card-body py-2"><div class="text-secondary float-end small">${fmt.dateTime(l.ThoiDiem)}</div>
              <div>${l.TuTrangThai ? html`${badge('HD', l.TuTrangThai)} → ` : 'Tạo mới → '}${badge('HD', l.SangTrangThai)}</div><div class="small text-secondary">bởi ${l.MaNguoiDung}</div></div></div></li>`)}</ul>`
              : html`<div class="text-secondary small">Dữ liệu mẫu ban đầu không có lịch sử chuyển trạng thái.</div>`}
          </div></div>
        </div></div>`);
  }

  const done = (msg) => { toast('success', msg); refreshBell(); load(); };
  const form = (title, body, okText, call, { size = '' } = {}) => {
    const m = modal({ title, size, body: html`<form data-f novalidate><div data-err></div>${body}</form>`,
      footer: html`<button class="btn btn-link link-secondary" data-bs-dismiss="modal">Đóng</button><button class="btn btn-primary" data-ok>${okText}</button>` });
    m.el.querySelector('[data-ok]').onclick = async (e) => {
      const btn = e.currentTarget;
      setBusy(btn, true);
      try { const msg = await call(formData(m.el.querySelector('[data-f]')), m.el); m.close(); done(msg); }
      catch (err) { showFormError(m.el.querySelector('[data-err]'), err); setBusy(btn, false); }
    };
    return m;
  };
  const num = (v) => Number(String(v || '').replace(/\D/g, '')) || 0;
  const ACTIONS = {
    thuCoc: (d) => form('Thu tiền cọc – ' + d.hopDong.MaHopDong, html`<div class="row g-3">
      <div class="col-md-6"><label class="form-label">Số tiền</label><input class="form-control text-end" name="SoTien" value="${d.hopDong.TienCoc.toLocaleString('vi-VN')}"></div>
      <div class="col-md-6"><label class="form-label">Ngày thu</label><input type="date" class="form-control" name="NgayThu" value="${todayIso()}"></div>
      <div class="col-md-6"><label class="form-label">Hình thức</label><select class="form-select" name="PhuongThuc"><option value="CHUYEN_KHOAN">Chuyển khoản</option><option value="TIEN_MAT">Tiền mặt</option></select></div>
      <div class="col-md-6"><label class="form-label">Số chứng từ</label><input class="form-control" name="SoChungTu" placeholder="Mã giao dịch ngân hàng"></div>
      <div class="col-12 text-secondary small">Sau khi thu cọc, hợp đồng chuyển sang <b>Chờ bàn giao</b> (kiểm tra BR01).</div></div>`,
    'Xác nhận thu cọc', async (f) => { await api('hopdong.thuCoc', { MaHopDong: id, ...f, SoTien: num(f.SoTien) }, { silent: true }); return 'Đã thu cọc, chờ bàn giao phòng'; }),
    banGiao: (d) => form('Bàn giao phòng ' + d.hopDong.MaPhong, html`<div class="mb-2 text-secondary">Kiểm tra trước khi giao chìa khóa:</div>
      ${['Đã đối chiếu CCCD/hộ chiếu với hồ sơ', 'Đã kiểm kê thiết bị theo danh mục phòng', 'Đã chốt chỉ số điện nước đầu kỳ', 'Đã giao chìa khóa / thẻ từ'].map((t, i) => html`<label class="form-check"><input class="form-check-input" type="checkbox" name="c${i}" checked><span class="form-check-label">${t}</span></label>`)}
      <label class="form-label mt-2">Ghi chú bàn giao</label><input class="form-control" name="GhiChu" placeholder="vd: giao 2 chìa + 1 thẻ thang máy">`,
    'Bàn giao & kích hoạt', async (f) => { await api('hopdong.banGiao', { MaHopDong: id, GhiChu: f.GhiChu }, { silent: true }); return 'Hợp đồng đã hiệu lực, phòng chuyển Đã thuê'; }),
    giaHan: (d) => form('Gia hạn hợp đồng ' + id, html`<div class="row g-3">
      <div class="col-md-6"><label class="form-label">Bắt đầu kỳ mới</label><input class="form-control" disabled value="${fmt.date(new Date(Date.parse(d.hopDong.NgayKetThuc) + 864e5).toISOString().slice(0, 10))}"></div>
      <div class="col-md-6"><label class="form-label">Thời hạn gia hạn</label><select class="form-select" name="SoThang"><option value="6">6 tháng</option><option value="12" selected>12 tháng</option><option value="24">24 tháng</option></select></div>
      <div class="col-md-6"><label class="form-label">Giá thuê mới</label><input class="form-control text-end" name="GiaThue" value="${d.hopDong.GiaThue.toLocaleString('vi-VN')}"></div>
      <div class="col-md-6"><label class="form-label">Ngày hạn TT</label><input type="number" min="1" max="28" class="form-control" name="NgayHanTT" value="${d.hopDong.NgayHanTT}"></div>
      <div class="col-12 text-secondary small">Hệ thống tạo hợp đồng mới có <b>MaHopDongGoc = ${id}</b>, chuyển tiếp tiền cọc và người ở cùng.</div></div>`,
    'Tạo hợp đồng gia hạn', async (f) => { const n = await api('hopdong.giaHan', { MaHopDong: id, SoThang: +f.SoThang, GiaThue: num(f.GiaThue), NgayHanTT: +f.NgayHanTT }, { silent: true }); setTimeout(() => { location.hash = '#/hopdong/' + n.MaHopDong; }, 300); return 'Đã tạo hợp đồng gia hạn ' + n.MaHopDong; }),
    traPhong: () => form('Yêu cầu trả phòng', html`<div class="row g-3">
      <div class="col-md-6"><label class="form-label">Ngày trả phòng dự kiến</label><input type="date" class="form-control" name="NgayTraPhong" value="${todayIso()}"></div>
      <div class="col-md-6"><label class="form-label">Lý do</label><input class="form-control" name="LyDo" placeholder="vd: chuyển công tác"></div>
      <div class="col-12 text-secondary small">Hợp đồng chuyển <b>Chờ thanh lý</b>, phòng chuyển <b>Sắp trống</b>.</div></div>`,
    'Xác nhận', async (f) => { await api('hopdong.yeuCauTraPhong', { MaHopDong: id, ...f }, { silent: true }); return 'Đã ghi nhận yêu cầu trả phòng'; }),
    taoThanhLy: () => form('Lập hóa đơn thanh lý', html`<div class="mb-2 fw-bold">Chốt chỉ số khi trả phòng (bỏ trống nếu đã khóa sổ)</div><div class="row g-2 mb-3">
      <div class="col-6"><label class="form-label">Điện – chỉ số cuối (kWh)</label><input class="form-control text-end" name="Dien" inputmode="numeric"></div>
      <div class="col-6"><label class="form-label">Nước – chỉ số cuối (m³)</label><input class="form-control text-end" name="Nuoc" inputmode="numeric"></div></div>
      <div class="mb-2 fw-bold">Phí phát sinh (kiểm kê)</div><div class="row g-2">
      <div class="col-8"><input class="form-control" name="PS1" value="Phí vệ sinh trả phòng"></div><div class="col-4"><input class="form-control text-end" name="PS1T" value="200.000"></div>
      <div class="col-8"><input class="form-control" name="PS2" placeholder="vd: Thay ổ khóa hỏng"></div><div class="col-4"><input class="form-control text-end" name="PS2T" placeholder="0"></div></div>
      <div class="text-secondary small mt-2">Tiền cọc sẽ được <b>cấn trừ</b> tự động vào hóa đơn thanh lý; phần dư hoàn lại khi quyết toán.</div>`,
    'Lập hóa đơn thanh lý', async (f) => {
      const chot = [];
      if (f.Dien) chot.push({ MaDV: 'DV02', ChiSoCuoi: num(f.Dien) });
      if (f.Nuoc) chot.push({ MaDV: 'DV03', ChiSoCuoi: num(f.Nuoc) });
      const ps = [[f.PS1, f.PS1T], [f.PS2, f.PS2T]].filter(([a, b]) => a && num(b) > 0).map(([a, b]) => ({ DienGiai: a, SoTien: num(b) }));
      const r = await api('hoadon.taoThanhLy', { MaHopDong: id, ChiSoChot: chot, PhatSinh: ps }, { silent: true });
      return `Đã lập ${r.MaHoaDon} – tổng ${fmt.money(r.TongTien)}`;
    }),
    quyetToan: (d) => form('Quyết toán tiền cọc', html`<p>Tiền cọc đã thu: <b>${fmt.money(d.coc.DaThu)}</b>. Hệ thống ghi phiếu <b>Cấn trừ cọc</b> theo hóa đơn thanh lý và phiếu <b>Hoàn cọc</b> cho phần còn lại.</p>
      <div class="row g-2"><div class="col-6"><label class="form-label">Hình thức hoàn</label><select class="form-select" name="PhuongThuc"><option value="CHUYEN_KHOAN">Chuyển khoản</option><option value="TIEN_MAT">Tiền mặt</option></select></div>
      <div class="col-6"><label class="form-label">Số chứng từ</label><input class="form-control" name="SoChungTu"></div></div>`,
    'Quyết toán', async (f) => { const r = await api('hopdong.quyetToanCoc', { MaHopDong: id, ...f }, { silent: true }); return `Đã quyết toán: hoàn ${fmt.money(r.coc.DaHoan)}, cấn trừ ${fmt.money(r.coc.DaCanTru)}`; }),
    thanhLy: () => form('Thanh lý hợp đồng', html`<p class="text-secondary">Điều kiện (BR09): đã có hóa đơn thanh lý và công nợ = 0.</p>
      <label class="form-label">Trạng thái phòng sau thanh lý</label>
      <div class="form-selectgroup"><label class="form-selectgroup-item"><input type="radio" name="TrangThaiPhong" value="TRONG" class="form-selectgroup-input" checked><span class="form-selectgroup-label">Trống – cho thuê ngay</span></label>
      <label class="form-selectgroup-item"><input type="radio" name="TrangThaiPhong" value="DANG_SUA" class="form-selectgroup-input"><span class="form-selectgroup-label">Đang sửa</span></label></div>`,
    'Thanh lý', async (f) => { await api('hopdong.thanhLy', { MaHopDong: id, TrangThaiPhong: f.TrangThaiPhong }, { silent: true }); return 'Hợp đồng đã thanh lý'; }),
    huy: () => form('Hủy hợp đồng', html`<label class="form-label">Lý do hủy</label><input class="form-control" name="LyDo" placeholder="vd: khách đổi ý"><div class="small text-secondary mt-2">Tiền cọc đã thu (nếu có) sẽ được ghi phiếu hoàn cọc.</div>`,
      'Hủy hợp đồng', async (f) => { await api('hopdong.huy', { MaHopDong: id, LyDo: f.LyDo }, { silent: true }); return 'Đã hủy hợp đồng'; })
  };
  load();
}

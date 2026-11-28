// Form lập hợp đồng (UC01): chọn phòng trống, chọn/nhập khách, điều khoản; kiểm BR02 ở UX, BR01 ở backend.
import { api, apiList } from '../api.js';
import { html, setHTML, fmt, label, pageHeader, formData, setBusy, showFormError, toast, debounce, todayIso, addDaysIso, esc, img } from '../ui.js';
import { danhMuc, toaOptions } from '../data.js';

const addMonths = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };

export default async function ({ el, query, user }) {
  document.title = 'Lập hợp đồng · TroNest';
  const today = todayIso();
  setHTML(el, html`<div class="container-xl">${pageHeader('Lập hợp đồng thuê', html`<a href="#/hopdong" class="text-reset"><i class="ti ti-arrow-left"></i> Hợp đồng</a>`)}
  <form novalidate data-form><div class="row g-3">
    <div class="col-lg-8">
      <div data-err></div>
      <div class="card mb-3"><div class="card-header"><h3 class="card-title"><span class="badge bg-navy me-2">1</span>Chọn phòng</h3>
        <div class="card-actions"><select class="form-select form-select-sm" data-toa aria-label="Tòa"><option>Đang tải…</option></select></div></div>
        <div class="card-body"><div class="row g-2" data-rooms><div class="placeholder-glow">${[1, 2, 3].map(() => html`<span class="placeholder col-12 mb-2" style="height:56px"></span>`)}</div></div>
        <input type="hidden" name="MaPhong"></div></div>
      <div class="card mb-3"><div class="card-header"><h3 class="card-title"><span class="badge bg-navy me-2">2</span>Khách thuê</h3>
        <div class="card-actions"><label class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" data-newkh><span class="form-check-label">Khách mới</span></label></div></div>
        <div class="card-body">
          <div data-kh-old><label class="form-label required">Tìm khách đã có hồ sơ</label>
            <input class="form-control" list="kh-list" data-kh placeholder="Gõ tên, CCCD hoặc số điện thoại…" autocomplete="off"><datalist id="kh-list"></datalist>
            <input type="hidden" name="MaKT"><div class="form-hint" data-kh-hint>Chọn từ danh sách gợi ý.</div></div>
          <div class="row g-3 d-none" data-kh-new>
            <div class="col-md-6"><label class="form-label required">Họ tên</label><input class="form-control" data-k="HoTen"></div>
            <div class="col-md-3"><label class="form-label">Loại giấy tờ</label><select class="form-select" data-k="LoaiGiayTo"><option value="CCCD">CCCD</option><option value="HO_CHIEU">Hộ chiếu</option></select></div>
            <div class="col-md-3"><label class="form-label required">Số giấy tờ</label><input class="form-control" data-k="SoGiayTo"></div>
            <div class="col-md-4"><label class="form-label">Ngày sinh</label><input type="date" class="form-control" data-k="NgaySinh"></div>
            <div class="col-md-4"><label class="form-label">Giới tính</label><select class="form-select" data-k="GioiTinh"><option value="NAM">Nam</option><option value="NU">Nữ</option></select></div>
            <div class="col-md-4"><label class="form-label">Điện thoại</label><input class="form-control" data-k="SoDienThoai" inputmode="tel"></div>
          </div>
        </div></div>
      <div class="card mb-3"><div class="card-header"><h3 class="card-title"><span class="badge bg-navy me-2">3</span>Điều khoản</h3></div>
        <div class="card-body"><div class="row g-3">
          <div class="col-md-4"><label class="form-label required">Ngày bắt đầu</label><input type="date" class="form-control" name="NgayBatDau" value="${today}"><div class="form-hint" data-avail></div></div>
          <div class="col-md-4"><label class="form-label">Thời hạn</label><select class="form-select" data-term><option value="6">6 tháng</option><option value="12" selected>12 tháng</option><option value="24">24 tháng</option></select></div>
          <div class="col-md-4"><label class="form-label required">Ngày kết thúc</label><input type="date" class="form-control" name="NgayKetThuc"></div>
          <div class="col-md-4"><label class="form-label required">Giá thuê / tháng</label><div class="input-group"><input class="form-control text-end" name="GiaThue" inputmode="numeric"><span class="input-group-text">đ</span></div><div class="form-hint" data-gia-hint>Gợi ý theo giá niêm yết</div></div>
          <div class="col-md-4"><label class="form-label required">Tiền cọc</label><div class="input-group"><input class="form-control text-end" name="TienCoc" inputmode="numeric"><span class="input-group-text">đ</span></div>
            <div class="btn-group btn-group-sm mt-1"><button type="button" class="btn" data-coc="1">1 tháng</button><button type="button" class="btn" data-coc="2">2 tháng</button></div></div>
          <div class="col-md-4"><label class="form-label required">Ngày hạn thanh toán</label><input type="number" min="1" max="28" class="form-control" name="NgayHanTT" value="5"><div class="form-hint">Ngày 1–28 hằng tháng (BR02)</div></div>
          <div class="col-12"><label class="form-label">Ghi chú</label><textarea class="form-control" name="GhiChu" rows="2" placeholder="Điều khoản bổ sung…"></textarea></div>
        </div></div></div>
    </div>
    <div class="col-lg-4"><div class="card position-sticky" style="top:1rem">
      <div class="card-header"><h3 class="card-title">Tóm tắt</h3></div>
      <div data-sum-img></div>
      <div class="card-body" data-sum></div>
      <div class="card-body border-top"><div class="small text-secondary mb-2">Vòng đời hợp đồng</div>
        <ul class="steps steps-vertical steps-counter m-0">
          <li class="step-item active">Dự thảo <span class="text-secondary small">– KD lập</span></li><li class="step-item">Chờ bàn giao <span class="text-secondary small">– KT thu cọc</span></li>
          <li class="step-item">Hiệu lực <span class="text-secondary small">– QLTN bàn giao</span></li><li class="step-item">Chờ thanh lý</li><li class="step-item">Đã thanh lý</li></ul></div>
      <div class="card-footer"><button type="submit" class="btn btn-primary w-100" data-submit><i class="ti ti-device-floppy me-1"></i>Lưu dự thảo</button></div>
    </div></div>
  </div></form></div>`);

  const f = el.querySelector('[data-form]');
  const $ = (s) => el.querySelector(s);
  let rooms = [], room = null;
  const num = (v) => Number(String(v || '').replace(/\D/g, '')) || 0;
  const setMoney = (inp, v) => { inp.value = v ? Number(v).toLocaleString('vi-VN') : ''; };
  ['GiaThue', 'TienCoc'].forEach((n) => f[n].addEventListener('blur', () => setMoney(f[n], num(f[n].value))));
  const updEnd = () => { if (f.NgayBatDau.value) f.NgayKetThuc.value = addDaysIso(addMonths(f.NgayBatDau.value, +$('[data-term]').value), -1); summary(); };
  $('[data-term]').onchange = updEnd;
  f.NgayBatDau.onchange = () => { updEnd(); availHint(); };
  f.NgayKetThuc.onchange = summary;
  f.GiaThue.oninput = summary; f.TienCoc.oninput = summary; f.NgayHanTT.oninput = summary;
  el.querySelectorAll('[data-coc]').forEach((b) => { b.onclick = () => { setMoney(f.TienCoc, num(f.GiaThue.value) * +b.dataset.coc); summary(); }; });

  function availHint() {
    const h = $('[data-avail]');
    if (!room) { h.textContent = ''; return; }
    if (room.MaHopDongHienTai && f.NgayBatDau.value < room.BanTuNgay) {
      h.innerHTML = `<span class="text-warning"><i class="ti ti-alert-triangle"></i> Phòng còn HĐ ${esc(room.MaHopDongHienTai)}, trống từ ${fmt.date(room.BanTuNgay)} – có thể vi phạm BR01</span>`;
    } else h.textContent = room.MaHopDongHienTai ? `Phòng trống từ ${fmt.date(room.BanTuNgay)}` : 'Phòng đang trống';
  }

  function summary() {
    const s = $('[data-sum]');
    setHTML($('[data-sum-img]'), room ? img(room.AnhUrl, { w: 400, h: 225, alt: room.MaPhong }) : '');
    setHTML(s, html`<dl class="row small mb-0">
      <dt class="col-5">Phòng</dt><dd class="col-7 text-end">${room ? html`<b>${room.MaPhong}</b> · ${label('LOAI_PHONG', room.LoaiPhong)}` : '—'}</dd>
      <dt class="col-5">Khách</dt><dd class="col-7 text-end">${$('[data-newkh]').checked ? ($('[data-k=HoTen]').value || '—') + ' (mới)' : ($('[data-kh]').value || '—')}</dd>
      <dt class="col-5">Thời hạn</dt><dd class="col-7 text-end">${fmt.date(f.NgayBatDau.value)} – ${fmt.date(f.NgayKetThuc.value)}</dd>
      <dt class="col-5">Giá thuê</dt><dd class="col-7 text-end num">${fmt.money(num(f.GiaThue.value))}</dd>
      <dt class="col-5">Tiền cọc</dt><dd class="col-7 text-end num">${fmt.money(num(f.TienCoc.value))}</dd>
      <dt class="col-5">Hạn TT</dt><dd class="col-7 text-end">Ngày ${f.NgayHanTT.value || '—'} hằng tháng</dd>
      <dt class="col-5">Thu khi ký</dt><dd class="col-7 text-end num fw-bold text-navy">${fmt.money(num(f.TienCoc.value))}</dd></dl>`);
  }

  function drawRooms() {
    const box = $('[data-rooms]');
    if (!rooms.length) { setHTML(box, html`<div class="col-12 text-secondary">Không có phòng trống / sắp trống ở tòa này.</div>`); return; }
    setHTML(box, html`${rooms.map((r) => html`<div class="col-sm-6 col-md-4"><label class="form-selectgroup-item w-100">
      <input type="radio" name="_room" value="${r.MaPhong}" class="form-selectgroup-input" ${room && room.MaPhong === r.MaPhong ? 'checked' : ''}>
      <span class="form-selectgroup-label d-flex align-items-center p-2 text-start">
        <span class="me-2"><span class="status-dot-legend rs-${r.TrangThai}"></span></span>
        <span class="flex-fill"><b>${r.MaPhong}</b> <span class="text-secondary small">${label('LOAI_PHONG', r.LoaiPhong)} · ${r.DienTich}m²</span>
          <span class="d-block small num">${fmt.money(r.GiaNiemYet)}${r.TrangThai === 'SAP_TRONG' ? html` · <span class="text-warning">trống từ ${fmt.date(r.BanTuNgay)}</span>` : ''}</span></span></span></label></div>`)}`);
    box.querySelectorAll('input[name=_room]').forEach((i) => { i.onchange = () => pickRoom(i.value); });
  }
  function pickRoom(ma) {
    room = rooms.find((r) => r.MaPhong === ma) || null;
    f.MaPhong.value = room ? room.MaPhong : '';
    if (room) {
      setMoney(f.GiaThue, room.GiaNiemYet); setMoney(f.TienCoc, room.GiaNiemYet);
      $('[data-gia-hint]').textContent = 'Giá niêm yết ' + fmt.money(room.GiaNiemYet);
      if (room.BanTuNgay > today && !query.ngay) { f.NgayBatDau.value = room.BanTuNgay; updEnd(); }
    }
    availHint(); summary();
  }
  async function loadRooms(toa) {
    setHTML($('[data-rooms]'), html`<div class="placeholder-glow">${[1, 2, 3].map(() => html`<span class="placeholder col-12 mb-2" style="height:56px"></span>`)}</div>`);
    rooms = await api('hopdong.phongTrong', { MaToa: toa });
    rooms.sort((a, b) => (a.TrangThai === b.TrangThai ? (a.MaPhong < b.MaPhong ? -1 : 1) : a.TrangThai === 'TRONG' ? -1 : 1));
    drawRooms();
    if (query.phong && rooms.some((r) => r.MaPhong === query.phong)) pickRoom(query.phong);
  }

  const dm = await danhMuc();
  const toaInit = query.phong ? query.phong.split('-')[0] : (user.maToa || dm.toa[0].MaToa);
  $('[data-toa]').innerHTML = toaOptions(dm.toa, user, toaInit).replace('<option value="">Tất cả tòa</option>', '');
  $('[data-toa]').onchange = (e) => { room = null; f.MaPhong.value = ''; loadRooms(e.target.value); summary(); };
  loadRooms($('[data-toa]').value);
  if (query.ngay) f.NgayBatDau.value = query.ngay;
  updEnd();

  // khách thuê: gợi ý theo từ khóa (debounce + hủy request cũ)
  let ctl = null, found = [];
  const khInput = $('[data-kh]');
  const search = debounce(async () => {
    ctl?.abort(); ctl = new AbortController();
    try {
      const r = await apiList('khachthue', { q: khInput.value, pageSize: 10 }, { signal: ctl.signal, silent: true });
      found = r.data;
      setHTML($('#kh-list'), html`${found.map((k) => html`<option value="${k.MaKT} – ${k.HoTen}">${k.SoGiayTo}${k.MaPhong ? ' · đang thuê ' + k.MaPhong : ''}</option>`)}`);
    } catch { /* bỏ qua */ }
  }, 300);
  khInput.addEventListener('input', () => {
    const m = khInput.value.match(/^(KH\d+)/);
    f.MaKT.value = m ? m[1] : '';
    $('[data-kh-hint]').innerHTML = m ? '<span class="text-success"><i class="ti ti-check"></i> Đã chọn khách ' + esc(m[1]) + '</span>' : 'Chọn từ danh sách gợi ý.';
    if (!m) search();
    summary();
  });
  if (query.khach) {
    try { const k = await api('khachthue.get', { id: query.khach }, { silent: true }); khInput.value = `${k.MaKT} – ${k.HoTen}`; f.MaKT.value = k.MaKT; } catch { /* bỏ qua */ }
  }
  $('[data-newkh]').onchange = (e) => { $('[data-kh-old]').classList.toggle('d-none', e.target.checked); $('[data-kh-new]').classList.toggle('d-none', !e.target.checked); summary(); };
  $('[data-kh-new]').addEventListener('input', summary);
  summary();

  f.onsubmit = async (e) => {
    e.preventDefault();
    const d = formData(f);
    const errEl = $('[data-err]');
    const p = { MaPhong: d.MaPhong, NgayBatDau: d.NgayBatDau, NgayKetThuc: d.NgayKetThuc, GiaThue: num(d.GiaThue), TienCoc: num(d.TienCoc), NgayHanTT: d.NgayHanTT, GhiChu: d.GhiChu };
    if ($('[data-newkh]').checked) {
      p.KhachMoi = {};
      el.querySelectorAll('[data-k]').forEach((i) => { p.KhachMoi[i.dataset.k] = i.value.trim(); });
      if (!p.KhachMoi.HoTen || !p.KhachMoi.SoGiayTo) return showFormError(errEl, { message: 'Khách mới cần họ tên và số giấy tờ' });
    } else p.MaKT = d.MaKT;
    // kiểm tra nhanh phía client (BR02) – backend vẫn kiểm lại
    if (!p.MaPhong) return showFormError(errEl, { code: 'BR02_PHONG', message: 'Vui lòng chọn phòng' });
    if (!p.MaKT && !p.KhachMoi) return showFormError(errEl, { code: 'BR02_KHACH', message: 'Vui lòng chọn khách thuê' });
    if (!(p.GiaThue > 0)) return showFormError(errEl, { code: 'BR02_GIA', message: 'Giá thuê phải lớn hơn 0' });
    if (p.NgayKetThuc <= p.NgayBatDau) return showFormError(errEl, { code: 'BR02_NGAY', message: 'Ngày kết thúc phải sau ngày bắt đầu' });
    const n = Number(p.NgayHanTT);
    if (!(n >= 1 && n <= 28 && Number.isInteger(n))) return showFormError(errEl, { code: 'BR02_HAN_TT', message: 'Ngày hạn thanh toán phải từ 1 đến 28' });
    showFormError(errEl, null);
    const btn = $('[data-submit]');
    setBusy(btn, true, 'Đang lưu…');
    try {
      const r = await api('hopdong.create', p, { silent: true });
      toast('success', `Đã lưu dự thảo ${r.MaHopDong}`);
      location.hash = '#/hopdong/' + r.MaHopDong;
    } catch (err) {
      showFormError(errEl, err);
      setBusy(btn, false);
    }
  };
}

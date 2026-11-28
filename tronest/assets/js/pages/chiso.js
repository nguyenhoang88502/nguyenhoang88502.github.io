// Nhập chỉ số điện nước theo tòa (UC03, BR03): đầu kỳ tự điền từ kỳ trước, tự tính Q & tiền,
// tô vàng dòng bất thường (>150% TB 3 kỳ), tô đỏ dòng lỗi (cuối < đầu khi không thay công tơ). Dùng tốt trên điện thoại.
import { api } from '../api.js';
import { html, setHTML, block, fmt, pageHeader, skelTable, showFormError, setBusy, toast, todayIso, addMonthsKy, confirmDialog, emptyState } from '../ui.js';
import { danhMuc, toaOptions, setQuery } from '../data.js';

export default async function ({ el, query, user }) {
  document.title = 'Chỉ số điện nước · TroNest';
  const kyNow = todayIso().slice(0, 7);
  const canEdit = ['BGD', 'QLTN'].includes(user.vaiTro);
  setHTML(el, html`<div class="container-xl">${pageHeader('Nhập chỉ số điện nước theo tòa', 'Chốt sổ hằng tháng')}
    <div class="card mb-3"><div class="card-body"><div class="row g-2 align-items-end">
      <div class="col-7 col-md-3"><label class="form-label">Tòa nhà</label><select class="form-select" data-toa aria-label="Tòa"></select></div>
      <div class="col-5 col-md-3"><label class="form-label">Kỳ</label><select class="form-select" data-ky aria-label="Kỳ">${[0, -1, -2, -3].map((i) => { const k = addMonthsKy(kyNow, i); return html`<option value="${k}" ${k === (query.ky || kyNow) ? 'selected' : ''}>${fmt.ky(k)}</option>`; })}</select></div>
      <div class="col-md-6 small text-secondary" data-info></div>
    </div></div></div>
    <div data-err></div><div data-body></div></div>`);
  const $ = (s) => el.querySelector(s);
  const dm = await danhMuc();
  $('[data-toa]').innerHTML = toaOptions(dm.toa, user, query.toa || user.maToa || 'A').replace('<option value="">Tất cả tòa</option>', '');
  let data = null;

  const load = () => {
    setQuery({ toa: $('[data-toa]').value, ky: $('[data-ky]').value });
    showFormError($('[data-err]'), null);
    block($('[data-body]'), {
      skeleton: html`<div class="card">${skelTable(9, 20)}</div>`,
      load: () => api('chiso.goiY', { MaToa: $('[data-toa]').value, KyThang: $('[data-ky]').value }),
      isEmpty: (d) => !d.rows.length,
      empty: { img: 'house-searching', title: 'Tòa chưa có phòng' },
      render: (d) => { data = d; draw(); }
    });
  };
  $('[data-toa]').onchange = load;
  $('[data-ky]').onchange = load;

  function rowState(r) {
    const dau = Number(r.ChiSoDau), cuoi = r.ChiSoCuoi === '' || r.ChiSoCuoi == null ? null : Number(r.ChiSoCuoi);
    if (cuoi == null) return { q: null, tien: null, cls: '', msg: '' };
    if (isNaN(cuoi) || cuoi < 0) return { q: null, tien: null, cls: 'row-err', msg: 'Chỉ số không hợp lệ' };
    if (cuoi < dau && !r.LaThayCongTo) return { q: null, tien: null, cls: 'row-err', msg: 'Cuối < đầu – tick “Thay công tơ” nếu đã thay' };
    const q = r.LaThayCongTo && cuoi < dau ? cuoi : cuoi - dau;
    const warn = r.TB3Ky > 0 && q > 1.5 * r.TB3Ky;
    return { q, tien: q * r.DonGia, cls: warn ? 'row-warn' : '', msg: warn ? `Vượt 150% TB 3 kỳ (${fmt.num(r.TB3Ky, 1)})` : '' };
  }

  function draw() {
    const d = data;
    const locked = d.daKhoa || !canEdit;
    setHTML($('[data-info]'), html`<span class="me-3 text-nowrap"><i class="ti ti-bolt text-yellow"></i> Điện <b>${fmt.money(d.DonGia.DV02)}</b>/kWh</span>
      <span class="me-3 text-nowrap"><i class="ti ti-droplet text-azure"></i> Nước <b>${fmt.money(d.DonGia.DV03)}</b>/m³</span>
      <span class="me-2 text-nowrap"><span class="status-dot-legend" style="background:#fff4d6;border:1px solid #f0c36d"></span>bất thường</span>
      <span class="text-nowrap"><span class="status-dot-legend" style="background:#fde2e2;border:1px solid #e59a9a"></span>lỗi</span>`);
    setHTML($('[data-body]'), html`
      ${d.daKhoa ? html`<div class="alert alert-success d-flex align-items-center"><i class="ti ti-lock me-2"></i><div>Kỳ ${fmt.ky(d.KyThang)} của tòa ${d.MaToa} đã <b>khóa sổ</b>. Chỉ số đã xác nhận không thể sửa (BR03).</div>
        ${['BGD', 'KT'].includes(user.vaiTro) ? html`<a class="btn btn-sm btn-primary ms-auto" href="#/hoadon?ky=${d.KyThang}&toa=${d.MaToa}&tao=1"><i class="ti ti-file-invoice me-1"></i>Tạo hóa đơn kỳ này</a>` : ''}</div>` : ''}
      <div class="card"><div class="table-responsive"><table class="table table-vcenter card-table table-sm cs-table">
        <thead><tr><th>Phòng</th><th class="d-none d-md-table-cell">Khách</th><th>DV</th><th class="text-end">Đầu kỳ</th><th class="text-end">Cuối kỳ</th><th class="text-center" title="Thay công tơ">Thay<br class="d-sm-none"> CT</th>
          <th class="text-end">Q</th><th class="text-end d-none d-md-table-cell">TB 3 kỳ</th><th class="text-end d-none d-sm-table-cell">Thành tiền</th><th class="d-none d-lg-table-cell">Ghi chú</th></tr></thead>
        <tbody>${d.rows.map((r, i) => {
          const s = rowState(r), lk = locked || r.TrangThai === 'DA_XAC_NHAN' || !!r.MaHoaDon;
          return html`<tr class="${s.cls} ${lk ? 'row-locked' : ''}" data-i="${i}">
            ${r.MaDV === 'DV02' ? html`<td rowspan="2" class="fw-bold">${r.SoPhong}<div class="small text-secondary fw-normal">T${r.Tang}</div></td><td rowspan="2" class="d-none d-md-table-cell small text-truncate" style="max-width:140px">${r.TenKT || html`<span class="text-secondary">(trống)</span>`}</td>` : ''}
            <td>${r.MaDV === 'DV02' ? html`<i class="ti ti-bolt text-yellow" title="Điện"></i>` : html`<i class="ti ti-droplet text-azure" title="Nước"></i>`}</td>
            <td class="text-end num">${fmt.num(r.ChiSoDau)}</td>
            <td class="text-end"><input class="form-control form-control-sm" inputmode="numeric" data-cuoi value="${r.ChiSoCuoi === '' ? '' : r.ChiSoCuoi}" ${lk ? 'disabled' : ''} aria-label="Chỉ số cuối ${r.MaPhong} ${r.MaDV === 'DV02' ? 'điện' : 'nước'}"></td>
            <td class="text-center"><input type="checkbox" class="form-check-input" data-thay ${r.LaThayCongTo ? 'checked' : ''} ${lk ? 'disabled' : ''} aria-label="Thay công tơ"></td>
            <td class="text-end num fw-bold" data-q>${s.q == null ? '—' : fmt.num(s.q)}</td>
            <td class="text-end num text-secondary d-none d-md-table-cell">${r.TB3Ky ? fmt.num(r.TB3Ky, 1) : '—'}</td>
            <td class="text-end num d-none d-sm-table-cell" data-t>${s.tien == null ? '—' : fmt.money(s.tien)}</td>
            <td class="small d-none d-lg-table-cell" data-m>${s.msg ? html`<span class="${s.cls === 'row-err' ? 'text-danger' : 'text-warning'}">${s.msg}</span>` : r.MaHoaDon ? html`<span class="text-secondary">${r.MaHoaDon}</span>` : ''}</td></tr>`;
        })}</tbody></table></div>
        ${locked ? '' : html`<div class="card-footer cs-sticky-actions d-flex flex-wrap align-items-center gap-2">
          <span class="small text-secondary me-auto" data-stat></span>
          <button class="btn" data-save><i class="ti ti-device-floppy me-1"></i>Lưu nháp</button>
          <button class="btn btn-primary" data-lock><i class="ti ti-lock me-1"></i>Xác nhận khóa sổ</button></div>`}
      </div>`);
    if (!d.rows.length) setHTML($('[data-body]'), emptyState({}));
    bind();
    stat();
  }

  function stat() {
    const st = $('[data-stat]');
    if (!st) return;
    let filled = 0, warn = 0, err = 0;
    data.rows.forEach((r) => { if (r.ChiSoCuoi !== '' && r.ChiSoCuoi != null) filled++; const s = rowState(r); if (s.cls === 'row-warn') warn++; if (s.cls === 'row-err') err++; });
    setHTML(st, html`Đã nhập <b>${filled}</b>/${data.rows.length} · <span class="text-warning">${warn} bất thường</span> · <span class="text-danger">${err} lỗi</span>`);
  }

  function bind() {
    el.querySelectorAll('tr[data-i]').forEach((tr) => {
      const r = data.rows[+tr.dataset.i];
      const upd = () => {
        const s = rowState(r);
        tr.classList.remove('row-warn', 'row-err');
        if (s.cls) tr.classList.add(s.cls);
        tr.querySelector('[data-q]').textContent = s.q == null ? '—' : fmt.num(s.q);
        tr.querySelector('[data-t]').textContent = s.tien == null ? '—' : fmt.money(s.tien);
        const m = tr.querySelector('[data-m]');
        if (m) m.innerHTML = s.msg ? `<span class="${s.cls === 'row-err' ? 'text-danger' : 'text-warning'}">${s.msg}</span>` : '';
        stat();
      };
      const ci = tr.querySelector('[data-cuoi]'), th = tr.querySelector('[data-thay]');
      if (ci) ci.addEventListener('input', () => { const v = ci.value.replace(/[^\d]/g, ''); r.ChiSoCuoi = v === '' ? '' : Number(v); upd(); });
      if (th) th.addEventListener('change', () => { r.LaThayCongTo = th.checked; upd(); });
    });
    const payload = () => ({ MaToa: data.MaToa, KyThang: data.KyThang, rows: data.rows.filter((r) => r.ChiSoCuoi !== '' && r.ChiSoCuoi != null && r.TrangThai !== 'DA_XAC_NHAN').map((r) => ({ MaPhong: r.MaPhong, MaDV: r.MaDV, ChiSoDau: r.ChiSoDau, ChiSoCuoi: r.ChiSoCuoi, LaThayCongTo: !!r.LaThayCongTo })) });
    const hasErr = () => data.rows.some((r) => rowState(r).cls === 'row-err');
    const save = $('[data-save]'), lock = $('[data-lock]');
    if (save) save.onclick = async () => {
      if (hasErr()) return showFormError($('[data-err]'), { code: 'BR03_CHI_SO_GIAM', message: 'Còn dòng lỗi (tô đỏ). Sửa trước khi lưu.' });
      setBusy(save, true, 'Đang lưu…');
      try {
        const r = await api('chiso.nhapTheoToa', payload(), { silent: true });
        showFormError($('[data-err]'), null);
        toast(r.warnings.length ? 'warning' : 'success', `Đã lưu nháp ${r.saved} dòng${r.warnings.length ? ` · ${r.warnings.length} dòng tiêu thụ bất thường cần kiểm tra lại` : ''}`);
      } catch (e) { showFormError($('[data-err]'), e); }
      setBusy(save, false);
    };
    if (lock) lock.onclick = async () => {
      if (hasErr()) return showFormError($('[data-err]'), { code: 'BR03_CHI_SO_GIAM', message: 'Còn dòng lỗi (tô đỏ). Sửa trước khi khóa sổ.' });
      const warn = data.rows.filter((r) => rowState(r).cls === 'row-warn').length;
      if (!(await confirmDialog('Xác nhận khóa sổ', `Khóa sổ kỳ ${fmt.ky(data.KyThang)} tòa ${data.MaToa}? Sau khi khóa, chỉ số không thể sửa.${warn ? ` Có ${warn} dòng bất thường.` : ''}`, { okText: 'Khóa sổ' }))) return;
      setBusy(lock, true, 'Đang khóa sổ…');
      try {
        const r = await api('chiso.xacNhan', payload(), { silent: true });
        toast('success', `Đã khóa sổ ${r.confirmed} chỉ số`);
        load();
      } catch (e) { showFormError($('[data-err]'), e); setBusy(lock, false); }
    };
  }
  load();
}

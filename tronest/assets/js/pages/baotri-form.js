// Form gửi yêu cầu sửa chữa. Khách thuê chỉ thấy trường khai báo (loại sự cố, mô tả, mức độ, thiết bị).
import { api } from '../api.js';
import { html, setHTML, pageHeader, formData, setBusy, showFormError, toast, label, statusMap } from '../ui.js';

export default async function ({ el, query, user }) {
  document.title = 'Gửi yêu cầu sửa chữa · TroNest';
  const khach = user.vaiTro === 'KHACH';
  const suco = statusMap('SUCO'), muc = statusMap('MUC');
  const icons = { DIEN: 'bolt', NUOC: 'droplet', THIET_BI: 'air-conditioning', KHAC: 'dots' };
  setHTML(el, html`<div class="container-xl" style="max-width:760px">${pageHeader('Gửi yêu cầu sửa chữa', html`<a href="${khach ? '#/cong/baotri' : '#/baotri'}" class="text-reset"><i class="ti ti-arrow-left"></i> Quay lại</a>`)}
    <form class="card" novalidate data-f><div class="card-body">
      <div data-err></div>
      ${khach ? html`<div class="alert alert-info small py-2" data-room>Đang tải thông tin phòng…</div>`
        : html`<div class="mb-3"><label class="form-label required">Phòng</label><input class="form-control" name="MaPhong" value="${query.phong || ''}" placeholder="vd: A-301" required></div>`}
      <div class="mb-3"><label class="form-label required">Loại sự cố</label>
        <div class="form-selectgroup form-selectgroup-boxes d-flex flex-wrap">${Object.keys(suco).map((k, i) => html`<label class="form-selectgroup-item flex-fill">
          <input type="radio" name="LoaiSuCo" value="${k}" class="form-selectgroup-input" ${i === 0 ? 'checked' : ''}>
          <span class="form-selectgroup-label d-flex align-items-center p-2"><i class="ti ti-${icons[k]} me-2 fs-2"></i>${suco[k][0]}</span></label>`)}</div></div>
      <div class="mb-3" data-tb-wrap style="display:none"><label class="form-label">Thiết bị</label><select class="form-select" name="MaTB" data-tb><option value="">— Không chọn —</option></select></div>
      <div class="mb-3"><label class="form-label required">Mô tả sự cố</label><textarea class="form-control" name="MoTa" rows="4" placeholder="vd: Vòi sen phòng tắm rò rỉ nước liên tục từ tối qua" required></textarea>
        <div class="form-hint">Mô tả rõ vị trí, hiện tượng, thời điểm bắt đầu.</div></div>
      <div class="mb-3"><label class="form-label">Mức độ</label>
        <div class="form-selectgroup">${Object.keys(muc).map((k) => html`<label class="form-selectgroup-item"><input type="radio" name="MucUuTien" value="${k}" class="form-selectgroup-input" ${k === 'TRUNG_BINH' ? 'checked' : ''}><span class="form-selectgroup-label">${muc[k][0]}</span></label>`)}</div>
        <div class="form-hint">Hạn xử lý: Khẩn cấp 4 giờ · Cao 24 giờ · Trung bình 48 giờ · Thấp 72 giờ.</div></div>
    </div><div class="card-footer text-end"><button type="submit" class="btn btn-primary" data-submit><i class="ti ti-send me-1"></i>Gửi yêu cầu</button></div></form></div>`);
  const f = el.querySelector('[data-f]');
  let tbs = [];
  const loadTb = async (maPhong) => {
    try { const d = await api('thietbi.list', { filter: { MaPhong: maPhong }, pageSize: 20 }, { raw: true, silent: true }); tbs = d.data; }
    catch { tbs = []; }
    el.querySelector('[data-tb]').innerHTML = '<option value="">— Không chọn —</option>' + tbs.map((t) => `<option value="${t.MaTB}">${t.TenTB}</option>`).join('');
  };
  f.querySelectorAll('[name=LoaiSuCo]').forEach((r) => r.addEventListener('change', () => { el.querySelector('[data-tb-wrap]').style.display = f.LoaiSuCo.value === 'THIET_BI' && tbs.length ? '' : 'none'; }));
  if (khach) {
    try {
      const p = await api('portal.tongQuan', {}, { silent: true });
      setHTML(el.querySelector('[data-room]'), p.phong ? html`<i class="ti ti-home me-1"></i>Phòng <b>${p.phong.MaPhong}</b> · ${p.toa?.TenToa || ''}` : html`Bạn chưa có phòng đang thuê.`);
    } catch { /* bỏ qua */ }
  } else {
    if (query.phong) loadTb(query.phong);
    f.MaPhong.addEventListener('change', () => loadTb(f.MaPhong.value.trim().toUpperCase()));
  }
  f.onsubmit = async (e) => {
    e.preventDefault();
    const d = formData(f), err = el.querySelector('[data-err]');
    if (!khach) d.MaPhong = (d.MaPhong || '').toUpperCase();
    if (!khach && !d.MaPhong) return showFormError(err, { message: 'Vui lòng nhập phòng' });
    if (!d.MoTa || d.MoTa.length < 5) return showFormError(err, { message: 'Vui lòng mô tả sự cố (ít nhất 5 ký tự)' });
    const btn = el.querySelector('[data-submit]');
    setBusy(btn, true, 'Đang gửi…');
    try {
      const r = await api('baotri.create', d, { silent: true });
      toast('success', `Đã gửi yêu cầu ${r.MaYC}${r.canhBaoTrung ? ' · ' + r.canhBaoTrung : ''}`);
      location.hash = '#/baotri/' + r.MaYC;
    } catch (er) { showFormError(err, er); setBusy(btn, false); }
  };
  void label;
}

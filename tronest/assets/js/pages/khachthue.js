// Khách thuê: danh sách + hồ sơ (hợp đồng, người ở cùng, công nợ).
import { api } from '../api.js';
import { html, setHTML, block, fmt, badge, label, pageHeader, skelCard, emptyState, modal, formData, setBusy, showFormError, toast } from '../ui.js';
import { listView } from '../listview.js';

export default async function ({ el, params, query, user }) {
  if (params.id) return profile(el, params.id, user);
  document.title = 'Khách thuê · TroNest';
  const canAdd = ['BGD', 'KD', 'QLTN'].includes(user.vaiTro);
  setHTML(el, html`<div class="container-xl">${pageHeader('Khách thuê', 'Hồ sơ khách', canAdd ? html`<button class="btn btn-primary" data-add><i class="ti ti-user-plus me-1"></i>Thêm khách</button>` : '')}<div data-list></div></div>`);
  const lv = listView({
    el: el.querySelector('[data-list]'), entity: 'khachthue', query, search: 'Tìm tên, CCCD, SĐT, phòng…',
    head: ['Mã', 'Họ tên', 'Giấy tờ', 'Điện thoại', 'Phòng hiện tại', 'Quốc tịch', 'Tài khoản'],
    empty: { img: 'house-searching' },
    row: (k) => html`<tr class="clickable" onclick="location.hash='#/khachthue/${k.MaKT}'">
      <td class="text-secondary">${k.MaKT}</td>
      <td><div class="d-flex align-items-center"><span class="avatar avatar-sm me-2 bg-${k.GioiTinh === 'NU' ? 'pink' : 'blue'}-lt">${k.HoTen.split(' ').slice(-1)[0][0]}</span><a href="#/khachthue/${k.MaKT}">${k.HoTen}</a></div></td>
      <td class="small">${k.LoaiGiayTo === 'CCCD' ? 'CCCD' : 'Hộ chiếu'} ${k.SoGiayTo}</td><td>${k.SoDienThoai}</td>
      <td>${k.MaPhong ? html`<a href="#/phong/${k.MaPhong}" onclick="event.stopPropagation()">${k.MaPhong}</a>${k.OCung ? html` <span class="badge bg-secondary-lt">ở cùng</span>` : ''}` : html`<span class="text-secondary">—</span>`}</td>
      <td>${k.QuocTich}</td><td>${k.CoTaiKhoan ? html`<span class="badge bg-green-lt">${k.TenDangNhap}</span>` : html`<span class="text-secondary small">—</span>`}</td></tr>`
  });
  el.querySelector('[data-add]')?.addEventListener('click', () => khachModal(() => lv.reload()));
  return () => lv.destroy();
}

export function khachModal(onSaved) {
  const m = modal({
    title: 'Thêm khách thuê', size: 'lg',
    body: html`<form data-f><div data-err></div><div class="row g-3">
      <div class="col-md-6"><label class="form-label required">Họ tên</label><input name="HoTen" class="form-control" required></div>
      <div class="col-md-3"><label class="form-label">Ngày sinh</label><input name="NgaySinh" type="date" class="form-control"></div>
      <div class="col-md-3"><label class="form-label">Giới tính</label><select name="GioiTinh" class="form-select"><option value="NAM">Nam</option><option value="NU">Nữ</option><option value="KHAC">Khác</option></select></div>
      <div class="col-md-3"><label class="form-label">Loại giấy tờ</label><select name="LoaiGiayTo" class="form-select"><option value="CCCD">CCCD</option><option value="HO_CHIEU">Hộ chiếu</option></select></div>
      <div class="col-md-5"><label class="form-label required">Số giấy tờ</label><input name="SoGiayTo" class="form-control" required></div>
      <div class="col-md-4"><label class="form-label">Quốc tịch</label><input name="QuocTich" class="form-control" value="Việt Nam"></div>
      <div class="col-md-4"><label class="form-label">Điện thoại</label><input name="SoDienThoai" class="form-control" inputmode="tel"></div>
      <div class="col-md-8"><label class="form-label">Email</label><input name="Email" type="email" class="form-control"></div>
      <div class="col-12"><label class="form-label">Địa chỉ thường trú</label><input name="DiaChiThuongTru" class="form-control"></div>
      <div class="col-md-6"><label class="form-label">Tên đăng nhập cổng khách (tùy chọn)</label><input name="TenDangNhap" class="form-control"></div>
      <div class="col-md-6"><label class="form-label">Mật khẩu</label><input name="MatKhau" type="password" class="form-control" autocomplete="new-password"></div>
    </div></form>`,
    footer: html`<button class="btn btn-link link-secondary" data-bs-dismiss="modal">Hủy</button><button class="btn btn-primary" data-save><i class="ti ti-device-floppy me-1"></i>Lưu</button>`
  });
  m.el.querySelector('[data-save]').onclick = async (e) => {
    const d = formData(m.el.querySelector('[data-f]'));
    if (!d.HoTen || !d.SoGiayTo) return showFormError(m.el.querySelector('[data-err]'), { message: 'Vui lòng nhập họ tên và số giấy tờ' });
    setBusy(e.currentTarget, true);
    try { const r = await api('khachthue.create', d, { silent: true }); toast('success', 'Đã thêm khách ' + r.HoTen); m.close(); onSaved?.(r); }
    catch (err) { showFormError(m.el.querySelector('[data-err]'), err); setBusy(e.currentTarget, false); }
  };
}

function profile(el, id, user) {
  document.title = 'Hồ sơ khách thuê · TroNest';
  setHTML(el, html`<div class="container-xl">${pageHeader('Hồ sơ khách thuê', html`<a href="#/khachthue" class="text-reset"><i class="ti ti-arrow-left"></i> Khách thuê</a>`)}<div data-body></div></div>`);
  block(el.querySelector('[data-body]'), {
    skeleton: html`<div class="row g-3"><div class="col-lg-4">${skelCard(8)}</div><div class="col-lg-8">${skelCard(6)}${skelCard(3)}</div></div>`,
    load: () => api('khachthue.get', { id }),
    render: (d) => {
      const k = d.khach;
      return html`<div class="row g-3">
      <div class="col-lg-4"><div class="card"><div class="card-body text-center">
        <span class="avatar avatar-xl mb-3 bg-${k.GioiTinh === 'NU' ? 'pink' : 'blue'}-lt">${k.HoTen.split(' ').slice(-1)[0][0]}</span>
        <h3 class="m-0 mb-1">${k.HoTen}</h3><div class="text-secondary">${k.MaKT}${k.MaPhong ? ' · phòng ' + k.MaPhong : ''}</div>
        <div class="mt-3">${d.congNo > 0 ? html`<span class="badge bg-red-lt">Còn nợ ${fmt.money(d.congNo)}</span>` : html`<span class="badge bg-green-lt">Không có công nợ</span>`}</div></div>
        <div class="card-body border-top"><dl class="row small mb-0">
          <dt class="col-5">Ngày sinh</dt><dd class="col-7">${fmt.date(k.NgaySinh)}</dd>
          <dt class="col-5">Giới tính</dt><dd class="col-7">${{ NAM: 'Nam', NU: 'Nữ', KHAC: 'Khác' }[k.GioiTinh] || '—'}</dd>
          <dt class="col-5">${k.LoaiGiayTo === 'CCCD' ? 'CCCD' : 'Hộ chiếu'}</dt><dd class="col-7">${k.SoGiayTo}</dd>
          <dt class="col-5">Quốc tịch</dt><dd class="col-7">${k.QuocTich}</dd>
          <dt class="col-5">Điện thoại</dt><dd class="col-7">${k.SoDienThoai || '—'}</dd>
          <dt class="col-5">Email</dt><dd class="col-7 text-break">${k.Email || '—'}</dd>
          <dt class="col-5">Thường trú</dt><dd class="col-7">${k.DiaChiThuongTru || '—'}</dd>
          <dt class="col-5">Cổng khách</dt><dd class="col-7">${k.TenDangNhap || 'Chưa cấp'}</dd></dl></div></div></div>
      <div class="col-lg-8">
        <div class="card mb-3"><div class="card-header"><h3 class="card-title">Hợp đồng</h3>
          ${['BGD', 'KD'].includes(user.vaiTro) ? html`<div class="card-actions"><a class="btn btn-sm btn-primary" href="#/hopdong/moi?khach=${k.MaKT}"><i class="ti ti-file-plus me-1"></i>Lập HĐ cho khách</a></div>` : ''}</div>
          ${d.hopDong.length ? html`<div class="table-responsive"><table class="table card-table table-vcenter table-sm"><thead><tr><th>Mã HĐ</th><th>Phòng</th><th>Thời hạn</th><th class="text-end">Giá thuê</th><th>Trạng thái</th></tr></thead><tbody>
            ${d.hopDong.map((h) => html`<tr class="clickable" onclick="location.hash='#/hopdong/${h.MaHopDong}'"><td><a href="#/hopdong/${h.MaHopDong}">${h.MaHopDong}</a></td><td>${h.MaPhong}</td><td class="small">${fmt.date(h.NgayBatDau)} – ${fmt.date(h.NgayKetThuc)}</td><td class="text-end num">${fmt.money(h.GiaThue)}</td><td>${badge('HD', h.TrangThai)}</td></tr>`)}</tbody></table></div>`
            : html`<div class="card-body">${emptyState({ img: 'contract', title: 'Chưa có hợp đồng đứng tên' })}</div>`}</div>
        <div class="card"><div class="card-header"><h3 class="card-title">Người ở cùng</h3></div>
          ${d.nguoiOCung.length || d.laNguoiOCungCua.length ? html`<div class="list-group list-group-flush">
            ${d.nguoiOCung.map((n) => html`<a class="list-group-item list-group-item-action" href="#/khachthue/${n.MaKT}"><b>${n.HoTen}</b> · ${n.QuanHe}<div class="small text-secondary">HĐ ${n.MaHopDong} · từ ${fmt.date(n.NgayVao)}${n.NgayRa ? ' đến ' + fmt.date(n.NgayRa) : ''}</div></a>`)}
            ${d.laNguoiOCungCua.map((n) => html`<a class="list-group-item list-group-item-action" href="#/khachthue/${n.MaKT}">Ở cùng <b>${n.TenKT}</b> (${n.QuanHe}) · phòng ${n.MaPhong}<div class="small text-secondary">HĐ ${n.MaHopDong}</div></a>`)}</div>`
            : html`<div class="card-body">${emptyState({ img: 'no-data', title: 'Không có người ở cùng' })}</div>`}</div>
      </div></div>`;
    }
  });
  void label;
}

// Cài đặt (BGD): đơn giá dịch vụ có lịch sử (BR06), nhân viên & phân quyền, nhật ký thao tác (BR10).
import { api, apiList } from '../api.js';
import { html, setHTML, block, fmt, badge, label, pageHeader, skelCard, modal, formData, setBusy, showFormError, toast, todayIso, addDaysIso } from '../ui.js';
import { listView } from '../listview.js';
import { clearDanhMuc } from '../data.js';

const TABS = [['dongia', 'currency-dong', 'Đơn giá dịch vụ'], ['nhanvien', 'users-group', 'Nhân viên & phân quyền'], ['nhatky', 'history', 'Nhật ký thao tác']];

export default async function ({ el, params, query }) {
  const tab = params.tab || 'dongia';
  document.title = 'Cài đặt · TroNest';
  setHTML(el, html`<div class="container-xl">${pageHeader('Cài đặt hệ thống', 'Ban giám đốc')}
    <div class="card"><div class="card-header"><ul class="nav nav-tabs card-header-tabs">${TABS.map(([k, ic, t]) => html`<li class="nav-item"><a class="nav-link ${k === tab ? 'active' : ''}" href="#/caidat/${k}"><i class="ti ti-${ic} me-2"></i>${t}</a></li>`)}</ul></div>
    <div class="card-body" data-tab></div></div></div>`);
  const box = el.querySelector('[data-tab]');
  if (tab === 'dongia') return donGia(box);
  if (tab === 'nhanvien') return nhanVien(box, query);
  return nhatKy(box, query);
}

function donGia(box) {
  const load = () => block(box, {
    skeleton: skelCard(8),
    load: async () => { const [dv, dg] = await Promise.all([apiList('dichvu', { pageSize: 50 }), apiList('dongia', { pageSize: 200 })]); return { dv: dv.data, dg: dg.data }; },
    render: ({ dv, dg }) => html`<div class="row g-3">
      <div class="col-lg-6"><h3>Dịch vụ & đơn giá hiện hành</h3><div class="table-responsive"><table class="table table-vcenter"><thead><tr><th>Mã</th><th>Dịch vụ</th><th>Loại</th><th class="text-end">Đơn giá hiện tại</th><th></th></tr></thead>
        <tbody>${dv.map((d) => html`<tr><td class="text-secondary">${d.MaDV}</td><td>${d.TenDV} <span class="text-secondary small">/${d.DonViTinh}</span></td><td><span class="badge bg-secondary-lt">${d.LoaiDV}</span></td>
          <td class="text-end num">${['THEO_CHI_SO', 'CO_DINH'].includes(d.LoaiDV) ? fmt.money(d.DonGiaHienTai) : html`<span class="text-secondary small">${d.LoaiDV === 'TIEN_PHONG' ? 'theo hợp đồng' : 'theo phát sinh'}</span>`}</td>
          <td class="text-end">${['THEO_CHI_SO', 'CO_DINH'].includes(d.LoaiDV) ? html`<button class="btn btn-sm btn-outline-primary" data-doi="${d.MaDV}" data-ten="${d.TenDV}" data-gia="${d.DonGiaHienTai}">Đổi giá</button>` : ''}</td></tr>`)}</tbody></table></div></div>
      <div class="col-lg-6"><h3>Lịch sử đơn giá</h3><div class="table-responsive" style="max-height:480px"><table class="table table-sm table-vcenter"><thead><tr><th>#</th><th>Dịch vụ</th><th class="text-end">Đơn giá</th><th>Hiệu lực</th><th>Duyệt</th></tr></thead>
        <tbody>${dg.map((d) => html`<tr class="${d.NgayHetHieuLuc ? 'text-secondary' : ''}"><td>${d.MaDonGia}</td><td>${d.TenDV}</td><td class="text-end num">${fmt.money(d.DonGia)}</td>
          <td class="small">${fmt.date(d.NgayHieuLuc)} → ${d.NgayHetHieuLuc ? fmt.date(d.NgayHetHieuLuc) : html`<span class="badge bg-green-lt">đang áp dụng</span>`}</td><td class="small">${d.TenNVDuyet || d.MaNVDuyet}</td></tr>`)}</tbody></table></div>
        <div class="small text-secondary mt-2"><i class="ti ti-info-circle"></i> BR06: đổi giá = thêm dòng mới, đóng ngày hết hiệu lực dòng cũ; khoảng hiệu lực không chồng nhau; chỉ BGD duyệt.</div></div></div>`
  });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-doi]');
    if (!b) return;
    const m = modal({
      title: 'Đổi giá – ' + b.dataset.ten, body: html`<form data-f><div data-err></div><div class="row g-3">
        <div class="col-6"><label class="form-label">Giá hiện tại</label><input class="form-control" disabled value="${fmt.money(+b.dataset.gia)}"></div>
        <div class="col-6"><label class="form-label required">Giá mới</label><input class="form-control text-end" name="DonGia" inputmode="numeric"></div>
        <div class="col-12"><label class="form-label required">Ngày hiệu lực</label><input type="date" class="form-control" name="NgayHieuLuc" value="${addDaysIso(todayIso(), 1)}"></div></div></form>`,
      footer: html`<button class="btn btn-link link-secondary" data-bs-dismiss="modal">Đóng</button><button class="btn btn-primary" data-ok>Duyệt đổi giá</button>`
    });
    m.el.querySelector('[data-ok]').onclick = async (ev) => {
      const btn = ev.currentTarget, f = formData(m.el.querySelector('[data-f]'));
      setBusy(btn, true);
      try { await api('dongia.doiGia', { MaDV: b.dataset.doi, DonGia: Number(String(f.DonGia).replace(/\D/g, '')), NgayHieuLuc: f.NgayHieuLuc }, { silent: true }); clearDanhMuc(); m.close(); toast('success', 'Đã thêm đơn giá mới'); load(); }
      catch (er) { showFormError(m.el.querySelector('[data-err]'), er); setBusy(btn, false); }
    };
  });
  load();
}

function nhanVien(box, query) {
  setHTML(box, html`<div class="d-flex mb-3"><button class="btn btn-primary ms-auto" data-add><i class="ti ti-user-plus me-1"></i>Thêm nhân viên</button></div><div data-l></div>`);
  const lv = listView({
    el: box.querySelector('[data-l]'), entity: 'nhanvien', query, search: 'Tìm tên, tài khoản…',
    filters: html`<select class="form-select w-auto" data-filter="vt" aria-label="Vai trò"><option value="">Mọi vai trò</option>${['BGD', 'QLTN', 'KD', 'KT', 'KTV'].map((k) => html`<option value="${k}">${label('ROLE', k)}</option>`)}</select>`,
    getFilter: (r) => ({ VaiTro: r.querySelector('[data-filter=vt]').value }),
    head: ['Mã', 'Họ tên', 'Vai trò', 'Tòa', 'Tài khoản', 'Điện thoại', 'Email', 'Trạng thái', ''],
    row: (n) => html`<tr><td class="text-secondary">${n.MaNV}</td><td>${n.HoTen}</td><td>${badge('ROLE', n.VaiTro)}</td><td>${n.MaToa || html`<span class="text-secondary">Toàn chuỗi</span>`}</td>
      <td><code>${n.TenDangNhap}</code></td><td>${n.SoDienThoai}</td><td class="small">${n.Email}</td><td>${badge('NV', n.TrangThai)}</td>
      <td class="text-end"><button class="btn btn-sm" data-edit='${JSON.stringify({ MaNV: n.MaNV, HoTen: n.HoTen, VaiTro: n.VaiTro, MaToa: n.MaToa, TrangThai: n.TrangThai })}'>Sửa</button></td></tr>`
  });
  const open = (n) => {
    const m = modal({
      title: n ? 'Phân quyền – ' + n.HoTen : 'Thêm nhân viên', body: html`<form data-f><div data-err></div><div class="row g-3">
        ${n ? '' : html`<div class="col-md-6"><label class="form-label required">Họ tên</label><input class="form-control" name="HoTen"></div>
          <div class="col-md-6"><label class="form-label">Điện thoại</label><input class="form-control" name="SoDienThoai"></div>
          <div class="col-md-6"><label class="form-label required">Tên đăng nhập</label><input class="form-control" name="TenDangNhap"></div>
          <div class="col-md-6"><label class="form-label required">Mật khẩu</label><input class="form-control" type="password" name="MatKhau" autocomplete="new-password"></div>`}
        <div class="col-md-4"><label class="form-label">Vai trò</label><select class="form-select" name="VaiTro">${['BGD', 'QLTN', 'KD', 'KT', 'KTV'].map((k) => html`<option value="${k}" ${n && n.VaiTro === k ? 'selected' : ''}>${label('ROLE', k)}</option>`)}</select></div>
        <div class="col-md-4"><label class="form-label">Tòa phụ trách</label><select class="form-select" name="MaToa"><option value="">Toàn chuỗi</option>${['A', 'B', 'C', 'D'].map((t) => html`<option value="${t}" ${n && n.MaToa === t ? 'selected' : ''}>Tòa ${t}</option>`)}</select></div>
        <div class="col-md-4"><label class="form-label">Trạng thái</label><select class="form-select" name="TrangThai"><option value="DANG_LAM">Đang làm</option><option value="NGHI_VIEC" ${n && n.TrangThai === 'NGHI_VIEC' ? 'selected' : ''}>Nghỉ việc</option></select></div>
        <div class="col-12 small text-secondary">QLTN và KTV chỉ thấy dữ liệu tòa phụ trách; BGD, KT thấy toàn chuỗi.</div></div></form>`,
      footer: html`<button class="btn btn-link link-secondary" data-bs-dismiss="modal">Đóng</button><button class="btn btn-primary" data-ok>Lưu</button>`
    });
    m.el.querySelector('[data-ok]').onclick = async (ev) => {
      const btn = ev.currentTarget, f = formData(m.el.querySelector('[data-f]'));
      setBusy(btn, true);
      try { await api(n ? 'nhanvien.update' : 'nhanvien.create', n ? { id: n.MaNV, ...f } : f, { silent: true }); m.close(); toast('success', 'Đã lưu nhân viên'); lv.reload(); }
      catch (er) { showFormError(m.el.querySelector('[data-err]'), er); setBusy(btn, false); }
    };
  };
  box.querySelector('[data-add]').onclick = () => open(null);
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-edit]'); if (b) open(JSON.parse(b.dataset.edit)); });
  return () => lv.destroy();
}

function nhatKy(box, query) {
  const lv = listView({
    el: box, entity: 'nhatky', query, search: 'Tìm người dùng, hành động, bảng, mã bản ghi…',
    filters: html`<select class="form-select w-auto" data-filter="bang" aria-label="Bảng"><option value="">Mọi bảng</option>${['HOP_DONG', 'HOA_DON', 'PHIEU_THU', 'CHI_SO_DIEN_NUOC', 'YEU_CAU_BAO_TRI', 'DON_GIA', 'PHONG', 'KHACH_THUE', 'NHAN_VIEN'].map((b) => html`<option>${b}</option>`)}</select>`,
    getFilter: (r) => ({ Bang: r.querySelector('[data-filter=bang]').value }),
    head: ['#', 'Thời điểm', 'Người thực hiện', 'Hành động', 'Bảng', 'Mã bản ghi', 'Nội dung'],
    empty: { img: 'no-data', title: 'Chưa có nhật ký' },
    row: (n) => html`<tr><td class="text-secondary">${n.MaNK}</td><td class="small text-nowrap">${fmt.dateTime(n.ThoiDiem)}</td><td>${n.TenNguoiDung}<div class="small text-secondary">${n.MaNguoiDung}</div></td>
      <td><code class="small">${n.HanhDong}</code></td><td><span class="badge bg-secondary-lt">${n.Bang}</span></td><td>${n.MaBanGhi}</td><td class="small text-secondary text-break" style="max-width:320px">${n.NoiDung}</td></tr>`
  });
  return () => lv.destroy();
}

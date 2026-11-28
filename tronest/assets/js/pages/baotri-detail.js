// Chi tiết phiếu bảo trì: QLTN phân công / nghiệm thu đóng (hoặc trả về); KTV nhận xử lý, cập nhật chi phí, báo hoàn thành (BR08).
import { api } from '../api.js';
import { html, setHTML, block, fmt, badge, label, pageHeader, skelCard, setBusy, showFormError, toast, slaChip } from '../ui.js';
import { refreshBell } from '../layout.js';

const FLOW = ['MOI', 'DA_NHAN', 'DANG_XU_LY', 'HOAN_THANH', 'DONG'];

export default async function ({ el, params, user }) {
  const id = params.id;
  document.title = `Phiếu ${id} · TroNest`;
  const r = user.vaiTro;
  const back = r === 'KHACH' ? '#/cong/baotri' : '#/baotri';
  setHTML(el, html`<div class="container-xl" style="max-width:1100px"><div data-head>${pageHeader(id, html`<a href="${back}" class="text-reset"><i class="ti ti-arrow-left"></i> Quay lại</a>`)}</div><div data-body></div></div>`);
  const load = () => block(el.querySelector('[data-body]'), {
    skeleton: html`<div class="row g-3"><div class="col-lg-7">${skelCard(7)}</div><div class="col-lg-5">${skelCard(5)}</div></div>`,
    load: () => api('baotri.get', { id }),
    render: (d) => { render(d); }
  });

  function render(d) {
    const y = d.yeuCau, idx = FLOW.indexOf(y.TrangThai), open = idx >= 0 && idx <= 2;
    setHTML(el.querySelector('[data-head]'), pageHeader(html`${id} ${badge('YC', y.TrangThai, 'ms-2 align-middle')}`, html`<a href="${back}" class="text-reset"><i class="ti ti-arrow-left"></i> Quay lại</a>`));
    const mineKTV = r === 'KTV' && y.MaKTV === user.id;
    let actions = '';
    if (['QLTN', 'BGD'].includes(r) && ['MOI', 'DA_NHAN', 'DANG_XU_LY'].includes(y.TrangThai)) {
      actions = html`<div class="card mb-3"><div class="card-header"><h3 class="card-title"><i class="ti ti-user-check me-1"></i>Phân công kỹ thuật viên</h3></div><div class="card-body">
        <div data-err1></div><div class="row g-2 align-items-end">
        <div class="col-md-6"><label class="form-label">Kỹ thuật viên</label><select class="form-select" data-ktv><option value="">— Chọn KTV —</option>${d.ktv.map((k) => html`<option value="${k.MaNV}" ${k.MaNV === y.MaKTV ? 'selected' : ''}>${k.HoTen} (tòa ${k.MaToa || 'chung'})</option>`)}</select></div>
        <div class="col-md-3"><label class="form-label">Ưu tiên</label><select class="form-select" data-muc>${['THAP', 'TRUNG_BINH', 'CAO', 'KHAN_CAP'].map((k) => html`<option value="${k}" ${k === y.MucUuTien ? 'selected' : ''}>${label('MUC', k)}</option>`)}</select></div>
        <div class="col-md-3"><button class="btn btn-primary w-100" data-assign>${y.MaKTV ? 'Đổi KTV' : 'Phân công'}</button></div></div>
        ${y.MaYCTrung && y.TrangThai === 'MOI' && r === 'QLTN' ? html`<div class="mt-2 small">Phiếu này trùng <a href="#/baotri/${y.MaYCTrung}">${y.MaYCTrung}</a>. <a href="#" data-close-dup>Đóng phiếu trùng</a></div>` : ''}</div></div>`;
    }
    if ((mineKTV || ['QLTN', 'BGD'].includes(r)) && ['DA_NHAN', 'DANG_XU_LY'].includes(y.TrangThai)) {
      actions = html`${actions}<div class="card mb-3"><div class="card-header"><h3 class="card-title"><i class="ti ti-tool me-1"></i>Xử lý của kỹ thuật viên</h3></div><div class="card-body">
        <div data-err2></div><div class="row g-2">
        <div class="col-md-4"><label class="form-label">Chi phí (đ)</label><input class="form-control text-end" data-cp inputmode="numeric" value="${y.ChiPhi ? y.ChiPhi.toLocaleString('vi-VN') : ''}" placeholder="0"></div>
        <div class="col-md-8"><label class="form-label">Kết quả xử lý</label><input class="form-control" data-kq value="${y.KetQua || ''}" placeholder="vd: Đã thay ron vòi sen"></div></div>
        <div class="d-flex flex-wrap gap-2 mt-3">${y.TrangThai === 'DA_NHAN' ? html`<button class="btn btn-warning" data-st="DANG_XU_LY"><i class="ti ti-player-play me-1"></i>Bắt đầu xử lý</button>` : ''}
          <button class="btn" data-st="${y.TrangThai}"><i class="ti ti-device-floppy me-1"></i>Lưu</button>
          ${y.TrangThai === 'DANG_XU_LY' ? html`<button class="btn btn-success ms-auto" data-st="HOAN_THANH"><i class="ti ti-check me-1"></i>Báo hoàn thành</button>` : ''}</div></div></div>`;
    }
    if (r === 'QLTN' && y.TrangThai === 'HOAN_THANH') {
      actions = html`${actions}<div class="card mb-3 border-success"><div class="card-status-top bg-success"></div><div class="card-header"><h3 class="card-title"><i class="ti ti-clipboard-check me-1"></i>Nghiệm thu</h3></div><div class="card-body">
        <div data-err3></div><label class="form-label">Ghi chú nghiệm thu</label><input class="form-control mb-3" data-nt placeholder="vd: Đã kiểm tra cùng khách, hoạt động tốt">
        <div class="d-flex gap-2"><button class="btn btn-success" data-close="1"><i class="ti ti-circle-check me-1"></i>Nghiệm thu & đóng phiếu</button>
        <button class="btn btn-outline-danger" data-close="0"><i class="ti ti-arrow-back-up me-1"></i>Trả về xử lý lại</button></div></div></div>`;
    }
    setHTML(el.querySelector('[data-body]'), html`<div class="card mb-3"><div class="card-body"><ul class="steps steps-green steps-counter my-1">
      ${FLOW.map((s, i) => html`<li class="step-item ${i === idx ? 'active' : ''}">${label('YC', s)}</li>`)}</ul></div></div>
      <div class="row g-3"><div class="col-lg-7">${actions}
        <div class="card"><div class="card-body">
          <div class="d-flex align-items-center mb-2 gap-2"><h3 class="m-0 me-auto">Phòng ${y.MaPhong}</h3>${badge('MUC', y.MucUuTien)}${badge('SUCO', y.LoaiSuCo)}</div>
          <p class="fs-3 mb-3">${y.MoTa}</p>
          ${y.MaYCTrung ? html`<div class="alert alert-warning py-2 small">Có thể trùng với phiếu <a href="#/baotri/${y.MaYCTrung}">${y.MaYCTrung}</a></div>` : ''}
          <dl class="row small mb-0">
            <dt class="col-5">Người báo</dt><dd class="col-7">${y.TenNguoiBao || '—'}${y.MaKTBao ? ' (khách)' : ' (nhân viên)'}</dd>
            ${y.TenTB ? html`<dt class="col-5">Thiết bị</dt><dd class="col-7">${y.TenTB} (${y.MaTB})</dd>` : ''}
            <dt class="col-5">Thời điểm tạo</dt><dd class="col-7">${fmt.dateTime(y.ThoiDiemTao)}</dd>
            <dt class="col-5">Hạn xử lý</dt><dd class="col-7">${fmt.dateTime(y.HanXuLy)} ${open ? slaChip(y.ConLaiGio) : ''}</dd>
            <dt class="col-5">Kỹ thuật viên</dt><dd class="col-7">${y.TenKTV || html`<span class="text-secondary">Chưa phân công</span>`}</dd>
            <dt class="col-5">Hoàn thành</dt><dd class="col-7">${fmt.dateTime(y.ThoiDiemHoanThanh)}</dd>
            <dt class="col-5">Chi phí</dt><dd class="col-7 num">${y.ChiPhi ? fmt.money(y.ChiPhi) : '—'}</dd>
            <dt class="col-5">Kết quả</dt><dd class="col-7">${y.KetQua || '—'}</dd>
            ${y.LaBaoDuong ? html`<dt class="col-5">Loại phiếu</dt><dd class="col-7"><span class="badge bg-teal-lt">Bảo dưỡng định kỳ</span></dd>` : ''}
          </dl></div></div>
      </div>
      <div class="col-lg-5"><div class="card"><div class="card-header"><h3 class="card-title">Tiến trình</h3></div><div class="card-body">
        ${d.lichSu.length ? html`<ul class="timeline timeline-simple">${d.lichSu.map((l) => html`<li class="timeline-event"><div class="timeline-event-icon bg-${l.SangTrangThai === 'DONG' ? 'green' : 'blue'}-lt"><i class="ti ti-point-filled"></i></div>
          <div class="card timeline-event-card"><div class="card-body py-2"><div class="small text-secondary float-end">${fmt.dateTime(l.ThoiDiem)}</div><div>${badge('YC', l.SangTrangThai)}</div><div class="small text-secondary">${l.TenNguoi}</div></div></div></li>`)}</ul>`
          : html`<div class="small text-secondary">Tạo lúc ${fmt.dateTime(y.ThoiDiemTao)} – chưa có cập nhật.</div>`}
      </div></div></div></div>`);

    const q = (s) => el.querySelector(s);
    const num = (v) => Number(String(v || '').replace(/\D/g, '')) || 0;
    const after = (msg) => { toast('success', msg); refreshBell(); load(); };
    q('[data-assign]') && (q('[data-assign]').onclick = async (e) => {
      const b = e.currentTarget; setBusy(b, true);
      try { await api('baotri.phanCong', { MaYC: id, MaKTV: q('[data-ktv]').value, MucUuTien: q('[data-muc]').value }, { silent: true }); after('Đã phân công kỹ thuật viên'); }
      catch (er) { showFormError(q('[data-err1]'), er); setBusy(b, false); }
    });
    q('[data-close-dup]') && (q('[data-close-dup]').onclick = async (e) => { e.preventDefault(); try { await api('baotri.dong', { MaYC: id, DongY: true, GhiChu: 'Đóng do trùng ' + y.MaYCTrung }); after('Đã đóng phiếu trùng'); } catch { /* đã toast */ } });
    el.querySelectorAll('[data-st]').forEach((b) => {
      b.onclick = async () => {
        setBusy(b, true);
        try { await api('baotri.capNhat', { MaYC: id, TrangThai: b.dataset.st, ChiPhi: num(q('[data-cp]').value), KetQua: q('[data-kq]').value }, { silent: true }); after(b.dataset.st === 'HOAN_THANH' ? 'Đã báo hoàn thành – chờ QLTN nghiệm thu' : 'Đã cập nhật phiếu'); }
        catch (er) { showFormError(q('[data-err2]'), er); setBusy(b, false); }
      };
    });
    el.querySelectorAll('[data-close]').forEach((b) => {
      b.onclick = async () => {
        setBusy(b, true);
        try { await api('baotri.dong', { MaYC: id, DongY: b.dataset.close === '1', GhiChu: q('[data-nt]').value }, { silent: true }); after(b.dataset.close === '1' ? 'Đã nghiệm thu và đóng phiếu' : 'Đã trả phiếu về xử lý lại'); }
        catch (er) { showFormError(q('[data-err3]'), er); setBusy(b, false); }
      };
    });
  }
  load();
}

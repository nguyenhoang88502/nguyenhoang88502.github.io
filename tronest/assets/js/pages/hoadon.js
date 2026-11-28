// Hóa đơn: danh sách (lọc kỳ/tòa/trạng thái/tuổi nợ) + tạo dự thảo theo kỳ + phát hành hàng loạt (UC04, BR03, BR04).
import { api } from '../api.js';
import { html, setHTML, fmt, badge, pageHeader, statusMap, modal, setBusy, showFormError, toast, todayIso, addMonthsKy, label } from '../ui.js';
import { listView } from '../listview.js';
import { danhMuc, toaOptions } from '../data.js';

export default async function ({ el, query, user }) {
  document.title = 'Hóa đơn · TroNest';
  const kyNow = todayIso().slice(0, 7);
  const kys = Array.from({ length: 8 }, (_, i) => addMonthsKy(kyNow, -i));
  const isKT = ['BGD', 'KT'].includes(user.vaiTro);
  const st = statusMap('HDN'), tuoi = statusMap('TUOI');
  setHTML(el, html`<div class="container-xl">${pageHeader('Hóa đơn & thu tiền', 'Tài chính',
    isKT ? html`<button class="btn btn-primary" data-tao><i class="ti ti-file-plus me-1"></i>Tạo hóa đơn dự thảo theo kỳ</button>` : '')}
    <div data-draft></div><div data-list></div></div>`);
  const lv = listView({
    el: el.querySelector('[data-list]'), entity: 'hoadon', query, search: 'Tìm mã HĐ, phòng, tên khách…',
    filters: html`<select class="form-select w-auto" data-filter="ky" aria-label="Kỳ"><option value="">Mọi kỳ</option>${kys.map((k) => html`<option value="${k}" ${k === query.ky ? 'selected' : ''}>Kỳ ${fmt.ky(k)}</option>`)}</select>
      <select class="form-select w-auto" data-filter="toa" aria-label="Tòa"><option value="">Tất cả tòa</option></select>
      <select class="form-select w-auto" data-filter="st" aria-label="Trạng thái"><option value="">Mọi trạng thái</option>${Object.keys(st).map((k) => html`<option value="${k}" ${k === query.trangThai ? 'selected' : ''}>${st[k][0]}</option>`)}</select>
      <select class="form-select w-auto" data-filter="tuoi" aria-label="Tuổi nợ"><option value="">Mọi tuổi nợ</option>${['CHUA_DEN_HAN', 'QUA_HAN_1_15', 'QUA_HAN_TREN_15'].map((k) => html`<option value="${k}" ${k === (query.tuoiNo || '') ? 'selected' : ''}>${tuoi[k][0]}</option>`)}</select>`,
    getFilter: (r) => ({ KyThang: r.querySelector('[data-filter=ky]').value, MaToa: r.querySelector('[data-filter=toa]').value || query.toa || query.maToa || '', TrangThai: r.querySelector('[data-filter=st]').value, TuoiNo: r.querySelector('[data-filter=tuoi]').value }),
    head: ['Mã hóa đơn', 'Kỳ', 'Phòng', 'Khách thuê', 'Loại', { t: 'Tổng tiền', cls: 'text-end' }, { t: 'Đã trả', cls: 'text-end' }, { t: 'Còn nợ', cls: 'text-end' }, 'Hạn TT', 'Trạng thái'],
    empty: { img: 'receipt', title: 'Không có hóa đơn phù hợp' },
    row: (h) => html`<tr class="clickable" onclick="location.hash='#/hoadon/${h.MaHoaDon}'">
      <td><a href="#/hoadon/${h.MaHoaDon}">${h.MaHoaDon}</a></td><td>${fmt.ky(h.KyThang)}</td><td>${h.MaPhong}</td><td class="text-truncate" style="max-width:160px">${h.TenKT}</td>
      <td>${badge('LOAI_HDN', h.LoaiHoaDon)}</td><td class="text-end num">${fmt.money(h.TongTien)}</td><td class="text-end num">${h.DaTra ? fmt.money(h.DaTra) : '—'}</td>
      <td class="text-end num ${h.ConNo > 0 ? 'text-danger fw-bold' : ''}">${h.ConNo > 0 ? fmt.money(h.ConNo) : '—'}</td>
      <td class="small">${fmt.date(h.HanThanhToan)}${h.TuoiNo === 'QUA_HAN_TREN_15' || h.TuoiNo === 'QUA_HAN_1_15' ? html`<div><span class="badge bg-${h.TuoiNo === 'QUA_HAN_TREN_15' ? 'red' : 'yellow'}-lt">quá ${h.SoNgayQuaHan} ngày</span></div>` : ''}</td>
      <td>${badge('HDN', h.TrangThai)}</td></tr>`
  });
  danhMuc().then((dm) => { const s = el.querySelector('[data-filter=toa]'); if (s) s.innerHTML = toaOptions(dm.toa, user, query.toa || query.maToa || ''); }).catch(() => { });
  if (isKT) el.querySelector('[data-tao]').onclick = () => taoModal(query.ky || kyNow, query.toa);
  if (isKT && query.tao) taoModal(query.ky || kyNow, query.toa);

  async function taoModal(ky, toa) {
    const dm = await danhMuc();
    const m = modal({
      title: 'Tạo hóa đơn dự thảo theo kỳ', body: html`<div data-err></div><div class="row g-3">
        <div class="col-6"><label class="form-label">Tòa nhà</label><select class="form-select" data-t>${dm.toa.map((t) => html`<option value="${t.MaToa}" ${t.MaToa === toa ? 'selected' : ''}>${t.TenToa}</option>`)}</select></div>
        <div class="col-6"><label class="form-label">Kỳ</label><select class="form-select" data-k>${kys.slice(0, 4).map((k) => html`<option value="${k}" ${k === ky ? 'selected' : ''}>${fmt.ky(k)}</option>`)}</select></div>
        <div class="col-12 small text-secondary">Sinh hóa đơn cho mọi hợp đồng hiệu lực của tòa trong kỳ: <b>tiền phòng + điện + nước + dịch vụ cố định</b>, áp đơn giá hiệu lực tại kỳ.
          Chỉ dùng chỉ số đã <b>khóa sổ</b> (BR03); bỏ qua hợp đồng đã có hóa đơn kỳ này (BR04).</div></div>`,
      footer: html`<button class="btn btn-link link-secondary" data-bs-dismiss="modal">Đóng</button><button class="btn btn-primary" data-ok><i class="ti ti-player-play me-1"></i>Tạo dự thảo</button>`
    });
    m.el.querySelector('[data-ok]').onclick = async (e) => {
      const b = e.currentTarget; setBusy(b, true, 'Đang lập…');
      const p = { MaToa: m.el.querySelector('[data-t]').value, KyThang: m.el.querySelector('[data-k]').value };
      try {
        const r = await api('hoadon.taoDuThaoKy', p, { silent: true });
        m.close();
        showDraft(p, r);
      } catch (err) { showFormError(m.el.querySelector('[data-err]'), err); setBusy(b, false); }
    };
  }

  function showDraft(p, r) {
    const box = el.querySelector('[data-draft]');
    const sum = r.created.reduce((a, c) => a + c.TongTien, 0);
    setHTML(box, html`<div class="card mb-3 border-primary"><div class="card-status-top bg-primary"></div>
      <div class="card-header"><h3 class="card-title">Kết quả tạo dự thảo – Tòa ${p.MaToa} · kỳ ${fmt.ky(p.KyThang)}</h3>
        <div class="card-actions">${r.created.length ? html`<button class="btn btn-success" data-pub><i class="ti ti-send me-1"></i>Duyệt & phát hành ${r.created.length} hóa đơn</button>` : ''}</div></div>
      <div class="card-body"><div class="row g-3">
        <div class="col-md-4"><div class="subheader">Đã tạo</div><div class="h1 m-0 text-navy">${r.created.length}</div><div class="small text-secondary">Tổng ${fmt.money(sum)}</div></div>
        <div class="col-md-8"><div class="subheader mb-1">Bỏ qua (${r.skipped.length})</div>
          ${r.skipped.length ? html`<div style="max-height:140px;overflow:auto" class="small">${r.skipped.map((s) => html`<div><span class="badge bg-${s.code.startsWith('BR04') ? 'orange' : 'yellow'}-lt me-1">${s.code}</span>${s.MaPhong}: ${s.lyDo}</div>`)}</div>` : html`<div class="text-secondary small">Không có</div>`}</div>
      </div></div>
      ${r.created.length ? html`<div class="table-responsive" style="max-height:320px"><table class="table card-table table-sm table-vcenter"><thead><tr><th>Mã hóa đơn</th><th>Phòng</th><th>Hợp đồng</th><th class="text-end">Tổng tiền</th><th>Trạng thái</th></tr></thead>
        <tbody>${r.created.map((c) => html`<tr><td><a href="#/hoadon/${c.MaHoaDon}">${c.MaHoaDon}</a></td><td>${c.MaPhong}</td><td>${c.MaHopDong}</td><td class="text-end num">${fmt.money(c.TongTien)}</td><td>${badge('HDN', 'DU_THAO')}</td></tr>`)}</tbody></table></div>` : ''}
    </div>`);
    const pub = box.querySelector('[data-pub]');
    if (pub) pub.onclick = async () => {
      setBusy(pub, true, 'Đang phát hành…');
      try {
        const x = await api('hoadon.phatHanh', { ids: r.created.map((c) => c.MaHoaDon) });
        toast('success', `Đã phát hành ${x.published.length} hóa đơn kỳ ${fmt.ky(p.KyThang)}`);
        box.querySelectorAll('tbody .badge').forEach((b) => { b.className = 'badge bg-blue-lt'; b.textContent = label('HDN', 'DA_PHAT_HANH'); });
        pub.outerHTML = '<span class="badge bg-green-lt">Đã phát hành</span>';
        lv.reload();
      } catch { setBusy(pub, false); }
    };
    box.scrollIntoView({ behavior: 'smooth' });
    lv.reload();
  }
  return () => lv.destroy();
}

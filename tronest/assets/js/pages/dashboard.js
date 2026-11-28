// Dashboard: mỗi khối (KPI, doanh thu, tình trạng phòng, HĐ sắp hết hạn, nợ quá hạn, sự cố) tải độc lập.
import { api } from '../api.js';
import { html, setHTML, block, fmt, badge, skelKpi, skelCard, skelList, addMonthsKy, todayIso, label, slaChip } from '../ui.js';
import { danhMuc, toaOptions, setQuery } from '../data.js';
import { loadApex, CHART_FONT, moneyAxis, moneyTip } from '../charts.js';

export default async function ({ el, user, query }) {
  document.title = 'Tổng quan · TroNest';
  const lockToa = user.vaiTro === 'QLTN';
  const kyNow = todayIso().slice(0, 7);
  const kys = Array.from({ length: 8 }, (_, i) => addMonthsKy(kyNow, -i));
  const state = { ky: query.ky || '', toa: lockToa ? user.maToa : (query.toa || '') };
  const charts = [];
  const hello = new Date(Date.now() + 7 * 3600e3).getUTCHours() < 12 ? 'Chào buổi sáng' : 'Xin chào';

  setHTML(el, html`<div class="container-xl">
    <div class="dash-hero mt-3 mb-3">
      <img src="assets/img/dashboard-header.webp" alt="" width="1200" height="320" decoding="async">
      <div class="dash-hero-body d-flex flex-wrap align-items-end gap-3">
        <div class="me-auto"><div class="text-white-50 small text-uppercase fw-bold">${lockToa ? 'Tòa ' + user.maToa : 'Toàn chuỗi 4 tòa nhà'}</div>
          <h2>${hello}, ${user.ten.split(' ').slice(-1)[0]}!</h2><div class="opacity-75">Tình hình vận hành & tài chính theo kỳ</div></div>
        <div class="d-flex gap-2 flex-wrap">
          <select class="form-select form-select-sm" data-f="ky" style="min-width:140px" aria-label="Kỳ">
            <option value="">Kỳ gần nhất đã lập HĐ</option>${kys.map((k) => html`<option value="${k}" ${k === state.ky ? 'selected' : ''}>Kỳ ${fmt.ky(k)}</option>`)}</select>
          <select class="form-select form-select-sm" data-f="toa" style="min-width:170px" aria-label="Tòa" ${lockToa ? 'disabled' : ''}><option>${lockToa ? 'Tòa ' + user.maToa : 'Tất cả tòa'}</option></select>
        </div>
      </div>
    </div>
    <div class="row row-deck row-cards" data-b="kpi"></div>
    <div class="row row-deck row-cards mt-0">
      <div class="col-lg-8"><div class="w-100" data-b="doanhThu"></div></div>
      <div class="col-lg-4"><div class="w-100" data-b="phong"></div></div>
      <div class="col-lg-6"><div class="w-100" data-b="hetHan"></div></div>
      <div class="col-lg-6"><div class="w-100" data-b="quaHan"></div></div>
      <div class="col-12"><div class="w-100" data-b="suCo"></div></div>
    </div></div>`);

  const q = (s) => el.querySelector(s);
  danhMuc().then((dm) => {
    if (!q('[data-f=toa]')) return;
    q('[data-f=toa]').innerHTML = toaOptions(dm.toa, user, state.toa);
  }).catch(() => { });
  q('[data-f=ky]').onchange = (e) => { state.ky = e.target.value; setQuery({ ky: state.ky }); loadAll(); };
  q('[data-f=toa]').onchange = (e) => { state.toa = e.target.value; setQuery({ toa: state.toa }); loadAll(); };

  const p = () => ({ KyThang: state.ky, MaToa: state.toa });
  const card = (title, body, extra = '') => html`<div class="card"><div class="card-header"><h3 class="card-title">${title}</h3>${extra ? html`<div class="card-actions">${extra}</div>` : ''}</div>${body}</div>`;

  function loadAll() {
    charts.splice(0).forEach((c) => c.destroy());
    block(q('[data-b=kpi]'), {
      skeleton: skelKpi(4),
      load: () => api('dashboard.summary', { ...p(), block: 'kpi' }),
      render: (k) => {
        const kyQ = `ky=${k.KyThang}${k.MaToa ? '&toa=' + k.MaToa : ''}`;
        const tile = (href, icon, col, title, value, sub) => html`<div class="col-sm-6 col-xl-3"><a class="card kpi-card text-reset text-decoration-none" href="${href}">
          <div class="card-body"><div class="d-flex align-items-center mb-2"><span class="kpi-icon bg-${col}-lt text-${col} me-3"><i class="ti ti-${icon}"></i></span>
          <div class="subheader">${title}</div></div><div class="kpi-value">${value}</div><div class="text-secondary small mt-1">${sub}</div></div></a></div>`;
        return html`
          ${tile('#/toanha', 'building-community', 'blue', 'Tỷ lệ lấp đầy', fmt.pct(k.tyLeLapDay), html`<b>${k.daThue}</b> / ${k.tongPhong} phòng đang thuê
            <div class="progress progress-sm mt-2"><div class="progress-bar bg-primary" style="width:${k.tyLeLapDay}%" role="progressbar" aria-valuenow="${k.tyLeLapDay}" aria-valuemin="0" aria-valuemax="100"></div></div>`)}
          ${tile('#/hoadon?' + kyQ, 'receipt', 'azure', 'Hóa đơn phát hành kỳ ' + fmt.ky(k.KyThang), fmt.num(k.soHoaDon), html`Tổng <b class="num">${fmt.money(k.tongPhatHanh)}</b>`)}
          ${tile('#/baocao?' + kyQ, 'cash', 'green', 'Thực thu & công nợ', html`<span class="num">${fmt.short(k.thucThu)}</span>`, html`Thu trong kỳ <b class="num">${fmt.money(k.thucThu)}</b><br>Công nợ <b class="text-danger num">${fmt.money(k.congNo)}</b> · ${k.soHoaDonNo} HĐ`)}
          ${tile('#/baotri', 'tool', 'red', 'Sự cố đang mở', fmt.num(k.suCoMo), html`<span class="text-danger"><b>${k.suCoQuaHan}</b> quá hạn xử lý</span> · ${k.suCoKhanCap} ưu tiên cao`)}`;
      }
    });
    block(q('[data-b=doanhThu]'), {
      skeleton: skelCard(0, 300),
      load: async () => { const [d] = await Promise.all([api('dashboard.summary', { ...p(), block: 'doanhThu' }), loadApex()]); return d; },
      render: (d) => {
        setHTML(q('[data-b=doanhThu]'), card('Doanh thu 6 tháng', html`<div class="card-body"><div data-chart="dt" style="height:300px"></div></div>`, html`<a href="#/baocao" class="btn btn-sm btn-ghost-primary">Báo cáo <i class="ti ti-arrow-right ms-1"></i></a>`));
        const c = new window.ApexCharts(q('[data-chart=dt]'), {
          chart: { type: 'bar', height: 300, fontFamily: CHART_FONT, toolbar: { show: false }, animations: { enabled: !document.documentElement.classList.contains('no-anim') },
            events: { dataPointSelection: (e, ctx, cfg) => { location.hash = '#/baocao?ky=' + d[cfg.dataPointIndex].KyThang; } } },
          series: [{ name: 'Phát hành', data: d.map((x) => x.phatHanh) }, { name: 'Thực thu', data: d.map((x) => x.thucThu) }],
          xaxis: { categories: d.map((x) => fmt.ky(x.KyThang)) },
          yaxis: { labels: { formatter: moneyAxis } }, tooltip: { y: { formatter: moneyTip } },
          colors: ['#013c75', '#2fb344'], plotOptions: { bar: { columnWidth: '55%', borderRadius: 4 } }, dataLabels: { enabled: false },
          legend: { position: 'top', horizontalAlign: 'right' }, grid: { strokeDashArray: 4 }
        });
        c.render(); charts.push(c);
      }
    });
    block(q('[data-b=phong]'), {
      skeleton: skelCard(0, 300),
      load: async () => { const [d] = await Promise.all([api('dashboard.summary', { ...p(), block: 'phongTheoToa' }), loadApex()]); return d; },
      render: (d) => {
        setHTML(q('[data-b=phong]'), card('Tình trạng phòng theo tòa', html`<div class="card-body"><div data-chart="ph" style="height:300px"></div></div>`));
        const keys = ['DA_THUE', 'SAP_TRONG', 'TRONG', 'DANG_SUA'];
        const c = new window.ApexCharts(q('[data-chart=ph]'), {
          chart: { type: 'bar', stacked: true, height: 300, fontFamily: CHART_FONT, toolbar: { show: false }, animations: { enabled: !document.documentElement.classList.contains('no-anim') },
            events: { dataPointSelection: (e, ctx, cfg) => { location.hash = '#/toanha/' + d[cfg.dataPointIndex].MaToa; } } },
          series: keys.map((k) => ({ name: label('PHONG', k), data: d.map((t) => t.dem[k] || 0) })),
          xaxis: { categories: d.map((t) => 'Tòa ' + t.MaToa) }, colors: ['#206bc4', '#f59f00', '#2fb344', '#d63939'],
          plotOptions: { bar: { columnWidth: '50%', borderRadius: 3 } }, legend: { position: 'top' }, dataLabels: { enabled: true, style: { fontSize: '11px' } }, grid: { strokeDashArray: 4 }
        });
        c.render(); charts.push(c);
      }
    });
    block(q('[data-b=hetHan]'), {
      skeleton: skelCard(6),
      load: () => api('dashboard.summary', { ...p(), block: 'hetHan' }),
      render: (rows) => card(html`Hợp đồng sắp hết hạn <span class="badge bg-orange-lt ms-1">${rows.length}</span>`, rows.length ? html`<div class="table-responsive"><table class="table table-vcenter card-table table-sm">
        <thead><tr><th>Hợp đồng</th><th>Phòng</th><th>Khách thuê</th><th>Hết hạn</th><th class="text-end">Còn</th></tr></thead><tbody>
        ${rows.slice(0, 8).map((h) => html`<tr class="clickable" onclick="location.hash='#/hopdong/${h.MaHopDong}'"><td><a href="#/hopdong/${h.MaHopDong}">${h.MaHopDong}</a></td><td>${h.MaPhong}</td>
          <td class="text-truncate" style="max-width:150px">${h.TenKT}</td><td>${fmt.date(h.NgayKetThuc)}</td>
          <td class="text-end"><span class="badge ${h.MucCanhBao === 7 ? 'bg-red' : h.MucCanhBao === 30 ? 'bg-orange' : 'bg-yellow'} text-white">${h.ConLaiNgay} ngày</span></td></tr>`)}</tbody></table></div>`
        : html`<div class="card-body">${emptyMini('contract', 'Không có hợp đồng nào sắp hết hạn trong 45 ngày')}</div>`,
        html`<a href="#/hopdong?sapHetHan=45" class="btn btn-sm btn-ghost-primary">Tất cả</a>`)
    });
    block(q('[data-b=quaHan]'), {
      skeleton: skelCard(6),
      load: () => api('dashboard.summary', { ...p(), block: 'quaHan' }),
      render: (rows) => card(html`Hóa đơn quá hạn &gt;15 ngày <span class="badge bg-red-lt ms-1">${rows.length}</span>`, rows.length ? html`<div class="table-responsive"><table class="table table-vcenter card-table table-sm">
        <thead><tr><th>Hóa đơn</th><th>Phòng</th><th>Khách thuê</th><th class="text-end">Còn nợ</th><th class="text-end">Quá hạn</th></tr></thead><tbody>
        ${rows.slice(0, 8).map((h) => html`<tr class="clickable" onclick="location.hash='#/hoadon/${h.MaHoaDon}'"><td><a href="#/hoadon/${h.MaHoaDon}">${h.MaHoaDon}</a></td><td>${h.MaPhong}</td>
          <td class="text-truncate" style="max-width:140px">${h.TenKT}</td><td class="text-end num text-danger fw-bold">${fmt.money(h.ConNo)}</td><td class="text-end"><span class="badge bg-red-lt">${h.SoNgayQuaHan} ngày</span></td></tr>`)}</tbody></table></div>`
        : html`<div class="card-body">${emptyMini('empty-wallet', 'Không có hóa đơn quá hạn trên 15 ngày')}</div>`,
        html`<a href="#/hoadon?tuoiNo=QUA_HAN_TREN_15" class="btn btn-sm btn-ghost-primary">Tất cả</a>`)
    });
    block(q('[data-b=suCo]'), {
      skeleton: html`<div class="card"><div class="card-header"><h3 class="card-title placeholder-glow"><span class="placeholder col-12" style="width:180px"></span></h3></div>${skelList(4)}</div>`,
      load: () => api('dashboard.summary', { ...p(), block: 'suCo' }),
      render: (rows) => card(html`Sự cố đang mở – ưu tiên theo hạn xử lý`, rows.length ? html`<div class="list-group list-group-flush">
        ${rows.map((y) => html`<a class="list-group-item list-group-item-action" href="#/baotri/${y.MaYC}"><div class="row align-items-center g-2">
          <div class="col-auto">${badge('MUC', y.MucUuTien)}</div>
          <div class="col text-truncate"><b>${y.MaPhong}</b> · ${y.MoTa}<div class="text-secondary small">${y.MaYC} · ${label('SUCO', y.LoaiSuCo)} · ${y.TenKTV ? 'KTV: ' + y.TenKTV : 'Chưa phân công'}</div></div>
          <div class="col-auto">${badge('YC', y.TrangThai)}</div>
          <div class="col-auto text-end" style="min-width:110px">${slaChip(y.ConLaiGio)}</div></div></a>`)}</div>`
        : html`<div class="card-body">${emptyMini('maintenance', 'Không có sự cố đang mở')}</div>`,
        html`<a href="#/baotri" class="btn btn-sm btn-ghost-primary">Kanban bảo trì</a>`)
    });
  }
  loadAll();
  return () => charts.forEach((c) => c.destroy());
}

function emptyMini(im, text) {
  return html`<div class="text-center py-3"><img src="assets/img/illustrations/${im}.svg" alt="" width="140" height="90" style="height:90px;width:auto" loading="lazy" decoding="async"><div class="text-secondary mt-2">${text}</div></div>`;
}


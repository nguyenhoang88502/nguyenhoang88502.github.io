// Báo cáo doanh thu – công nợ tháng: tổng phát hành, thực thu, công nợ cuối kỳ, quá hạn >15 ngày,
// bảng theo tòa, phân tích tuổi nợ, xuất CSV.
import { api } from '../api.js';
import { html, setHTML, block, fmt, pageHeader, skelKpi, skelCard, todayIso, addMonthsKy, label } from '../ui.js';
import { danhMuc, toaOptions, setQuery } from '../data.js';
import { loadApex, CHART_FONT, moneyTip } from '../charts.js';

export default async function ({ el, query, user }) {
  document.title = 'Báo cáo doanh thu – công nợ · TroNest';
  const kyNow = todayIso().slice(0, 7);
  const kys = Array.from({ length: 8 }, (_, i) => addMonthsKy(kyNow, -i));
  setHTML(el, html`<div class="container-xl">${pageHeader('Báo cáo doanh thu – công nợ tháng', 'Báo cáo quản trị',
    html`<button class="btn" data-csv disabled><i class="ti ti-file-spreadsheet me-1"></i>Xuất CSV</button><button class="btn" onclick="window.print()"><i class="ti ti-printer me-1"></i>In</button>`)}
    <div class="card mb-3 d-print-none"><div class="card-body d-flex flex-wrap gap-2 align-items-center">
      <select class="form-select w-auto" data-ky aria-label="Kỳ"><option value="">Kỳ gần nhất</option>${kys.map((k) => html`<option value="${k}" ${k === query.ky ? 'selected' : ''}>Kỳ ${fmt.ky(k)}</option>`)}</select>
      <select class="form-select w-auto" data-toa aria-label="Tòa"></select>
      <span class="text-secondary small ms-auto" data-asof></span></div></div>
    <div class="row row-cards" data-kpi></div>
    <div class="row row-cards mt-0"><div class="col-lg-8" data-toa-tbl></div><div class="col-lg-4" data-aging></div><div class="col-12" data-detail></div></div></div>`);
  const $ = (s) => el.querySelector(s);
  const dm = await danhMuc();
  $('[data-toa]').innerHTML = toaOptions(dm.toa, user, query.toa || '');
  let chart = null, last = null;

  const load = () => {
    setQuery({ ky: $('[data-ky]').value, toa: $('[data-toa]').value });
    chart?.destroy(); chart = null;
    const p = api('baocao.doanhThuCongNo', { KyThang: $('[data-ky]').value, MaToa: $('[data-toa]').value });
    block($('[data-kpi]'), {
      skeleton: skelKpi(4), load: () => p,
      render: (d) => {
        last = d; $('[data-csv]').disabled = false;
        $('[data-asof]').textContent = `Kỳ ${fmt.ky(d.KyThang)} · công nợ tính đến ${fmt.date(d.asOf)}`;
        const t = d.tong;
        const k = (ic, c, title, v, sub) => html`<div class="col-sm-6 col-xl-3"><div class="card kpi-card"><div class="card-body"><div class="d-flex align-items-center mb-2"><span class="kpi-icon bg-${c}-lt text-${c} me-3"><i class="ti ti-${ic}"></i></span><div class="subheader">${title}</div></div>
          <div class="kpi-value num">${v}</div><div class="small text-secondary mt-1">${sub}</div></div></div></div>`;
        return html`${k('receipt', 'azure', 'Tổng hóa đơn phát hành', fmt.short(t.phatHanh), html`${t.soHoaDon} hóa đơn · <span class="num">${fmt.money(t.phatHanh)}</span>`)}
          ${k('cash', 'green', 'Thực thu trong kỳ', fmt.short(t.thucThu), html`<span class="num">${fmt.money(t.thucThu)}</span>`)}
          ${k('report-money', 'orange', 'Công nợ cuối kỳ', fmt.short(t.congNo), html`<span class="num">${fmt.money(t.congNo)}</span>`)}
          ${k('alert-triangle', 'red', 'Quá hạn > 15 ngày', fmt.short(t.quaHan15), html`<span class="num text-danger">${fmt.money(t.quaHan15)}</span>`)}`;
      }
    });
    block($('[data-toa-tbl]'), {
      skeleton: skelCard(6), load: () => p,
      render: (d) => html`<div class="card"><div class="card-header"><h3 class="card-title">Theo tòa nhà</h3></div><div class="table-responsive"><table class="table card-table table-vcenter">
        <thead><tr><th>Tòa</th><th class="text-end">Số HĐ</th><th class="text-end">Phát hành</th><th class="text-end">Thực thu</th><th class="text-end">Công nợ</th><th class="text-end">Quá hạn &gt;15</th><th class="text-end">Tỷ lệ thu</th></tr></thead>
        <tbody>${d.theoToa.map((r) => html`<tr class="clickable" onclick="location.hash='#/hoadon?ky=${d.KyThang}&toa=${r.MaToa}'"><td>${r.TenToa}</td><td class="text-end">${r.soHoaDon}</td><td class="text-end num">${fmt.money(r.phatHanh)}</td><td class="text-end num">${fmt.money(r.thucThu)}</td>
          <td class="text-end num">${fmt.money(r.congNo)}</td><td class="text-end num text-danger">${fmt.money(r.quaHan15)}</td>
          <td class="text-end" style="min-width:110px"><div class="d-flex align-items-center gap-2"><div class="progress progress-sm flex-fill"><div class="progress-bar" style="width:${r.tyLeThu}%"></div></div><span class="small">${fmt.pct(r.tyLeThu)}</span></div></td></tr>`)}</tbody>
        <tfoot><tr class="fw-bold"><td>Tổng</td><td class="text-end">${d.tong.soHoaDon}</td><td class="text-end num">${fmt.money(d.tong.phatHanh)}</td><td class="text-end num">${fmt.money(d.tong.thucThu)}</td><td class="text-end num">${fmt.money(d.tong.congNo)}</td><td class="text-end num text-danger">${fmt.money(d.tong.quaHan15)}</td><td></td></tr></tfoot></table></div></div>`
    });
    block($('[data-aging]'), {
      skeleton: skelCard(0, 260), load: async () => { const [d] = await Promise.all([p, loadApex()]); return d; },
      render: (d) => {
        const keys = ['CHUA_DEN_HAN', 'QUA_HAN_1_15', 'QUA_HAN_TREN_15'];
        setHTML($('[data-aging]'), html`<div class="card"><div class="card-header"><h3 class="card-title">Phân tích tuổi nợ</h3></div><div class="card-body"><div data-ch style="height:220px"></div>
          <table class="table table-sm mt-2 mb-0"><tbody>${keys.map((k) => html`<tr><td>${label('TUOI', k)}</td><td class="text-end">${d.tuoiNo[k].soHoaDon} HĐ</td><td class="text-end num">${fmt.money(d.tuoiNo[k].soTien)}</td></tr>`)}</tbody></table></div></div>`);
        chart = new window.ApexCharts($('[data-ch]'), {
          chart: { type: 'donut', height: 220, fontFamily: CHART_FONT, animations: { enabled: !document.documentElement.classList.contains('no-anim') } },
          series: keys.map((k) => d.tuoiNo[k].soTien), labels: keys.map((k) => label('TUOI', k)), colors: ['#206bc4', '#f59f00', '#d63939'],
          legend: { position: 'bottom' }, dataLabels: { enabled: true }, tooltip: { y: { formatter: moneyTip } },
          plotOptions: { pie: { donut: { labels: { show: true, total: { show: true, label: 'Tổng nợ', formatter: () => fmt.short(keys.reduce((a, k) => a + d.tuoiNo[k].soTien, 0)) } } } } }
        });
        chart.render();
      }
    });
    block($('[data-detail]'), {
      skeleton: skelCard(8), load: () => p,
      render: (d) => html`<div class="card"><div class="card-header"><h3 class="card-title">Chi tiết hóa đơn còn nợ <span class="badge bg-red-lt ms-1">${d.chiTietNo.length}</span></h3></div>
        <div class="table-responsive" style="max-height:440px"><table class="table card-table table-vcenter table-sm"><thead class="sticky-top bg-white"><tr><th>Hóa đơn</th><th>Kỳ</th><th>Phòng</th><th>Khách thuê</th><th class="text-end">Tổng</th><th class="text-end">Đã trả</th><th class="text-end">Còn nợ</th><th>Hạn TT</th><th>Tuổi nợ</th></tr></thead>
        <tbody>${d.chiTietNo.map((r) => html`<tr class="clickable" onclick="location.hash='#/hoadon/${r.MaHoaDon}'"><td><a href="#/hoadon/${r.MaHoaDon}">${r.MaHoaDon}</a></td><td>${fmt.ky(r.KyThang)}</td><td>${r.MaPhong}</td><td>${r.TenKT}</td>
          <td class="text-end num">${fmt.money(r.TongTien)}</td><td class="text-end num">${fmt.money(r.DaTra)}</td><td class="text-end num text-danger fw-bold">${fmt.money(r.ConNo)}</td><td class="small">${fmt.date(r.HanThanhToan)}</td>
          <td><span class="badge bg-${r.TuoiNo === 'QUA_HAN_TREN_15' ? 'red' : r.TuoiNo === 'QUA_HAN_1_15' ? 'yellow' : 'blue'}-lt">${label('TUOI', r.TuoiNo)}${r.SoNgayQuaHan ? ` (${r.SoNgayQuaHan}n)` : ''}</span></td></tr>`)}</tbody></table></div></div>`
    });
  };
  $('[data-ky]').onchange = load;
  $('[data-toa]').onchange = load;
  $('[data-csv]').onclick = () => {
    if (!last) return;
    const rows = [['Báo cáo doanh thu – công nợ kỳ ' + fmt.ky(last.KyThang)], [], ['Tòa', 'Số hóa đơn', 'Phát hành', 'Thực thu', 'Công nợ', 'Quá hạn >15 ngày', 'Tỷ lệ thu (%)'],
      ...last.theoToa.map((r) => [r.TenToa, r.soHoaDon, r.phatHanh, r.thucThu, r.congNo, r.quaHan15, r.tyLeThu]),
      ['Tổng', last.tong.soHoaDon, last.tong.phatHanh, last.tong.thucThu, last.tong.congNo, last.tong.quaHan15, ''], [],
      ['Mã hóa đơn', 'Kỳ', 'Phòng', 'Khách thuê', 'Tổng tiền', 'Đã trả', 'Còn nợ', 'Hạn thanh toán', 'Số ngày quá hạn', 'Tuổi nợ'],
      ...last.chiTietNo.map((r) => [r.MaHoaDon, r.KyThang, r.MaPhong, r.TenKT, r.TongTien, r.DaTra, r.ConNo, r.HanThanhToan, r.SoNgayQuaHan, label('TUOI', r.TuoiNo)])];
    const csv = '﻿' + rows.map((r) => r.map((c) => { const s = String(c ?? ''); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `TroNest_BaoCao_${last.KyThang}${last.MaToa ? '_Toa' + last.MaToa : ''}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  load();
  return () => chart?.destroy();
}

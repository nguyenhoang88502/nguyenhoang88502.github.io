// Nạp ApexCharts lười (chỉ khi trang cần biểu đồ).
let p = null;
export function loadApex() {
  if (window.ApexCharts) return Promise.resolve(window.ApexCharts);
  if (!p) {
    p = new Promise((ok, fail) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = 'vendor/apexcharts/apexcharts.css';
      document.head.appendChild(css);
      const s = document.createElement('script');
      s.src = 'vendor/apexcharts/apexcharts.min.js';
      s.onload = () => ok(window.ApexCharts);
      s.onerror = () => { p = null; fail(new Error('Không tải được thư viện biểu đồ')); };
      document.head.appendChild(s);
    });
  }
  return p;
}

export const CHART_FONT = "'Inter Variable', Inter, system-ui, sans-serif";
export const moneyAxis = (v) => (Math.abs(v) >= 1e9 ? (v / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tỷ' : Math.round(v / 1e6).toLocaleString('vi-VN') + ' tr');
export const moneyTip = (v) => Math.round(v).toLocaleString('vi-VN') + ' đ';

// Điểm khởi động SPA.
import { startRouter } from './router.js';
import { toast } from './ui.js';

if (new URLSearchParams(location.search).get('capture') === '1') {
  // chế độ chụp màn hình tự động: tắt animation, ẩn nhãn mock, mở API cho script chọn dữ liệu mẫu
  document.documentElement.classList.add('no-anim', 'capture');
  import('./api.js').then((m) => { window.__tn = m; });
}

window.addEventListener('unhandledrejection', (e) => {
  const r = e.reason;
  if (r && (r.code === 'ABORTED' || r.name === 'AbortError')) { e.preventDefault(); return; }
  if (r && r.code) { e.preventDefault(); return; }   // lỗi API đã được toast trong api.js
  console.error(r);
});
window.addEventListener('error', (e) => { if (e.message && !/ResizeObserver/.test(e.message)) console.error(e.error || e.message); });

function boot() {
  if (!window.tabler) { toast('warning', 'Chưa nạp được thư viện giao diện, một số nút có thể không hoạt động.'); }
  startRouter();
}
if (document.readyState === 'complete' || window.tabler) boot();
else window.addEventListener('load', boot, { once: true });

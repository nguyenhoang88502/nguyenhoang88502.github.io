// Mock API: chạy NGUYÊN mã backend/*.gs trong trình duyệt (gas-bundle.js do tools/build-mock.mjs sinh ra).
// Chỉ bật khi URL có ?mock=1. Dữ liệu lưu localStorage để giữ qua lần tải trang / đổi tài khoản.
// ?mock=reset => seed lại từ đầu. ?slow=1 => giả lập mạng chậm (độ trễ ~1,8 s mỗi lệnh).
const DB_KEY = 'tronest.mock.db.v1';
let gas = null, store = null, loading = null;

function loadScript(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => fail(new Error('Không tải được ' + src));
    document.head.appendChild(s);
  });
}

async function init() {
  if (gas) return;
  if (!loading) {
    loading = (async () => {
      await loadScript(new URL('./gas-bundle.js', import.meta.url).href);
      const q = new URLSearchParams(location.search);
      if (q.get('mock') === 'reset') localStorage.removeItem(DB_KEY);
      try { store = JSON.parse(localStorage.getItem(DB_KEY)); } catch { store = null; }
      const fresh = !store || !store.sheets || !store.sheets.HOP_DONG;
      if (fresh) store = { sheets: {}, props: {}, cache: {} };
      gas = window.TroNestGAS(store);
      if (fresh) { gas.seedDemo(); save(); }
    })();
  }
  await loading;
}

function save() {
  try { localStorage.setItem(DB_KEY, JSON.stringify(store)); } catch (e) { console.warn('Mock: không lưu được', e); }
}

const sleep = (ms, signal) => new Promise((ok, fail) => {
  const t = setTimeout(ok, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); fail(new DOMException('aborted', 'AbortError')); });
});

export async function mockCall(body, signal) {
  await init();
  const slow = new URLSearchParams(location.search).get('slow') === '1' || sessionStorage.getItem('tn.slow') === '1';
  if (new URLSearchParams(location.search).get('slow') === '1') sessionStorage.setItem('tn.slow', '1');
  await sleep(slow ? 1500 + Math.random() * 700 : 120 + Math.random() * 260, signal);
  const res = gas.handle_(JSON.parse(JSON.stringify(body)));
  if (!/\.(list|get|soDo|goiY|summary|doanhThuCongNo|tongQuan|danhMuc|phongTrong)$/.test(body.action)) save();
  return JSON.parse(JSON.stringify(res));
}

export function resetMock() { localStorage.removeItem(DB_KEY); gas = null; loading = null; }

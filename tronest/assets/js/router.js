// Hash router + route-level code splitting: mỗi trang là 1 ES module, nạp bằng import() khi vào route.
import { session } from './store.js';
import { renderShell, setActiveMenu } from './layout.js';
import { html, setHTML, emptyState } from './ui.js';

const STAFF = ['BGD', 'QLTN', 'KD', 'KT', 'KTV'];
const OFFICE = ['BGD', 'QLTN', 'KD', 'KT'];
const ALL = STAFF.concat(['KHACH']);

export const ROUTES = [
  { path: '/login', page: 'login', pub: true, bare: true },
  { path: '/dashboard', page: 'dashboard', roles: OFFICE },
  { path: '/toanha', page: 'toanha', roles: STAFF },
  { path: '/toanha/:id', page: 'sodo', roles: STAFF },
  { path: '/phong/:id', page: 'phong', roles: STAFF },
  { path: '/khachthue', page: 'khachthue', roles: OFFICE },
  { path: '/khachthue/:id', page: 'khachthue', roles: OFFICE },
  { path: '/hopdong', page: 'hopdong', roles: OFFICE },
  { path: '/hopdong/moi', page: 'hopdong-form', roles: ['BGD', 'KD'] },
  { path: '/hopdong/:id', page: 'hopdong-detail', roles: OFFICE },
  { path: '/chiso', page: 'chiso', roles: ['BGD', 'QLTN', 'KT'] },
  { path: '/hoadon', page: 'hoadon', roles: ['BGD', 'QLTN', 'KT', 'KD'] },
  { path: '/hoadon/:id', page: 'hoadon-detail', roles: ALL },
  { path: '/hoadon/:id/in', page: 'hoadon-print', roles: ALL },
  { path: '/baotri', page: 'baotri', roles: STAFF },
  { path: '/baotri/moi', page: 'baotri-form', roles: ALL },
  { path: '/baotri/:id', page: 'baotri-detail', roles: ALL },
  { path: '/baocao', page: 'baocao', roles: ['BGD', 'KT', 'QLTN'] },
  { path: '/caidat', page: 'caidat', roles: ['BGD'] },
  { path: '/caidat/:tab', page: 'caidat', roles: ['BGD'] },
  { path: '/thongbao', page: 'thongbao', roles: ALL },
  { path: '/cong', page: 'portal', roles: ['KHACH'] },
  { path: '/cong/:tab', page: 'portal', roles: ['KHACH'] }
];

export function homeOf(user) {
  if (!user) return '#/login';
  if (user.vaiTro === 'KHACH') return '#/cong';
  if (user.vaiTro === 'KTV') return '#/baotri';
  return '#/dashboard';
}

function resolve(hash) {
  const [pathPart, qs] = (hash.replace(/^#/, '') || '/').split('?');
  const path = pathPart || '/';
  for (const r of ROUTES) {
    const keys = [];
    const re = new RegExp('^' + r.path.replace(/:[^/]+/g, (m) => { keys.push(m.slice(1)); return '([^/]+)'; }) + '$');
    const m = path.match(re);
    if (m) {
      const params = {};
      keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
      return { route: r, params, query: Object.fromEntries(new URLSearchParams(qs || '')), path };
    }
  }
  return { route: null, params: {}, query: {}, path };
}

/* thanh tiến trình mảnh trên cùng */
const bar = () => document.getElementById('route-progress');
let barTimer;
function progressStart() {
  const b = bar(); if (!b) return;
  clearTimeout(barTimer);
  b.classList.add('active'); b.style.width = '0';
  requestAnimationFrame(() => { b.style.width = '35%'; barTimer = setTimeout(() => { b.style.width = '80%'; }, 350); });
}
function progressDone() {
  const b = bar(); if (!b) return;
  clearTimeout(barTimer);
  b.style.width = '100%';
  barTimer = setTimeout(() => { b.classList.remove('active'); b.style.width = '0'; }, 280);
}

let cleanup = null, navSeq = 0;
const modCache = {};

export async function navigate() {
  const seq = ++navSeq;
  const user = session.user();
  const { route, params, query, path } = resolve(location.hash);
  if (path === '/' || path === '') { location.replace(homeOf(user)); return; }
  if (!route) return show404();
  if (!route.pub && !user) { sessionStorage.setItem('tn.after', location.hash); location.hash = '#/login'; return; }
  if (route.pub && user && route.page === 'login') { location.replace(homeOf(user)); return; }
  if (route.roles && !route.roles.includes(user.vaiTro)) return show403(user);

  if (typeof cleanup === 'function') { try { cleanup(); } catch { /* bỏ qua */ } }
  cleanup = null;
  progressStart();
  let mod;
  try {
    mod = modCache[route.page] || (modCache[route.page] = await import(`./pages/${route.page}.js`));
  } catch (e) {
    progressDone();
    delete modCache[route.page];
    const el = route.bare ? document.getElementById('app') : renderShell(user);
    setHTML(el, html`<div class="container-xl">${emptyState({ img: 'server-down', title: 'Không tải được trang', text: 'Kiểm tra kết nối mạng rồi tải lại.', action: '<button class="btn btn-primary" onclick="location.reload()">Tải lại</button>' })}</div>`);
    return;
  }
  if (seq !== navSeq) return;
  progressDone();
  const el = route.bare ? document.getElementById('app') : renderShell(user);
  if (!route.bare) setActiveMenu(location.hash);
  window.scrollTo(0, 0);
  cleanup = await mod.default({ el, params, query, user, path });
}

function show404() {
  const user = session.user();
  const el = user ? renderShell(user) : document.getElementById('app');
  document.title = 'Không tìm thấy trang · TroNest';
  setHTML(el, html`<div class="container-xl">${emptyState({ img: 'page-not-found', title: 'Không tìm thấy trang', text: 'Đường dẫn không tồn tại hoặc đã bị thay đổi.', action: `<a class="btn btn-primary" href="${homeOf(user)}"><i class="ti ti-arrow-left me-1"></i>Về trang chính</a>` })}</div>`);
}

function show403(user) {
  const el = renderShell(user);
  setHTML(el, html`<div class="container-xl">${emptyState({ img: 'no-data', title: 'Bạn không có quyền truy cập', text: 'Chức năng này không dành cho vai trò của bạn.', action: `<a class="btn btn-primary" href="${homeOf(user)}">Về trang chính</a>` })}</div>`);
}

export function startRouter() {
  window.addEventListener('hashchange', navigate);
  navigate();
}

// Khung ứng dụng: navbar dọc (Tabler), header có chuông thông báo + menu người dùng, footer.
import { html, setHTML, label, fmt, esc } from './ui.js';
import { session } from './store.js';
import { api, isMock } from './api.js';
import { APP } from './config.js';

const STAFF = ['BGD', 'QLTN', 'KD', 'KT', 'KTV'];
const MENU = [
  { href: '#/dashboard', icon: 'layout-dashboard', text: 'Tổng quan', roles: ['BGD', 'QLTN', 'KD', 'KT'] },
  { href: '#/toanha', icon: 'building-community', text: 'Tòa nhà & phòng', roles: STAFF },
  { href: '#/khachthue', icon: 'users', text: 'Khách thuê', roles: ['BGD', 'QLTN', 'KD', 'KT'] },
  { href: '#/hopdong', icon: 'file-text', text: 'Hợp đồng', roles: ['BGD', 'QLTN', 'KD', 'KT'] },
  { href: '#/chiso', icon: 'gauge', text: 'Chỉ số điện nước', roles: ['BGD', 'QLTN', 'KT'] },
  { href: '#/hoadon', icon: 'receipt', text: 'Hóa đơn & thu tiền', roles: ['BGD', 'QLTN', 'KT', 'KD'] },
  { href: '#/baotri', icon: 'tool', text: 'Bảo trì – sự cố', roles: STAFF },
  { href: '#/baocao', icon: 'chart-bar', text: 'Báo cáo', roles: ['BGD', 'KT', 'QLTN'] },
  { href: '#/caidat', icon: 'settings', text: 'Cài đặt', roles: ['BGD'] },
  { href: '#/cong', icon: 'home', text: 'Phòng của tôi', roles: ['KHACH'] },
  { href: '#/cong/hoadon', icon: 'receipt', text: 'Hóa đơn của tôi', roles: ['KHACH'] },
  { href: '#/cong/baotri', icon: 'tool', text: 'Yêu cầu sửa chữa', roles: ['KHACH'] }
];

let shellUser = null, bellTimer = null;

export function renderShell(user) {
  const app = document.getElementById('app');
  if (shellUser !== user.id || !document.getElementById('page')) {
    shellUser = user.id;
    const items = MENU.filter((m) => m.roles.includes(user.vaiTro));
    const initials = user.ten.split(' ').slice(-2).map((w) => w[0]).join('');
    setHTML(app, html`<div class="page">
      <aside class="navbar navbar-vertical navbar-expand-lg tn-sidebar" data-bs-theme="dark">
        <div class="container-fluid">
          <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#sidebar-menu" aria-controls="sidebar-menu" aria-expanded="false" aria-label="Mở menu"><span class="navbar-toggler-icon"></span></button>
          <a href="${user.vaiTro === 'KHACH' ? '#/cong' : user.vaiTro === 'KTV' ? '#/baotri' : '#/dashboard'}" class="navbar-brand navbar-brand-autodark d-flex align-items-center gap-2 py-3">
            <span class="tn-logo"><i class="ti ti-building-community"></i></span><span>TroNest</span></a>
          <div class="navbar-nav flex-row d-lg-none">${bellHtml('m')}</div>
          <div class="collapse navbar-collapse" id="sidebar-menu">
            <ul class="navbar-nav pt-lg-2">
              <li class="tn-role mb-2 d-none d-lg-block">${label('ROLE', user.vaiTro)}${user.maToa ? ' · Tòa ' + user.maToa : ''}</li>
              ${items.map((m) => html`<li class="nav-item"><a class="nav-link" href="${m.href}" data-menu="${m.href}">
                <span class="nav-link-icon d-md-none d-lg-inline-block"><i class="ti ti-${m.icon} fs-2"></i></span><span class="nav-link-title">${m.text}</span></a></li>`)}
            </ul>
          </div>
        </div>
      </aside>
      <div class="page-wrapper">
        <header class="navbar navbar-expand-md d-none d-lg-flex d-print-none tn-topbar">
          <div class="container-xl">
            <div class="navbar-nav flex-row order-md-last align-items-center gap-1">
              ${isMock() ? html`<span class="badge bg-orange-lt me-2 tn-mock-badge" title="Dữ liệu mẫu chạy trên trình duyệt">Chế độ demo (mock)</span>` : ''}
              ${bellHtml('d')}
              <div class="nav-item dropdown">
                <a href="#" class="nav-link d-flex lh-1 text-reset p-0" data-bs-toggle="dropdown" aria-label="Tài khoản">
                  <span class="avatar avatar-sm bg-navy text-white">${initials}</span>
                  <div class="d-none d-xl-block ps-2"><div>${user.ten}</div><div class="mt-1 small text-secondary">${label('ROLE', user.vaiTro)}${user.maToa ? ' · Tòa ' + user.maToa : ''}</div></div>
                </a>
                <div class="dropdown-menu dropdown-menu-end dropdown-menu-arrow">
                  <span class="dropdown-header">${user.tenDangNhap}</span>
                  <a href="#/thongbao" class="dropdown-item"><i class="ti ti-bell me-2"></i>Thông báo</a>
                  <div class="dropdown-divider"></div>
                  <a href="#" class="dropdown-item text-danger" data-logout><i class="ti ti-logout me-2"></i>Đăng xuất</a>
                </div>
              </div>
            </div>
            <div class="text-secondary small d-none d-md-block"><i class="ti ti-calendar me-1"></i><span data-today></span></div>
          </div>
        </header>
        <main id="page"></main>
        <footer class="footer footer-transparent d-print-none">
          <div class="container-xl"><div class="row text-center align-items-center flex-row-reverse">
            <div class="col-12 col-lg-auto mt-3 mt-lg-0 text-secondary small">${APP.footer}</div>
          </div></div>
        </footer>
      </div></div>`);
    app.querySelectorAll('[data-logout]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); logout(); }; });
    const t = app.querySelector('[data-today]');
    if (t) t.textContent = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });
    const ul = app.querySelector('#sidebar-menu .navbar-nav');
    ul.insertAdjacentHTML('beforeend', `<li class="nav-item d-lg-none mt-2"><span class="tn-role">${esc(user.ten)} · ${esc(label('ROLE', user.vaiTro))}</span></li><li class="nav-item d-lg-none"><a class="nav-link" href="#" data-logout2><span class="nav-link-icon"><i class="ti ti-logout fs-2"></i></span><span class="nav-link-title">Đăng xuất</span></a></li>`);
    ul.querySelector('[data-logout2]').onclick = (e) => { e.preventDefault(); logout(); };
    initBell();
  }
  const page = document.getElementById('page');
  page.innerHTML = '';
  // đóng menu mobile sau khi chọn
  const col = document.getElementById('sidebar-menu');
  if (col?.classList.contains('show')) col.classList.remove('show');
  return page;
}

export function setActiveMenu(hash) {
  const links = document.querySelectorAll('[data-menu]');
  let best = null;
  links.forEach((a) => { a.classList.remove('active'); const h = a.dataset.menu; if (hash.startsWith(h) && (!best || h.length > best.dataset.menu.length)) best = a; });
  if (best) best.classList.add('active');
}

export async function logout() {
  try { await api('auth.logout', {}, { silent: true }); } catch { /* bỏ qua */ }
  clearInterval(bellTimer);
  session.clear();
  shellUser = null;
  location.hash = '#/login';
}

/* ---------- chuông thông báo (đọc THONG_BAO) ---------- */
function bellHtml(k) {
  return html`<div class="nav-item dropdown me-2">
    <a href="#" class="nav-link px-2 position-relative" data-bs-toggle="dropdown" data-bs-auto-close="outside" aria-label="Thông báo" data-bell="${k}">
      <i class="ti ti-bell fs-2"></i><span class="badge bg-red badge-notification badge-blink d-none" data-bell-count></span></a>
    <div class="dropdown-menu dropdown-menu-arrow dropdown-menu-end dropdown-menu-card notif-menu">
      <div class="card"><div class="card-header d-flex"><h3 class="card-title">Thông báo</h3>
        <a href="#" class="ms-auto small" data-read-all>Đánh dấu đã đọc</a></div>
        <div class="list-group list-group-flush list-group-hoverable" data-bell-list style="max-height:360px;overflow:auto"></div>
        <div class="card-footer text-center py-2"><a href="#/thongbao" class="small">Xem tất cả</a></div></div>
    </div></div>`;
}

const TB_ICON = { HD_SAP_HET_HAN: ['file-alert', 'orange'], NO_QUA_HAN: ['cash-off', 'red'], BAO_TRI: ['tool', 'blue'] };

export function notifItem(t) {
  const [ic, c] = TB_ICON[t.Loai] || ['bell', 'secondary'];
  return html`<a href="${t.LienKet || '#/thongbao'}" class="list-group-item list-group-item-action ${t.DaDoc ? '' : 'notif-unread'}" data-tb="${t.MaTB_TB}">
    <div class="d-flex gap-2"><span class="avatar avatar-sm bg-${c}-lt"><i class="ti ti-${ic}"></i></span>
    <div class="flex-fill text-truncate-2"><div class="text-body">${t.NoiDung}</div><div class="text-secondary small">${fmt.dateTime(t.ThoiDiem)}</div></div>
    ${t.DaDoc ? '' : html`<span class="status-dot status-dot-animated bg-red d-block mt-2"></span>`}</div></a>`;
}

async function refreshBell() {
  try {
    const r = await api('thongbao.list', { pageSize: 8 }, { raw: true, silent: true });
    document.querySelectorAll('[data-bell-count]').forEach((b) => {
      b.textContent = r.meta.unread > 99 ? '99+' : r.meta.unread;
      b.classList.toggle('d-none', !r.meta.unread);
    });
    document.querySelectorAll('[data-bell-list]').forEach((l) => {
      setHTML(l, r.data.length ? html`${r.data.map(notifItem)}` : html`<div class="text-center text-secondary py-4 small">Không có thông báo</div>`);
      l.querySelectorAll('[data-tb]').forEach((a) => { a.addEventListener('click', () => api('thongbao.doc', { ids: [Number(a.dataset.tb)] }, { silent: true }).then(refreshBell).catch(() => { })); });
    });
  } catch { /* chuông không chặn trang */ }
}

function initBell() {
  clearInterval(bellTimer);
  document.querySelectorAll('[data-bell-list]').forEach((l) => setHTML(l, html`<div class="p-3 placeholder-glow">${[8, 10, 7].map((c) => html`<div class="mb-2"><span class="placeholder col-${c}"></span></div>`)}</div>`));
  document.querySelectorAll('[data-read-all]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); api('thongbao.doc', {}, { silent: true }).then(refreshBell); }; });
  setTimeout(refreshBell, 600);
  bellTimer = setInterval(refreshBell, 60000);
}
export { refreshBell };

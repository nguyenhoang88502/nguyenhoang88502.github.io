import { api, apiConfigured, isMock } from '../api.js';
import { session } from '../store.js';
import { html, setHTML, formData, setBusy, showFormError } from '../ui.js';
import { homeOf } from '../router.js';
import { APP } from '../config.js';

const DEMO = [['bgd', 'Ban giám đốc'], ['qltn.a', 'QL tòa A'], ['kd1', 'Kinh doanh'], ['ketoan', 'Kế toán'], ['ktv1', 'Kỹ thuật'], ['khach01', 'Khách thuê']];

export default async function ({ el }) {
  document.title = 'Đăng nhập · TroNest';
  const ok = apiConfigured();
  setHTML(el, html`<div class="login-wrap">
    <section class="login-hero">
      <img class="bg" src="assets/img/login-bg.webp" alt="" width="1200" height="699" decoding="async" fetchpriority="high">
      <div class="hero-text">
        <div class="d-flex align-items-center gap-2 mb-3"><span class="tn-logo"><i class="ti ti-building-community"></i></span><span class="h2 m-0 text-white">TroNest</span></div>
        <h1>Quản lý chuỗi phòng trọ & căn hộ dịch vụ</h1>
        <p class="hero-sub opacity-75 mb-0">Hợp đồng · Điện nước · Hóa đơn · Công nợ · Bảo trì — một nơi cho cả 4 tòa nhà.</p>
      </div>
    </section>
    <section class="login-panel">
      <div class="login-card">
        <div class="card card-md"><div class="card-body">
          <h2 class="h2 text-center mb-1">Đăng nhập</h2>
          <p class="text-center text-secondary mb-4">Nhân viên và khách thuê dùng chung cổng này</p>
          <div data-err></div>
          ${ok ? '' : html`<div class="alert alert-warning"><b>Chưa cấu hình API.</b> Mở <a href="?mock=1#/login">chế độ demo (mock)</a> để dùng dữ liệu mẫu.</div>`}
          <form autocomplete="on" novalidate>
            <div class="mb-3"><label class="form-label" for="u">Tên đăng nhập</label>
              <input id="u" name="TenDangNhap" class="form-control" placeholder="vd: bgd" autocomplete="username" required autofocus></div>
            <div class="mb-2"><label class="form-label" for="p">Mật khẩu</label>
              <div class="input-group input-group-flat"><input id="p" name="MatKhau" type="password" class="form-control" placeholder="Mật khẩu" autocomplete="current-password" required>
              <span class="input-group-text"><a href="#" class="link-secondary" data-eye title="Hiện mật khẩu"><i class="ti ti-eye"></i></a></span></div></div>
            <div class="form-footer"><button type="submit" class="btn btn-primary w-100" ${ok ? '' : 'disabled'}><i class="ti ti-login-2 me-1"></i>Đăng nhập</button></div>
          </form>
        </div></div>
        <div class="card mt-3"><div class="card-body py-3">
          <div class="text-secondary small mb-2"><i class="ti ti-info-circle me-1"></i>Tài khoản demo (mật khẩu <code>123456</code>)${isMock() ? html`<span class="tn-mock-badge"> · dữ liệu mock</span>` : ''}:</div>
          <div class="d-flex flex-wrap gap-1 demo-accounts">${DEMO.map(([u, t]) => html`<button type="button" class="btn btn-sm btn-outline-secondary" data-demo="${u}" title="${t}">${u}</button>`)}</div>
        </div></div>
        <div class="text-center text-secondary small mt-3">${APP.footer}</div>
      </div>
    </section></div>`);
  const form = el.querySelector('form');
  el.querySelector('[data-eye]').onclick = (e) => { e.preventDefault(); const p = form.MatKhau; p.type = p.type === 'password' ? 'text' : 'password'; };
  el.querySelectorAll('[data-demo]').forEach((b) => { b.onclick = () => { form.TenDangNhap.value = b.dataset.demo; form.MatKhau.value = '123456'; form.requestSubmit(); }; });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const d = formData(form);
    const errEl = el.querySelector('[data-err]');
    if (!d.TenDangNhap || !d.MatKhau) return showFormError(errEl, { message: 'Vui lòng nhập tên đăng nhập và mật khẩu' });
    const btn = form.querySelector('[type=submit]');
    setBusy(btn, true, 'Đang đăng nhập…');
    try {
      const r = await api('auth.login', d, { silent: true });
      session.set(r);
      const after = sessionStorage.getItem('tn.after');
      sessionStorage.removeItem('tn.after');
      location.hash = after && !after.includes('login') ? after : homeOf(r.user);
    } catch (err) {
      showFormError(errEl, err);
      setBusy(btn, false);
    }
  };
}

// Wrapper gọi API: 1 endpoint POST text/plain (tránh CORS preflight), timeout, retry 1 lần (đọc),
// hủy bằng AbortController, toast lỗi, tự đăng xuất khi token hết hạn. Hỗ trợ mock (?mock=1).
import { API_URL, APP } from './config.js';
import { session } from './store.js';
import { toast } from './ui.js';

export class ApiError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const READ = /\.(list|get|soDo|goiY|summary|doanhThuCongNo|tongQuan|me|danhMuc|phongTrong|login)$/;

export function isMock() {
  const q = new URLSearchParams(location.search);
  if (q.get('mock') === '0') { sessionStorage.removeItem('tn.mock'); return false; }
  if (q.has('mock')) sessionStorage.setItem('tn.mock', '1');
  return sessionStorage.getItem('tn.mock') === '1';
}

export function apiConfigured() { return !!API_URL || isMock(); }

async function httpCall(body, signal) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(new DOMException('timeout', 'TimeoutError')), APP.timeoutMs);
  const onAbort = () => ctl.abort(signal.reason);
  signal?.addEventListener('abort', onAbort);
  try {
    const r = await fetch(API_URL, {
      method: 'POST', body: JSON.stringify(body), signal: ctl.signal, redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

let mockMod = null;
async function mockCall(body, signal) {
  mockMod = mockMod || await import('./mock/mock-api.js');
  return mockMod.mockCall(body, signal);
}

/**
 * api(action, payload, { signal, silent, raw })
 *  - raw: trả {data, meta} (dùng cho danh sách phân trang)
 *  - silent: không tự toast lỗi nghiệp vụ (form tự hiển thị)
 */
export async function api(action, payload = {}, opts = {}) {
  if (!apiConfigured()) throw new ApiError('NO_API', 'Chưa cấu hình API_URL. Mở app với ?mock=1 để chạy dữ liệu mẫu.');
  const body = { action, token: session.token(), payload };
  for (let attempt = 0; ; attempt++) {
    try {
      const res = isMock() ? await mockCall(body, opts.signal) : await httpCall(body, opts.signal);
      if (!res.ok) {
        const e = new ApiError(res.error.code, res.error.message);
        if (e.code === 'AUTH_EXPIRED' || e.code === 'AUTH_REQUIRED') {
          session.clear();
          toast('warning', e.message);
          if (!location.hash.startsWith('#/login')) location.hash = '#/login';
        } else if (!opts.silent) toast('danger', e.message);
        throw e;
      }
      return opts.raw ? { data: res.data, meta: res.meta } : res.data;
    } catch (e) {
      if (e instanceof ApiError) throw e;
      if (opts.signal?.aborted) throw new ApiError('ABORTED', 'Đã hủy');
      if (attempt < 1 && READ.test(action)) continue;          // thử lại 1 lần với thao tác đọc
      const ne = new ApiError('NETWORK', e?.name === 'TimeoutError' || /timeout/i.test(String(e?.message))
        ? 'Máy chủ phản hồi quá lâu, vui lòng thử lại.' : 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
      if (!opts.silent) toast('danger', ne.message);
      throw ne;
    }
  }
}

export const apiList = (entity, params = {}, opts = {}) => api(entity + '.list', params, { ...opts, raw: true });

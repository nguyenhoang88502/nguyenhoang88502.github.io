// Danh mục ít đổi (tòa, dịch vụ, đơn giá, KTV): cache sessionStorage TTL 5 phút, stale-while-revalidate.
import { api } from './api.js';
import { swr, invalidate } from './store.js';

export const danhMuc = (onUpdate) => swr('danhMuc', () => api('meta.danhMuc', {}, { silent: true }), { onUpdate });
export const clearDanhMuc = () => invalidate('danhMuc');

export const TOA_IMG = { A: 'assets/img/toa-a.webp', B: 'assets/img/toa-b.webp', C: 'assets/img/toa-c.webp', D: 'assets/img/toa-d.webp' };
export const toaImg = (ma) => TOA_IMG[ma] || 'assets/img/toa-a.webp';

/** Ô chọn tòa (QLTN/KTV bị khóa về tòa của mình). */
export function toaOptions(toas, user, selected, allLabel = 'Tất cả tòa') {
  const locked = user && (user.vaiTro === 'QLTN' || user.vaiTro === 'KTV');
  const list = locked ? toas.filter((t) => t.MaToa === user.maToa) : toas;
  return (locked ? '' : `<option value="">${allLabel}</option>`) +
    list.map((t) => `<option value="${t.MaToa}" ${t.MaToa === selected ? 'selected' : ''}>${t.TenToa}</option>`).join('');
}

/** Lấy tham số query trên hash, cập nhật không reload. */
export function setQuery(params) {
  const [p, qs] = location.hash.split('?');
  const q = new URLSearchParams(qs || '');
  Object.entries(params).forEach(([k, v]) => { if (v === '' || v == null) q.delete(k); else q.set(k, v); });
  const s = q.toString();
  history.replaceState(null, '', location.pathname + location.search + p + (s ? '?' + s : ''));
}

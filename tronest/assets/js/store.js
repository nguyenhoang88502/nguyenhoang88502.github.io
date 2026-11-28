// Phiên đăng nhập (localStorage) + cache danh mục (sessionStorage, TTL, stale-while-revalidate)
import { APP } from './config.js';

const SKEY = 'tn.session';

export const session = {
  get() { try { return JSON.parse(localStorage.getItem(SKEY)) || null; } catch { return null; } },
  token() { return this.get()?.token || ''; },
  user() { return this.get()?.user || null; },
  set(s) { localStorage.setItem(SKEY, JSON.stringify(s)); },
  clear() { localStorage.removeItem(SKEY); Object.keys(sessionStorage).filter((k) => k.startsWith('tn.c.')).forEach((k) => sessionStorage.removeItem(k)); }
};

/**
 * Stale-while-revalidate: có cache => trả ngay; nếu cache cũ hơn TTL thì tải ngầm và gọi onUpdate khi dữ liệu đổi.
 */
export async function swr(key, loader, { ttl = APP.catalogTtlMs, onUpdate } = {}) {
  const k = 'tn.c.' + key;
  let hit = null;
  try { hit = JSON.parse(sessionStorage.getItem(k)); } catch { /* bỏ qua */ }
  const save = (data) => { try { sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), data })); } catch { /* đầy bộ nhớ */ } };
  if (hit) {
    if (Date.now() - hit.t > ttl) {
      loader().then((data) => {
        save(data);
        if (onUpdate && JSON.stringify(data) !== JSON.stringify(hit.data)) onUpdate(data);
      }).catch(() => { /* giữ cache cũ */ });
    }
    return hit.data;
  }
  const data = await loader();
  save(data);
  return data;
}

export function invalidate(key) { sessionStorage.removeItem('tn.c.' + key); }

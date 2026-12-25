// Bật/tắt giao diện 3D trên từng máy. Tách riêng để trang chưa cần 3D thì không phải nạp thư viện vẽ.
const KEY = '3d'; // 'tat': người dùng tắt · 'cham:<lúc>': máy vẽ quá chậm nên web tự tắt, bảy ngày sau thử lại · 'ep': luôn bật (dùng khi kiểm thử)
const get = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let gl = null;
function hasWebGL() { if (gl === null) { try { const c = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: get() !== 'ep' }); gl = !!c; c?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { gl = false; } } return gl; }
/** Trả về false, true hoặc 'ep'. */
export function allow3d() { const v = get(); if (v === 'tat' || (v?.startsWith('cham') && Date.now() - Number(v.slice(5)) < 7 * 864e5)) return false; if (v !== 'ep' && (navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory < 2))) return false; return hasWebGL() && (v === 'ep' ? 'ep' : true); }
export const canTry3d = () => hasWebGL();
export function stop3d(why = 'tat') { try { localStorage.setItem(KEY, why === 'cham' ? `cham:${Date.now()}` : why); } catch { /* máy chặn lưu */ } }
export function start3d() { try { localStorage.removeItem(KEY); } catch { /* máy chặn lưu */ } }

let lib = null;
/** Nạp sân khấu 3D khi cần tới; lỗi mạng thì trả về null và trang giữ hình phẳng. */
export const stage = () => (lib ||= import('./san-3d.js').catch((e) => { console.warn('3D', e); lib = null; return null; }));
export const use3d = () => { const on = !!allow3d(); document.documentElement.classList.toggle('co-3d', on); return on; };
const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 250));

/** Hình tò he ở đầu trang. Mỗi trang tự vẽ lại nội dung nhiều lần nên phải theo dõi để gắn hình trở lại. */
let again = null;
export function headFigure(host, id, src) {
  const fig = document.createElement('div'); fig.className = 'ph-fig'; fig.setAttribute('aria-hidden', 'true'); fig.innerHTML = `<img src="${src}" alt="" draggable="false">`; let asked = false; let off = false; const fresh = !!lib;
  const show = (done) => stage().then((m) => { if (m && !off && fig.isConnected && use3d()) m.showFigure(fig, id, { done }); });
  const put = () => {
    const h = host.querySelector('.page > .page-head'); if (!h || fig.parentElement === h || h.querySelector(':scope > .row > .avatar')) return; h.prepend(fig);
    if (!asked && use3d()) { asked = true; if (fresh) { fig.classList.add('cho'); setTimeout(() => fig.classList.remove('cho'), 1200); show(false); } else idle(() => show(true)); }
  };
  const mo = new MutationObserver(put); mo.observe(host, { childList: true, subtree: true }); put(); again = () => { if (fig.isConnected && use3d()) show(true); };
  return () => { off = true; again = null; mo.disconnect(); lib?.then((m) => m?.unmount(fig)); };
}
/** Trả khung vẽ về đầu trang sau khi nơi khác dùng xong. */
export const backToHead = () => again?.();

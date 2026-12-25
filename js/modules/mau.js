// "Màu của em": mỗi người tự chọn tông màu giao diện. Lưu trên máy theo từng tài khoản, không ghi lên Firebase.
import { html, modal, on, $$ } from './ui.js';
import { burst, originOf } from './fx.js';
import { chin } from './san-truong.js';
import { allow3d, canTry3d, start3d, stop3d, use3d, backToHead, stage } from './ba-chieu.js';

/** Mã khớp với [data-mau='…'] trong css/effects.css. Mục đầu là màu mặc định. */
export const THEMES = [
  { id: 'muc-tim', name: 'Mực tím', emoji: '🖋️' },
  { id: 'phuong-do', name: 'Phượng đỏ', emoji: '🌺' },
  { id: 'nang-vang', name: 'Nắng vàng', emoji: '🌻' },
  { id: 'dai-duong', name: 'Đại dương', emoji: '🌊' },
  { id: 'hoang-hon', name: 'Hoàng hôn', emoji: '🌇' },
  { id: 'keo-ngot', name: 'Kẹo ngọt', emoji: '🍬' },
  { id: 'rung-xanh', name: 'Rừng xanh', emoji: '🌿' },
  { id: 'bien-ngoc', name: 'Biển ngọc', emoji: '🐬' },
  { id: 'ca-tinh', name: 'Cá tính', emoji: '🎧' }
];
const DEFAULT = THEMES[0].id;
const root = document.documentElement;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* máy chặn lưu: chỉ áp dụng cho lần mở này */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* bỏ qua */ } }
};
export const currentMau = () => root.dataset.mau || DEFAULT;

/** Màu thanh trạng thái của trình duyệt điện thoại: nối liền với thanh trên cùng của trang. */
export function syncThemeColor() {
  const bar = document.querySelector('.topbar') || document.querySelector('.yard');
  const c = bar ? (bar.className === 'topbar' ? getComputedStyle(bar).backgroundColor : getComputedStyle(bar).getPropertyValue('--sky1').trim()) : getComputedStyle(root).getPropertyValue('--mau1').trim() || '#5a2fe0';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', c);
}
function apply(id) {
  if (id && id !== DEFAULT && THEMES.some((t) => t.id === id)) { root.dataset.mau = id; store.set('mau', id); } else { delete root.dataset.mau; store.del('mau'); }
  syncThemeColor(); window.dispatchEvent(new Event('app:mau'));
}
/** Sau khi đăng nhập: dùng màu của đúng tài khoản này (nhiều em có thể dùng chung một máy). */
export const applyUserMau = (uid) => apply(store.get(`mau:${uid}`));
/** Đăng xuất: trang đăng nhập trở về màu chung của lớp. */
export const resetMau = () => apply(null);

export const mauLabel = (role) => (role === 'student' ? 'Màu của em' : 'Màu giao diện');
export function openMauPicker(user) {
  const em = user.role === 'student';
  const m = modal({
    title: `🎨 ${mauLabel(user.role)}`,
    body: html`<p class="muted small">Lớp 9 có 9 màu. Bấm vào Chín ${em ? 'em' : 'cô'} thích, web đổi màu theo ngay. Lựa chọn được lưu trên máy này và chỉ ${em ? 'em' : 'bạn'} thấy.</p>
      <div class="mau-grid" role="group" aria-label="Chọn tông màu">${THEMES.map((t) => html`<button class="mau-btn" data-pick="${t.id}" aria-pressed="${String(t.id === currentMau())}" ${t.id === currentMau() ? 'autofocus' : ''}>
        <span class="mau-chip" data-mau="${t.id}" aria-hidden="true">${chin()}</span><b>${t.name}</b></button>`)}</div>
      ${canTry3d() ? html`<label class="check" style="margin-top:14px"><input type="checkbox" id="bat3d" ${allow3d() ? 'checked' : ''}> <span>Hình 3D chuyển động <small>(tắt đi nếu máy chạy chậm hoặc nhanh hết pin)</small></span></label>` : ''}`,
    actions: html`<button class="btn btn-primary" data-close>Xong</button>`
  });
  m.el.querySelector('#bat3d')?.addEventListener('change', async (e) => {
    if (e.target.checked) start3d(); else { stop3d(); (await stage())?.unmount(); }
    e.target.checked = use3d(); if (e.target.checked) { backToHead(); window.dispatchEvent(new Event('app:3d')); }
  });
  on(m.el, 'click', '[data-pick]', (e, t) => {
    const changed = t.dataset.pick !== currentMau();
    store.set(`mau:${user.uid}`, t.dataset.pick);
    apply(t.dataset.pick);
    $$('[data-pick]', m.el).forEach((b) => b.setAttribute('aria-pressed', b === t));
    if (changed) burst(originOf(t), [THEMES.find((x) => x.id === t.dataset.pick).emoji, '✨'], { count: 7 });
  });
}

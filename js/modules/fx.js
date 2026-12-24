// Hiệu ứng nhỏ khi tương tác. Tôn trọng cài đặt "giảm chuyển động" của máy.
import { confetti } from './confetti.js';

export const calmMode = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Tâm của nút bấm; lấy trước khi vẽ lại trang vì nút cũ sẽ bị thay. */
export function originOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
/** Vài biểu tượng bay lên rồi tan từ vị trí vừa bấm. */
export function burst(at, items, { count = 9, spread = 90, rise = 130, size = 24, duration = 1100 } = {}) {
  if (calmMode() || !at) return;
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    s.className = 'fx'; s.setAttribute('aria-hidden', 'true');
    s.textContent = items[i % items.length];
    s.style.cssText = `left:${at.x}px;top:${at.y}px;font-size:${size * (0.7 + Math.random() * 0.6)}px;color:var(--ok)`;
    document.body.append(s);
    const dx = (Math.random() - 0.5) * 2 * spread; const dy = -rise * (0.55 + Math.random() * 0.6); const rot = (Math.random() - 0.5) * 70;
    const a = s.animate([
      { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
      { transform: `translate(calc(-50% + ${dx * 0.6}px), calc(-50% + ${dy * 0.7}px)) scale(1.15) rotate(${rot * 0.6}deg)`, opacity: 1, offset: 0.35 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.85) rotate(${rot}deg)`, opacity: 0 }
    ], { duration: duration * (0.8 + Math.random() * 0.4), delay: i * 25, easing: 'ease-out', fill: 'both' });
    a.onfinish = a.oncancel = () => s.remove();
  }
}
/** Số trong ô thống kê chạy từ 0 lên. Chỉ áp dụng cho số nguyên và luôn trả lại đúng chữ ban đầu. */
export function countUp(root) {
  if (calmMode() || document.hidden) return;
  root.querySelectorAll('.stat-value').forEach((el) => {
    const text = el.textContent; const m = /^([+−-]?)(\d{1,5})$/.exec(text.trim());
    if (el.children.length || !m || Number(m[2]) < 2) return;
    const end = Number(m[2]); const t0 = performance.now(); const ms = 700; let last = text;
    const tick = (t) => {
      if (!el.isConnected || el.textContent !== last) return; // trang vừa cập nhật số mới: không ghi đè
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      last = k < 1 ? m[1] + Math.round(end * (1 - (1 - k) ** 3)) : text;
      el.textContent = last;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
/** Trả về true đúng một lần cho mỗi khóa trên máy này (ví dụ mỗi tuần, mỗi ngày). */
export function firstTime(key) {
  const k = `fx:${key}`;
  try { if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); return true; } catch { return false; }
}
export const celebrate = () => confetti({ duration: 2600, count: 110 });

// Hiệu ứng pháo giấy bằng canvas (tôn trọng chế độ giảm chuyển động).
const COLORS = ['#2563eb', '#f5a524', '#ef4444', '#10b981', '#a855f7', '#f472b6', '#facc15'];

export function confetti({ duration = 3500, count = 160 } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const c = document.createElement('canvas');
  c.className = 'confetti';
  document.body.append(c);
  const ctx = c.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const resize = () => { c.width = innerWidth * dpr; c.height = innerHeight * dpr; };
  resize();
  const parts = Array.from({ length: count }, () => ({
    x: Math.random() * c.width, y: -Math.random() * c.height * 0.6,
    w: (6 + Math.random() * 8) * dpr, h: (8 + Math.random() * 10) * dpr,
    vx: (Math.random() - 0.5) * 3 * dpr, vy: (2 + Math.random() * 4) * dpr,
    rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
    color: COLORS[Math.floor(Math.random() * COLORS.length)]
  }));
  const start = performance.now();
  let raf;
  const tick = (t) => {
    ctx.clearRect(0, 0, c.width, c.height);
    const fade = Math.max(0, 1 - Math.max(0, t - start - duration + 800) / 800);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.vy += 0.03 * dpr;
      if (p.y > c.height && t - start < duration - 800) { p.y = -20; p.x = Math.random() * c.width; p.vy = (2 + Math.random() * 3) * dpr; }
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    if (t - start < duration) raf = requestAnimationFrame(tick); else c.remove();
  };
  raf = requestAnimationFrame(tick);
  window.addEventListener('resize', resize, { once: true });
  return () => { cancelAnimationFrame(raf); c.remove(); };
}

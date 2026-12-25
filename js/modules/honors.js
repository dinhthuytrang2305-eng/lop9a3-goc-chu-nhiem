// Vinh danh tự gợi ý: Tổ xuất sắc tuần, Ngôi sao tháng, Học sinh tiến bộ vượt bậc (+ trình chiếu có pháo giấy).
import { where } from '../firebase.js';
import { html, setHTML, $, on, emptyState, fmtPoints, fmtMonth, addDays, addMonths, monthOf, todayKey, esc } from './ui.js';
import { list, getStudents, groupName, weekLabel, currentWeek } from './store.js';
import { getBoard } from './scoring.js';
import { confetti } from './confetti.js';
import { stage, use3d, backToHead } from './ba-chieu.js';

const FIGURE = { '🏆': 'cup', '🌟': '/vinh-danh', '⭐': '/vinh-danh', '✨': '/vinh-danh', '🚀': '/thong-ke', '🌻': '/guong-tot' };

export async function render(ctx) {
  const { el, query } = ctx;
  const [board, students] = await Promise.all([getBoard(), getStudents()]);
  const honors = board.honors || { weekly: {}, monthly: {} };
  const weeksWithData = Object.keys(honors.weekly || {}).sort().filter((w) => w <= currentWeek());
  const wk = query.get('w') || weeksWithData[weeksWithData.length - 1] || currentWeek();
  const months = Object.keys(honors.monthly || {}).sort();
  const thisMonth = monthOf(todayKey());
  const mk = query.get('m') || (months.includes(thisMonth) ? thisMonth : months[months.length - 1]) || thisMonth;
  const weekly = honors.weekly?.[wk];
  const monthly = honors.monthly?.[mk] || { stars: [], progress: [] };
  let deeds = [];
  try { deeds = (await list('goodDeeds', where('status', '==', 'approved'))).sort((a, b) => (b.heartCount || 0) - (a.heartCount || 0)).slice(0, 3); } catch { /* bỏ qua */ }
  const slides = [];
  if (weekly) slides.push({ emoji: '🏆', title: `Tổ xuất sắc · ${weekLabel(wk)}`, name: weekly.groups.map((g) => groupName(g)).join(' & '), sub: `${fmtPoints(weekly.points)} điểm thi đua` });
  monthly.stars.forEach((s, i) => slides.push({ emoji: ['🌟', '⭐', '✨'][i] || '⭐', title: `Ngôi sao ${fmtMonth(mk).toLowerCase()}`, name: s.name, sub: `${fmtPoints(s.points)} điểm thi đua` }));
  monthly.progress.forEach((s) => slides.push({ emoji: '🚀', title: 'Học sinh tiến bộ vượt bậc', name: s.name, sub: `Tăng ${s.delta} điểm so với tháng trước (${fmtPoints(s.from)} → ${fmtPoints(s.to)})` }));
  deeds.forEach((d) => slides.push({ emoji: '🌻', title: 'Gương tốt việc tốt', name: d.nomineeName, sub: d.content }));

  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>Vinh danh</h2><p>Ghi nhận những nỗ lực đáng tự hào của lớp mình.</p></div>
      ${slides.length ? html`<button class="btn btn-accent btn-lg" id="btnShow">🎬 Trình chiếu vinh danh</button>` : ''}</div>
    <div class="grid">
      <div class="stack">
        <div class="row-between"><h3 style="margin:0">🏆 Tổ xuất sắc tuần</h3>
          <div class="week-pick"><a class="icon-btn" href="#/vinh-danh?w=${addDays(wk, -7)}&m=${mk}" aria-label="Tuần trước">‹</a><span>${weekLabel(wk)}</span><a class="icon-btn" href="#/vinh-danh?w=${addDays(wk, 7)}&m=${mk}" aria-label="Tuần sau">›</a></div></div>
        ${weekly ? html`<div class="honor-card"><div class="honor-emoji">🏆</div><div class="honor-title">Tổ xuất sắc</div>
          <div class="honor-name">${weekly.groups.map((g) => groupName(g)).join(' & ')}</div><div class="muted">${fmtPoints(weekly.points)} điểm thi đua</div></div>`
          : html`<div class="card">${emptyState('🏆', 'Tuần này chưa có kết quả thi đua.')}</div>`}
      </div>
      <div class="stack">
        <div class="row-between"><h3 style="margin:0">🌟 Ngôi sao tháng</h3>
          <div class="week-pick"><a class="icon-btn" href="#/vinh-danh?w=${wk}&m=${addMonths(mk, -1)}" aria-label="Tháng trước">‹</a><span>${fmtMonth(mk)}</span><a class="icon-btn" href="#/vinh-danh?w=${wk}&m=${addMonths(mk, 1)}" aria-label="Tháng sau">›</a></div></div>
        ${monthly.stars.length ? monthly.stars.map((s, i) => html`<div class="honor-card"><div class="honor-emoji">${['🌟', '⭐', '✨'][i] || '⭐'}</div><div class="honor-title">Ngôi sao ${fmtMonth(mk).toLowerCase()}</div><div class="honor-name">${s.name}</div><div class="muted">${fmtPoints(s.points)} điểm</div></div>`)
          : html`<div class="card">${emptyState('🌟', 'Chưa có ngôi sao của tháng này.')}</div>`}
      </div>
      <div class="stack">
        <h3 style="margin:0">🚀 Tiến bộ vượt bậc <small class="muted">(so với tháng trước)</small></h3>
        ${monthly.progress.length ? monthly.progress.map((s) => html`<div class="honor-card"><div class="honor-emoji">🚀</div><div class="honor-title">Tiến bộ vượt bậc</div><div class="honor-name">${s.name}</div><div class="muted">Tăng ${s.delta} điểm (${fmtPoints(s.from)} → ${fmtPoints(s.to)})</div></div>`)
          : html`<div class="card">${emptyState('🚀', 'Chưa có gợi ý (cần dữ liệu của 2 tháng liên tiếp).')}</div>`}
      </div>
      ${deeds.length ? html`<div class="stack"><h3 style="margin:0">🌻 Gương tốt được yêu thích</h3>
        ${deeds.map((d) => html`<div class="honor-card"><div class="honor-emoji">🌻</div><div class="honor-name">${d.nomineeName}</div><div class="muted">${d.content}</div><div class="small">❤️ ${d.heartCount || 0}</div></div>`)}</div>` : ''}
    </div>
    <p class="muted small" style="margin-top:16px">Danh sách vinh danh được web tự gợi ý từ điểm thi đua (Ngôi sao: điểm cao nhất tháng; Tiến bộ: tăng ít nhất 5 điểm so với tháng trước).</p>
  </div>`);
  $('#btnShow', el)?.addEventListener('click', () => stageShow(slides));
}

/** Trình chiếu toàn màn hình, mỗi trang có pháo giấy. */
export function stageShow(slides) {
  let i = 0; let timer = null; let stopConfetti = () => {};
  const box = document.createElement('div');
  box.className = 'stage-show';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Trình chiếu vinh danh');
  document.body.append(box);
  document.documentElement.requestFullscreen?.().catch(() => {});
  const show = () => {
    const s = slides[i];
    const in3d = use3d();
    box.innerHTML = String(html`<div><div class="${in3d ? 'stage-fig' : 'honor-emoji'}">${in3d ? '' : s.emoji}</div><div class="honor-title">${s.title}</div>
      <div class="honor-name">${s.name}</div><p style="font-size:clamp(1rem,2vw,1.5rem);opacity:.9;max-width:900px;margin:12px auto 0">${s.sub}</p></div>
      <div class="stage-ctrl"><button class="btn" data-a="prev">‹ Trước</button><span style="align-self:center">${i + 1}/${slides.length}</span>
      <button class="btn" data-a="play">${timer ? '⏸ Dừng' : '▶ Tự chạy'}</button><button class="btn" data-a="next">Sau ›</button><button class="btn" data-a="close">✕ Đóng</button></div>`);
    if (in3d) stage().then((m) => { const f = box.querySelector('.stage-fig'); if (f?.isConnected) { if (m) m.showFigure(f, FIGURE[s.emoji] || 'cup', { stick: false, spin: 1.2 }); else f.outerHTML = `<div class="honor-emoji">${s.emoji}</div>`; } });
    stopConfetti(); stopConfetti = confetti();
  };
  const next = () => { i = (i + 1) % slides.length; show(); };
  const prev = () => { i = (i - 1 + slides.length) % slides.length; show(); };
  const close = () => { clearInterval(timer); stopConfetti(); box.remove(); backToHead(); document.removeEventListener('keydown', key); window.removeEventListener('hashchange', close); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); };
  const key = (e) => { if (e.key === 'ArrowRight' || e.key === ' ') next(); else if (e.key === 'ArrowLeft') prev(); else if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  window.addEventListener('hashchange', close);
  box.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'next') next(); else if (a === 'prev') prev(); else if (a === 'close') close();
    else if (a === 'play') { if (timer) { clearInterval(timer); timer = null; } else timer = setInterval(next, 6000); show(); }
  });
  show();
}
export { esc };

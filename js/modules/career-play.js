// Các hoạt động khám phá trong mục Hướng nghiệp: hộ chiếu, thẻ nghề, thử một ngày, la bàn, phỏng vấn, thư gửi tương lai.
import { html, setHTML, $, on, toast, showError, emptyState, modal, confirmDelete, todayKey, addDays, daysBetween, fmtDate, debounce, formDialog } from './ui.js';
import { state, list, getStudents } from './store.js';
import { burst, originOf, celebrate, calmMode, firstTime } from './fx.js';
import { CAREERS, ROUTES, careerOf, careerNames, fitOf, fitLabel, DAYS, QUALITIES, COMPASS, compassResult, INTERVIEW, STAMPS } from './careers-data.js';
import { pickedNames, readPick, getSetupSafe } from './subject-pick.js';
import { getCareer, saveCareer, loadBox, updateBox, boxNote } from './mybox.js';
import { TYPES } from './riasec.js';
import { riskCheck, safetyBox } from './risk.js';

const url = (tab, extra = '') => `#/huong-nghiep?tab=${tab}${extra}`;
const LOCAL_MSG = 'Đã lưu trên máy này.';

// ---------- Hộ chiếu nghề nghiệp ----------
export const stampsOf = (c) => STAMPS.filter((s) => s.has(c));
const stampView = (s, on) => html`<a class="stamp ${on ? 'on' : ''}" href="${url(s.tab)}" title="${s.hint}"><span class="stamp-ink" aria-hidden="true">${s.emoji}</span><b>${s.name}</b><small>${on ? 'Đã đóng dấu' : s.hint}</small></a>`;
export async function viewPassport(ctx, body) {
  if (ctx.isAdmin) return adminPassport(ctx, body);
  const { user } = ctx; const [c, setup] = await Promise.all([getCareer(user.studentId), getSetupSafe()]); const subs = pickedNames(c, setup);
  const got = stampsOf(c); const next = STAMPS.find((s) => !s.has(c)); const saved = careerNames(c.saved);
  setHTML(body, html`<div class="passport">
      <div class="pp-cover"><div class="pp-globe" aria-hidden="true">🧭</div><small>HỘ CHIẾU NGHỀ NGHIỆP</small><b>${user.displayName}</b><span>Lớp ${state.settings.className}</span>
        <div class="pp-count"><b>${got.length}</b>/${STAMPS.length} con dấu</div><div class="progress"><span style="width:${(got.length / STAMPS.length) * 100}%"></span></div></div>
      <div class="pp-page">${STAMPS.map((s) => stampView(s, s.has(c)))}</div></div>
    ${next ? html`<div class="card blue next-step"><span class="ns-emoji" aria-hidden="true">${next.emoji}</span><div class="grow"><small class="muted">Chặng tiếp theo của em</small><h3>${next.hint}</h3></div><a class="btn btn-primary" href="${url(next.tab)}">Đi thôi →</a></div>`
      : html`<div class="card warm next-step"><span class="ns-emoji" aria-hidden="true">🏆</span><div class="grow"><h3>Em đã đi hết 8 chặng!</h3><p class="muted" style="margin:0">Hãy mang hộ chiếu này ra trò chuyện với bố mẹ và cô nhé.</p></div></div>`}
    <div class="grid" style="margin-top:14px">
      <div class="card"><div class="card-head"><h3>🃏 Bộ sưu tập nghề (${saved.length})</h3><a class="small" href="${url('the-nghe')}">Lật thêm thẻ</a></div>
        ${saved.length ? html`<div class="mini-cards">${saved.map((x) => html`<button class="mini-card" data-job="${x.id}"><span>${x.emoji}</span>${x.name}</button>`)}</div>` : html`<p class="muted">Chưa có nghề nào. Vào mục Thẻ nghề, thấy nghề nào hay thì bấm ❤️.</p>`}</div>
      <div class="card"><div class="card-head"><h3>🧩 Về em</h3></div>
        ${c.riasecTop ? html`<p>Nhóm nổi bật: <b>${c.riasecTop.split('').map((t) => `${TYPES[t].emoji} ${TYPES[t].name}`).join(' · ')}</b></p>` : html`<p class="muted">Làm trắc nghiệm để web gợi ý nghề hợp với em.</p>`}
        ${c.dreamJob ? html`<p>💭 Ước mơ: <b>${c.dreamJob}</b></p>` : ''}${c.dreamSchool ? html`<p>🏫 Trường mơ ước: <b>${c.dreamSchool}</b></p>` : ''}
        ${subs.length ? html`<p>🎒 Môn chọn ở lớp 10: <b>${subs.map((s) => s.name).join(', ')}</b></p>` : html`<p>🎒 <a href="${url('chon-mon')}">${readPick(c).ans ? 'Chốt bộ môn em chọn ở lớp 10' : 'Lên lớp 10 em chọn môn nào? Làm thử trắc nghiệm'}</a></p>`}
        ${c.interview?.job ? html`<p>🎙️ Đã phỏng vấn: <b>${c.interview.who || 'một người'}</b> – ${c.interview.job}</p>` : ''}</div></div>`);
  on(body, 'click', '[data-job]', (e, t) => jobDialog(ctx, careerOf(t.dataset.job), c));
  if (!next && ctx.alive() && firstTime(`ho-chieu:${user.studentId}`)) ctx.cleanup(celebrate());
}
async function adminPassport(ctx, body) {
  const [students, careers] = await Promise.all([getStudents(), list('career')]);
  const by = new Map(careers.map((c) => [c.studentId, c]));
  const rows = students.map((s) => ({ s, c: by.get(s.id) || {} })); const cnt = new Map();
  careers.forEach((c) => (c.saved || []).forEach((id) => cnt.set(id, (cnt.get(id) || 0) + 1)));
  const top = [...cnt].sort((a, b) => b[1] - a[1]).slice(0, 8); const talks = careers.filter((c) => c.interview?.job);
  setHTML(body, html`<div class="stats stats-4" style="margin-bottom:12px">${STAMPS.map((x) => html`<div class="stat"><div class="stat-label">${x.emoji} ${x.name}</div><div class="stat-value">${rows.filter((r) => x.has(r.c)).length}/${students.length}</div></div>`)}</div>
    <div class="grid"><div class="card"><h3>❤️ Nghề được lớp thích nhất</h3>${top.length ? html`<div class="list">${top.map(([id, n]) => { const j = careerOf(id); return j ? html`<div class="list-item"><span style="font-size:24px">${j.emoji}</span><div class="li-main"><div class="li-title">${j.name}</div></div><span class="chip chip-blue">${n} em</span></div>` : ''; })}</div>
        <p class="small muted">Dùng để chọn khách mời hoặc nơi tham quan cho tiết hướng nghiệp.</p>` : emptyState('🃏', 'Chưa có em nào chọn thẻ nghề.')}</div>
      <div class="card"><h3>🎙️ Bài phỏng vấn của các em</h3>${talks.length ? html`<div class="list">${talks.map((c) => html`<div class="list-item"><div class="li-main"><div class="li-title">${c.name}: ${c.interview.job}</div><div class="li-sub">${c.interview.who ? `Phỏng vấn ${c.interview.who}. ` : ''}${c.interview.learned || ''}</div></div></div>`)}</div>` : emptyState('🎙️', 'Chưa có bài phỏng vấn nào.')}</div></div>
    <div class="card" style="margin-top:14px"><h3>🛂 Hộ chiếu từng em</h3><div class="table-wrap"><table class="table"><thead><tr><th>Học sinh</th>${STAMPS.map((x) => html`<th title="${x.name}" class="num">${x.emoji}</th>`)}<th class="num">Dấu</th></tr></thead><tbody>
      ${rows.map(({ s, c }) => html`<tr><td>${s.name}</td>${STAMPS.map((x) => html`<td class="num" aria-label="${x.name}: ${x.has(c) ? 'đã có' : 'chưa'}">${x.has(c) ? '✔' : ''}</td>`)}<td class="num"><b>${stampsOf(c).length}</b></td></tr>`)}</tbody></table></div>
      <p class="small muted">Thư gửi tương lai của các em được giữ kín, cô chỉ thấy em đã viết hay chưa.</p></div>`);
}

// ---------- Thẻ nghề ----------
const routeChips = (j) => j.routes.map((r) => html`<span class="chip">${ROUTES[r].emoji} ${ROUTES[r].short}</span>`);
const jobFace = (j, c) => { const f = fitLabel(fitOf(j, c.riasec)); return html`<div class="job-top"><span class="job-emoji" aria-hidden="true">${j.emoji}</span>${f ? html`<span class="chip ${f.cls}">${f.emoji} ${f.text}</span>` : ''}</div>
  <h3>${j.name}</h3><p>${j.work}</p><p class="job-human"><b>Phần con người làm tốt nhất:</b> ${j.human}</p><div class="job-routes">${routeChips(j)}</div>`; };
function jobDialog(ctx, j, c, onChange) {
  if (!j) return; const day = DAYS.find((d) => d.id === j.id); const has = (c.saved || []).includes(j.id);
  const m = modal({ title: `${j.emoji} ${j.name}`, body: html`<div class="job-detail">${jobFace(j, c)}
      <div class="try-box"><b>🧪 Thử ngay tuần này</b><p>${j.tryIt}</p></div>
      <p class="small muted">Nhóm Holland: ${j.code.split('').map((t) => TYPES[t].name).join(' – ')}. Đường học: ${j.routes.map((r) => ROUTES[r].label.toLowerCase()).join(', ')}. Hãy xem lại điều kiện tuyển sinh của từng trường.</p></div>`,
    actions: html`${day ? html`<a class="btn" href="${url('mot-ngay', `&nghe=${j.id}`)}">🎬 Thử một ngày</a>` : ''}${ctx.isAdmin ? '' : html`<button class="btn" data-dream>💭 Đặt làm ước mơ</button><button class="btn btn-primary" data-fav>${has ? '💔 Bỏ khỏi bộ sưu tập' : '❤️ Thêm vào bộ sưu tập'}</button>`}` });
  on(m.el, 'click', '[data-dream]', async () => { try { await saveCareer(ctx.user, { dreamJob: j.name }); c.dreamJob = j.name; toast(`Ước mơ của em: ${j.name} 🌟`); m.close(); if (!onChange) ctx.rerender(); } catch (err) { showError(err); } });
  on(m.el, 'click', '[data-fav]', async () => {
    const saved = has ? c.saved.filter((x) => x !== j.id) : [...(c.saved || []), j.id]; const passed = (c.passed || []).filter((x) => x !== j.id);
    try { await saveCareer(ctx.user, { saved, passed }); Object.assign(c, { saved, passed }); m.close(); toast(has ? 'Đã bỏ khỏi bộ sưu tập.' : 'Đã thêm vào bộ sưu tập.'); if (onChange) onChange(); else ctx.rerender(); } catch (err) { showError(err); }
  });
}
export async function viewCards(ctx, body) {
  const { user, isAdmin } = ctx; const c = isAdmin ? {} : await getCareer(user.studentId);
  let mode = isAdmin ? 'all' : 'deck'; let route = ''; let busy = false;
  c.saved = c.saved || []; c.passed = c.passed || [];
  // Xếp nghề hợp lên trước, xen kẽ vài nghề khác nhóm để em còn khám phá.
  const deck = () => {
    const rest = CAREERS.filter((j) => !c.saved.includes(j.id) && !c.passed.includes(j.id) && (!route || j.routes.includes(route)));
    if (!c.riasec) return rest.map((j, i) => [j, (i * 7) % 45]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
    const s = rest.sort((a, b) => fitOf(b, c.riasec) - fitOf(a, c.riasec)); const out = [];
    while (s.length) { out.push(...s.splice(0, 3)); if (s.length) out.push(s.pop()); }
    return out;
  };
  let q = deck();
  const persist = async () => { try { await saveCareer(user, { saved: c.saved, passed: c.passed }); } catch (err) { showError(err, 'Chưa lưu được bộ sưu tập'); } };
  const later = debounce(() => { dirty = false; persist(); }, 700); let dirty = false;
  if (!isAdmin) ctx.cleanup(() => { if (dirty) { dirty = false; persist(); } });
  const draw = () => {
    const seen = c.saved.length + c.passed.length;
    setHTML(body, html`<div class="row-between deck-bar"><div class="seg">${isAdmin ? '' : html`<button class="seg-btn ${mode === 'deck' ? 'active' : ''}" data-mode="deck">🃏 Lật thẻ</button><button class="seg-btn ${mode === 'mine' ? 'active' : ''}" data-mode="mine">❤️ Của em (${c.saved.length})</button>`}<button class="seg-btn ${mode === 'all' ? 'active' : ''}" data-mode="all">📚 Tất cả ${CAREERS.length}</button></div>
        <label class="route-pick"><span class="small muted">Đường học</span><select id="rt"><option value="">Tất cả</option>${Object.entries(ROUTES).map(([k, r]) => html`<option value="${k}" ${k === route ? 'selected' : ''}>${r.emoji} ${r.label}</option>`)}</select></label></div>
      ${mode === 'deck' ? (q.length ? html`<div class="deck" aria-live="polite">${q[1] ? html`<div class="job-card back" aria-hidden="true"></div>` : ''}<article class="job-card" id="top" tabindex="-1">${jobFace(q[0], c)}<span class="swipe-tag like">❤️ Thích</span><span class="swipe-tag nope">👋 Chưa hợp</span></article></div>
          <div class="deck-actions"><button class="btn btn-lg" data-sw="no">👋 Chưa hợp</button><button class="btn btn-lg" data-sw="more">🔎 Xem kĩ</button><button class="btn btn-primary btn-lg" data-sw="yes">❤️ Thích</button></div>
          <p class="center small muted">Vuốt phải nếu thích, vuốt trái nếu chưa hợp. Đã xem ${seen}/${CAREERS.length} nghề.${c.riasec ? '' : html` <a href="${url('trac-nghiem')}">Làm trắc nghiệm</a> để web xếp nghề hợp với em lên trước.`}</p>`
        : html`<div class="card center">${emptyState('🎉', route ? 'Em đã xem hết các nghề của đường học này.' : 'Em đã xem hết cả bộ thẻ!')}<div class="row" style="justify-content:center"><button class="btn btn-primary" data-mode="mine">❤️ Xem nghề em thích</button>${c.passed.length ? html`<button class="btn" data-reset>🔁 Xem lại thẻ đã bỏ qua</button>` : ''}</div></div>`)
        : html`<div class="job-grid">${(mode === 'mine' ? careerNames(c.saved) : CAREERS).filter((j) => !route || j.routes.includes(route)).map((j) => html`<button class="job-tile" data-job="${j.id}"><span class="job-emoji">${j.emoji}</span><b>${j.name}</b><small>${j.work}</small>${c.saved.includes(j.id) ? html`<i aria-label="Đã thích">❤️</i>` : ''}</button>`)}</div>
          ${mode === 'mine' && !c.saved.length ? emptyState('❤️', 'Em chưa thích thẻ nào.', 'Lật thẻ và bấm “Thích” nhé.') : ''}`}`);
    bindSwipe();
  };
  const decide = (yes, at) => {
    if (busy || !q.length) return; busy = true; const j = q.shift(); const card = $('#top', body);
    c[yes ? 'saved' : 'passed'] = [...c[yes ? 'saved' : 'passed'], j.id]; dirty = true; later();
    if (yes && at) burst(at, ['❤️', '✨', j.emoji], { count: 7 });
    const done = () => { busy = false; if (body.isConnected && mode === 'deck') draw(); if (yes && c.saved.length === 5) toast('🃏 Đủ 5 nghề yêu thích, hộ chiếu có thêm một con dấu!'); };
    if (calmMode() || !card?.animate) return done();
    const from = card.style.transform || 'none';
    card.animate([{ transform: from, opacity: 1 }, { transform: `translateX(${yes ? 130 : -130}%) rotate(${yes ? 18 : -18}deg)`, opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).onfinish = done;
  };
  function bindSwipe() {
    const card = $('#top', body); if (!card) return; let x0 = null; let y0 = 0; let dx = 0; let lock = false;
    const end = (e) => {
      if (x0 == null) return; x0 = null; card.classList.remove('drag');
      if (Math.abs(dx) > 90) decide(dx > 0, { x: e.clientX, y: e.clientY }); else { card.style.transform = ''; card.style.setProperty('--sw', 0); }
    };
    card.addEventListener('pointerdown', (e) => { if (e.button) return; x0 = e.clientX; y0 = e.clientY; dx = 0; lock = false; });
    card.addEventListener('pointermove', (e) => {
      if (x0 == null || busy) return; dx = e.clientX - x0;
      if (!lock) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - y0)) return; lock = true; card.setPointerCapture(e.pointerId); card.classList.add('drag'); }
      card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; card.style.setProperty('--sw', Math.max(-1, Math.min(1, dx / 90)));
    });
    card.addEventListener('pointerup', end); card.addEventListener('pointercancel', () => { dx = 0; end({}); });
  }
  draw();
  const ask = careerOf(ctx.query.get('nghe')); if (ask) jobDialog(ctx, ask, c, () => { q = deck(); draw(); });
  on(body, 'click', '[data-mode]', (e, t) => { mode = t.dataset.mode; if (mode === 'deck') q = deck(); draw(); });
  on(body, 'change', '#rt', (e, t) => { route = t.value; q = deck(); draw(); });
  on(body, 'click', '[data-sw]', (e, t) => (t.dataset.sw === 'more' ? jobDialog(ctx, q[0], c, () => { q = deck(); draw(); }) : decide(t.dataset.sw === 'yes', originOf(t))));
  on(body, 'click', '[data-reset]', () => { c.passed = []; dirty = true; later(); q = deck(); draw(); });
  on(body, 'click', '[data-job]', (e, t) => jobDialog(ctx, careerOf(t.dataset.job), c, draw));
}

// ---------- Thử một ngày làm nghề ----------
export async function viewDays(ctx, body) {
  const { user, isAdmin } = ctx; const c = isAdmin ? {} : await getCareer(user.studentId); const done = c.done || [];
  const pickList = () => setHTML(body, html`<p class="muted">Mỗi câu chuyện khoảng 3 phút. Không có đáp án đúng hay sai, em cứ chọn điều mình thật sự sẽ làm.</p>
    <div class="job-grid">${DAYS.map((d) => { const j = careerOf(d.id); return html`<button class="job-tile day" data-day="${d.id}"><span class="job-emoji">${j.emoji}</span><b>${d.title}</b><small>${d.intro}</small>${done.includes(`ngay:${d.id}`) ? html`<i>✅</i>` : ''}</button>`; })}</div>`);
  function play(day) {
    const j = careerOf(day.id); let i = 0; let chosen = null; const got = [];
    const draw = () => {
      const s = day.scenes[i];
      setHTML(body, html`<div class="story"><div class="story-head"><button class="btn btn-sm" data-back>← Chọn nghề khác</button><div class="dots" aria-label="Cảnh ${i + 1} trên ${day.scenes.length}">${day.scenes.map((_, k) => html`<i class="${k <= i ? 'on' : ''}"></i>`)}</div></div>
        <div class="card story-card">${i === 0 && chosen == null ? html`<p class="muted">${day.intro}</p>` : ''}<div class="clock">🕒 ${s.time}</div><h3>${j.emoji} ${s.text}</h3>
          <div class="stack" style="gap:8px">${s.opts.map((o, k) => html`<button class="opt ${chosen === k ? 'picked' : ''}" data-opt="${k}" ${chosen != null ? 'disabled' : ''}>${o[0]}</button>`)}</div>
          ${chosen != null ? html`<div class="outcome" role="status"><p>${s.opts[chosen][1]}</p><span class="chip chip-yellow">${QUALITIES[s.opts[chosen][2]].join(' ')}</span></div><button class="btn btn-primary btn-lg btn-block" data-next>${i < day.scenes.length - 1 ? 'Tiếp tục ngày làm việc →' : 'Kết thúc ngày làm việc 🌙'}</button>` : ''}</div></div>`);
      if (chosen != null) $('[data-next]', body)?.scrollIntoView({ block: 'nearest', behavior: calmMode() ? 'auto' : 'smooth' });
    };
    const finish = async () => {
      const liked = (c.saved || []).includes(j.id);
      setHTML(body, html`<div class="card story-card center"><div style="font-size:54px">${j.emoji}</div><h3>Em vừa sống một ngày trong nghề ${j.name.toLowerCase()}</h3><p>Hôm nay em đã dùng tới:</p>
        <div class="row" style="justify-content:center;flex-wrap:wrap">${[...new Set(got)].map((q) => html`<span class="chip chip-yellow big">${QUALITIES[q].join(' ')}</span>`)}</div><p class="note" style="text-align:left;margin-top:14px">${day.end}</p>
        <p><b>Em có muốn sống ngày như thế này mỗi ngày không?</b></p><div class="row" style="justify-content:center;flex-wrap:wrap">${isAdmin || liked ? '' : html`<button class="btn btn-primary" data-like>❤️ Có, thêm vào bộ sưu tập</button>`}<button class="btn" data-back>🎬 Thử nghề khác</button></div></div>`);
      if (isAdmin) return; const key = `ngay:${day.id}`;
      if (!done.includes(key)) { done.push(key); try { await saveCareer(user, { done: [...done] }); if (done.filter((x) => x.startsWith('ngay:')).length === 1) toast('🎬 Em có thêm con dấu “Làm thử”!'); } catch (err) { showError(err); } }
    };
    draw();
    body._day = { pick: (k) => { if (chosen != null) return; chosen = k; got.push(day.scenes[i].opts[k][2]); draw(); }, next: () => { if (chosen == null) return; if (i < day.scenes.length - 1) { i++; chosen = null; draw(); body.scrollIntoView({ block: 'start' }); } else finish(); },
      like: async (t) => { const at = originOf(t); c.saved = [...(c.saved || []), j.id]; t.disabled = true; try { await saveCareer(user, { saved: c.saved }); burst(at, ['❤️', '✨']); toast('Đã thêm vào bộ sưu tập.'); } catch (err) { showError(err); } } };
  }
  on(body, 'click', '[data-day]', (e, t) => play(DAYS.find((d) => d.id === t.dataset.day)));
  on(body, 'click', '[data-opt]', (e, t) => body._day?.pick(Number(t.dataset.opt)));
  on(body, 'click', '[data-next]', () => body._day?.next());
  on(body, 'click', '[data-like]', (e, t) => body._day?.like(t));
  on(body, 'click', '[data-back]', () => pickList());
  const first = DAYS.find((d) => d.id === ctx.query.get('nghe')); if (first) play(first); else pickList();
}

// ---------- La bàn chọn đường ----------
export function compassCard(ctx, box) {
  const ans = new Array(COMPASS.length).fill(null);
  const ask = () => {
    const n = ans.filter(Boolean).length;
    setHTML(box, html`<div class="card compass"><div class="card-head"><h3>🧭 La bàn chọn đường</h3><span class="small muted">${n}/${COMPASS.length}</span></div><p class="muted">Với mỗi câu, em nghiêng về phía nào? Chọn ở giữa nếu phân vân.</p>
      ${COMPASS.map((c, i) => html`<div class="tilt" role="group" aria-label="${c.q}"><b>${i + 1}. ${c.q}</b><div class="tilt-row"><button class="opt ${ans[i] === 'a' ? 'picked' : ''}" data-c="${i}" data-v="a" aria-pressed="${ans[i] === 'a'}">${c.a[0]}</button><button class="opt mid ${ans[i] === 'm' ? 'picked' : ''}" data-c="${i}" data-v="m" aria-pressed="${ans[i] === 'm'}">Ở giữa</button><button class="opt ${ans[i] === 'b' ? 'picked' : ''}" data-c="${i}" data-v="b" aria-pressed="${ans[i] === 'b'}">${c.b[0]}</button></div></div>`)}
      <button class="btn btn-primary btn-lg btn-block" data-show ${n < COMPASS.length ? 'disabled' : ''}>${n < COMPASS.length ? `Còn ${COMPASS.length - n} câu` : '🧭 Xem kim chỉ hướng nào'}</button></div>`);
  };
  const show = async () => {
    const r = compassResult(ans); const top = r.filter((x) => x.pct >= r[0].pct - 8);
    setHTML(box, html`<div class="card compass"><h3>🧭 ${top.length > 1 ? `Em đang ở giữa ${top.length} hướng` : `Kim đang nghiêng về: ${r[0].emoji} ${r[0].name}`}</h3>
      <div class="stack" style="gap:8px">${r.map((x) => html`<div class="way"><span>${x.emoji} ${x.name}</span><div class="progress"><span style="width:${x.pct}%"></span></div><small>${x.pct}%</small></div>`)}</div>
      ${top.slice(0, 2).map((x) => html`<div class="try-box"><b>${x.emoji} ${x.name}</b>${x.why.length ? html`<p>Vì em chọn: ${x.why.slice(0, 3).map((w) => `“${w}”`).join(', ')}.</p>` : ''}<p style="margin-bottom:0"><b>Việc nên làm tiếp:</b></p><ul>${x.next.map((w) => html`<li>${w}</li>`)}</ul></div>`)}
      <p class="note">La bàn chỉ gợi ý để em suy nghĩ, không quyết định thay em. Hãy mang kết quả này nói chuyện với bố mẹ và cô.</p><div class="row" style="flex-wrap:wrap">${top.some((x) => x.key === 'thpt') ? html`<a class="btn btn-primary" href="${url('chon-mon')}">🎒 Chọn môn lớp 10</a>` : ''}<button class="btn" data-again>🔁 Làm lại</button></div></div>`);
    box.scrollIntoView({ block: 'start', behavior: calmMode() ? 'auto' : 'smooth' });
    if (ctx.isAdmin) return;
    try { const c = await getCareer(ctx.user.studentId); if (!(c.done || []).includes('la-ban')) { await saveCareer(ctx.user, { done: [...(c.done || []), 'la-ban'] }); toast('🧭 Em có thêm con dấu “Có la bàn”!'); } } catch (err) { showError(err); }
  };
  ask();
  on(box, 'click', '[data-c]', (e, t) => { ans[Number(t.dataset.c)] = t.dataset.v; const y = scrollY; ask(); scrollTo(0, y); });
  on(box, 'click', '[data-show]', show);
  on(box, 'click', '[data-again]', () => { ans.fill(null); ask(); });
}

// ---------- Phóng viên nghề nghiệp & Thư gửi tương lai ----------
export function interviewCard(ctx, box, c) {
  const draw = () => { const v = c.interview || {}; setHTML(box, html`<div class="card"><h3>🎙️ Phóng viên nghề nghiệp</h3><p class="muted">Tìm một người lớn quanh em (bố mẹ, bác hàng xóm, chị họ…) và hỏi về nghề của họ. Một cuộc trò chuyện thật quý hơn mười bài đọc.</p>
    <details class="vd-help" ${v.job ? '' : 'open'}><summary>6 câu hỏi gợi ý</summary><ol class="ask-list">${INTERVIEW.map((q) => html`<li>${q}</li>`)}</ol><button class="btn btn-sm" data-copy type="button">📋 Chép câu hỏi</button></details>
    ${v.job ? html`<div class="try-box"><b>${v.who || 'Người em phỏng vấn'} – ${v.job}</b><p style="white-space:pre-wrap">${v.learned || ''}</p></div>` : ''}<button class="btn btn-primary" data-write>${v.job ? '✏️ Sửa bài phỏng vấn' : '✍️ Ghi lại cuộc trò chuyện'}</button></div>`); };
  draw();
  on(box, 'click', '[data-copy]', async () => { try { await navigator.clipboard.writeText(INTERVIEW.join('\n')); toast('Đã chép 6 câu hỏi.'); } catch { toast('Máy không cho chép. Em chụp màn hình nhé.', 'err'); } });
  on(box, 'click', '[data-write]', async () => {
    const v = await formDialog({ title: '🎙️ Bài phỏng vấn của em', intro: 'Cô chủ nhiệm đọc được bài này. Nhớ xin phép người em phỏng vấn trước khi ghi tên họ.', fields: [
      { name: 'who', label: 'Em phỏng vấn ai?', max: 100, value: c.interview?.who, placeholder: 'VD: Bác Tư hàng xóm' }, { name: 'job', label: 'Nghề của người đó', required: true, max: 100, value: c.interview?.job },
      { name: 'learned', label: 'Điều làm em bất ngờ hoặc nhớ nhất', type: 'textarea', rows: 5, max: 800, value: c.interview?.learned }] });
    if (!v) return;
    try { const w = await saveCareer(ctx.user, { interview: v }); c.interview = v; draw(); toast(w === 'may' ? LOCAL_MSG : 'Phóng viên giỏi lắm! Đã lưu bài.'); } catch (err) { showError(err); }
  });
}
export async function futureCard(ctx, box) {
  const { user } = ctx; const t = todayKey(); let bx = await loadBox(user);
  const exam = state.settings.examDate; const yearEnd = state.settings.hk2End;
  const picks = [[exam > t ? exam : '', 'Ngày thi vào 10'], [yearEnd > t ? yearEnd : '', 'Ngày chia tay lớp'], [addDays(t, 30), 'Một tháng nữa'], [addDays(t, 365), 'Một năm nữa']].filter(([d]) => d);
  const draw = () => {
    const f = bx.future; const open = f && f.openOn <= t;
    setHTML(box, html`<div class="card warm"><h3>💌 Thư gửi em của ngày mai</h3>
      ${!f?.text ? html`<p class="muted">Viết cho chính mình. Thư sẽ được niêm phong tới ngày em chọn.</p>
        <div class="field"><label for="fText">Gửi em của ngày ấy…</label><textarea id="fText" rows="6" maxlength="3000" placeholder="Hôm nay mình đang lo về… Mình mong lúc đọc thư này, cậu đã… Dù thế nào, hãy nhớ rằng…"></textarea></div>
        <div class="field"><label>Ngày mở thư</label><div class="choice-grid">${picks.map(([d, l], i) => html`<label class="choice stackd"><input type="radio" name="fDate" value="${d}" ${i === 0 ? 'checked' : ''}><span>${l}<small>${fmtDate(d)}</small></span></label>`)}</div></div>
        <button class="btn btn-primary" data-seal>✉️ Niêm phong lá thư</button>`
      : open ? html`<p>🎉 Đã đến ngày mở thư!</p><div class="letter-paper">${f.text}</div><button class="btn" data-new>✍️ Viết lá thư mới</button>`
        : html`<div class="sealed"><div class="envelope" aria-hidden="true">💌</div><p><b>Thư đang được niêm phong</b><br>Mở vào ngày ${fmtDate(f.openOn)}, còn ${daysBetween(t, f.openOn)} ngày.</p><button class="btn btn-sm btn-ghost" data-new>Bỏ thư này, viết lại</button></div>`}
      <p class="small muted" style="margin:12px 0 0">${boxNote(bx.where)}</p></div>`);
  };
  draw();
  on(box, 'click', '[data-seal]', async (e, b) => {
    const text = $('#fText', box).value.trim(); if (!text) return toast('Em viết vài dòng cho mình nhé.', 'err');
    const openOn = box.querySelector('[name=fDate]:checked').value; b.disabled = true;
    try {
      bx = await updateBox(user, (b0) => ({ ...b0, future: { text, openOn } })); draw();
      const c = await getCareer(user.studentId); if (!(c.done || []).includes('thu')) await saveCareer(user, { done: [...(c.done || []), 'thu'] });
      if (riskCheck(text).length) modal({ title: '💛 Cô ở đây', body: safetyBox('Lá thư này chỉ mình em đọc được, nên cô chưa biết chuyện của em.'), actions: html`<a class="btn btn-primary" href="#/khi-em-can">💌 Viết cho cô</a>` });
      else toast('Đã niêm phong. Hẹn em ngày ấy! 💌');
    } catch (err) { showError(err); b.disabled = false; }
  });
  on(box, 'click', '[data-new]', async () => {
    if (!(await confirmDelete('lá thư này'))) return;
    try { bx = await updateBox(user, (b0) => { delete b0.future; return b0; }); draw(); } catch (err) { showError(err); }
  });
}

// 4.7 Tư vấn tâm lí: cảm xúc và vườn cảm xúc, trạm sạc, tình huống, bài đọc, bài thở 4-4-4-4, đặt lịch gặp, danh bạ hỗ trợ.
import { toggleMood, isPlaying, watchMusic } from './nhac.js';
import { db, doc, collection, setDoc, addDoc, updateDoc, deleteDoc, writeBatch, where, serverTimestamp } from '../firebase.js';
import {
  html, setHTML, $, on, toast, showError, confirmDelete, formDialog, emptyState, tabBar, todayKey, addDays, weekOf, fmtDM,
  fmtDate, weekdayName, WD_SHORT, parseKey, avatar, modal, groupBy, toDate
} from './ui.js';
import { moodFace } from './san-truong.js';
import { state, list, getOne, ref, getStudents, getContent, saveContent, MOODS, moodOf } from './store.js';
import { stackedBar, MOOD_COLORS } from './charts.js';
import { burst, originOf } from './fx.js';
import { DEFAULT_ARTICLES } from './articles-data.js';
import { gardenCard, bindGarden, careStrip, viewStation, viewScenes } from './care-tools.js';

const DISCLAIMER = html`<p class="note">ℹ️ Web chỉ hỗ trợ ban đầu, <b>không thay thế chuyên gia tâm lí</b>. Trường hợp nghiêm trọng cần được chuyển tới chuyên gia hoặc cơ sở y tế.</p>`;

// ---------- Cảm xúc ----------
export const moodId = (sid, date) => `${sid}_${date}`;
export async function getTodayMood(user) { return getOne('moods', moodId(user.studentId, todayKey())); }
export async function saveMood(user, mood, note = '') {
  const date = todayKey();
  await setDoc(ref('moods', moodId(user.studentId, date)), { uid: user.uid, studentId: user.studentId, date, mood: Number(mood), note: String(note).slice(0, 150), at: serverTimestamp() });
}
/** Ô check-in cảm xúc (dùng ở trang chủ học sinh và trang Tư vấn tâm lí). */
export function moodPicker(current) {
  return html`<div class="greet-mood" role="group" aria-label="Hôm nay em thấy thế nào?">${MOODS.map((m) => html`<button class="mood-btn ${current?.mood === m.v ? 'active' : ''}" data-mood="${m.v}" aria-pressed="${String(current?.mood === m.v)}">${moodFace(m.v)}<span>${m.label}</span></button>`)}</div>`;
}
export function bindMoodPicker(root, user, onSaved) {
  on(root, 'click', '[data-mood]', async (e, t) => {
    const v = Number(t.dataset.mood); const at = originOf(t);
    let note = '';
    if (v <= 2) {
      const r = await formDialog({ title: `${moodOf(v).emoji} Em muốn kể thêm không?`, intro: 'Không bắt buộc. Chỉ cô chủ nhiệm đọc được.', fields: [{ name: 'note', label: 'Một dòng về cảm xúc của em', max: 150 }], submitText: 'Lưu' });
      note = r?.note || '';
    }
    try {
      await saveMood(user, v, note);
      root.querySelectorAll('[data-mood]').forEach((b) => { b.classList.toggle('active', Number(b.dataset.mood) === v); b.setAttribute('aria-pressed', Number(b.dataset.mood) === v); });
      if (v >= 3) burst(at, v >= 4 ? [moodOf(v).emoji, '✨', '🌈'] : [moodOf(v).emoji, '🍀'], { count: v >= 4 ? 12 : 6 });
      else burst(at, ['💛'], { count: 3, spread: 30, rise: 80, duration: 2000 });
      toast(v >= 4 ? 'Tuyệt quá! Chúc em một ngày thật vui 🌞' : v === 3 ? 'Cảm ơn em đã chia sẻ 🌿' : 'Cô ghi nhận rồi. Nếu cần, em có thể viết thư “Khi em cần” cho cô nhé 💛');
      onSaved?.(v);
    } catch (err) { showError(err); }
  });
}
/** Biểu đồ cảm xúc cả lớp theo ngày trong tuần. */
export function moodWeekChart(moods, wk, opts = {}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(wk, i));
  const by = groupBy(moods, (m) => m.date);
  const series = [...MOODS].reverse().map((m) => ({ name: `${m.emoji} ${m.label}`, color: MOOD_COLORS[m.v], values: days.map((d) => (by.get(d) || []).filter((x) => x.mood === m.v).length) }));
  return stackedBar({ labels: days.map((d) => `${WD_SHORT[parseKey(d).getDay()]} ${fmtDM(d)}`), series, height: opts.height || 220, unit: ' em', table: opts.table !== false });
}
/** Các em buồn/lo lắng nhiều ngày liền (chỉ GVCN). */
export function moodAlerts(moods, students, days = state.settings?.moodAlertDays || 3) {
  const by = groupBy(moods, (m) => m.studentId);
  const out = [];
  for (const [sid, arr] of by) {
    arr.sort((a, b) => b.date.localeCompare(a.date));
    let streak = 0;
    for (const m of arr) { if (m.mood <= 2) streak++; else break; }
    if (streak >= days) out.push({ student: students.find((s) => s.id === sid), streak, last: arr[0] });
  }
  return out.filter((x) => x.student).sort((a, b) => b.streak - a.streak);
}

export async function render(ctx) {
  const { el, query } = ctx;
  const tabs = [['cam-xuc', '🌱 Cảm xúc'], ['tram-sac', '🔋 Trạm sạc'], ['neu-la-em', '🎭 Nếu là em…'], ['hit-tho', '🫁 Hít thở'], ['tu-cham-soc', '📖 Bài đọc'], ['dat-lich', '📅 Đặt lịch gặp'], ['ho-tro', '☎️ Danh bạ hỗ trợ']];
  const tab = tabs.some((t) => t[0] === query.get('tab')) ? query.get('tab') : tabs[0][0];
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>Tư vấn tâm lí</h2><p>Chăm sóc cảm xúc cũng quan trọng như chăm chỉ học bài.</p></div></div>
    ${tabBar(tabs.map(([id, label]) => ({ id, label, href: `#/tam-li?tab=${id}` })), tab)}
    <div id="tabBody"></div></div>`);
  const body = $('#tabBody', el);
  if (tab === 'tram-sac') return viewStation(ctx, body);
  if (tab === 'neu-la-em') return viewScenes(ctx, body);
  if (tab === 'tu-cham-soc') return viewArticles(ctx, body);
  if (tab === 'hit-tho') return viewBreath(ctx, body);
  if (tab === 'dat-lich') return ctx.isAdmin ? viewSlotsAdmin(ctx, body) : viewSlotsStudent(ctx, body);
  if (tab === 'ho-tro') return viewSupport(ctx, body);
  return ctx.isAdmin ? viewMoodAdmin(ctx, body) : viewMoodStudent(ctx, body);
}

async function viewMoodStudent(ctx, body) {
  const { user } = ctx;
  const mine = (await list('moods', where('uid', '==', user.uid))).sort((a, b) => b.date.localeCompare(a.date));
  const today = mine.find((m) => m.date === todayKey());
  setHTML(body, html`<div class="grid">
    <div class="card warm"><h3>🌡️ Nhiệt kế cảm xúc hôm nay</h3><p class="muted">Hôm nay em thấy thế nào? Chỉ em và cô chủ nhiệm xem được.</p>
      <div id="mp">${moodPicker(today)}</div>${careStrip(today?.mood)}</div>
    ${gardenCard(mine)}
    <details class="card span-2"><summary><b>📆 Xem 14 lần gần đây</b></summary>${mine.length ? html`<div class="list" style="margin-top:10px">${mine.slice(0, 14).map((m) => html`<div class="list-item"><span style="font-size:26px">${moodOf(m.mood).emoji}</span><div class="li-main"><div class="li-title">${moodOf(m.mood).label}</div><div class="li-sub">${weekdayName(m.date)}, ${fmtDate(m.date)}${m.note ? ' · ' + m.note : ''}</div></div></div>`)}</div>` : html`<p class="muted">Em chưa check-in lần nào.</p>`}</details>
  </div>${DISCLAIMER}`);
  bindGarden(body, mine);
  bindMoodPicker($('#mp', body), user, () => ctx.rerender());
}

async function viewMoodAdmin(ctx, body) {
  const { query } = ctx;
  const wk = query.get('w') || weekOf(todayKey());
  const students = await getStudents();
  const moods = await list('moods', where('date', '>=', addDays(wk, -14)), where('date', '<=', addDays(wk, 6)));
  const week = moods.filter((m) => m.date >= wk);
  const alerts = moodAlerts(moods.filter((m) => m.date <= addDays(wk, 6)), students);
  const avg = week.length ? Math.round((week.reduce((s, m) => s + m.mood, 0) / week.length) * 10) / 10 : null;
  const checked = new Set(week.map((m) => m.studentId)).size;
  const latest = new Map(); [...moods].sort((a, b) => a.date.localeCompare(b.date)).forEach((m) => latest.set(m.studentId, m));
  setHTML(body, html`
    <div class="row-between" style="margin-bottom:12px"><div class="week-pick"><a class="icon-btn" href="#/tam-li?tab=cam-xuc&w=${addDays(wk, -7)}" aria-label="Tuần trước">‹</a><span>Tuần ${fmtDM(wk)}–${fmtDM(addDays(wk, 6))}</span><a class="icon-btn" href="#/tam-li?tab=cam-xuc&w=${addDays(wk, 7)}" aria-label="Tuần sau">›</a></div></div>
    <div class="stats" style="margin-bottom:12px">
      <div class="stat"><div class="stat-label">Chỉ số cảm xúc lớp (1–5)</div><div class="stat-value">${avg ?? '—'}</div></div>
      <div class="stat"><div class="stat-label">Số em đã check-in tuần này</div><div class="stat-value">${checked}/${students.length}</div></div>
      <div class="stat"><div class="stat-label">Cần quan tâm</div><div class="stat-value" style="color:var(--danger)">${alerts.length}</div><div class="stat-sub">buồn/lo lắng ≥ ${state.settings.moodAlertDays || 3} lần liền</div></div>
    </div>
    <div class="grid">
      ${alerts.length ? html`<div class="card alert pv"><div class="card-head"><h3>💛 Cần quan tâm</h3></div><div class="list">${alerts.map((a) => html`<a class="list-item clickable" href="#/hoc-sinh/${a.student.id}">${avatar(a.student.name, 'sm')}<div class="li-main"><div class="li-title">${a.student.name}</div><div class="li-sub">${a.streak} lần liền ${moodOf(a.last.mood).emoji} · gần nhất ${fmtDM(a.last.date)}${a.last.note ? ' · “' + a.last.note + '”' : ''}</div></div></a>`)}</div>
        <p class="small muted" style="margin-top:8px">Gợi ý: trò chuyện riêng nhẹ nhàng, hẹn gặp hoặc giới thiệu tư vấn viên của trường.</p></div>` : ''}
      <div class="card ${alerts.length ? '' : 'span-2'}"><div class="card-head"><h3>📊 Cảm xúc cả lớp trong tuần</h3></div>${week.length ? moodWeekChart(week, wk) : emptyState('🌡️', 'Tuần này chưa có em nào check-in.')}</div>
      <div class="card span-2 pv"><div class="card-head"><h3>🔒 Chi tiết từng em <small class="muted">(chỉ cô xem)</small></h3></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Học sinh</th>${Array.from({ length: 7 }, (_, i) => html`<th>${WD_SHORT[parseKey(addDays(wk, i)).getDay()]}</th>`)}<th>Ghi chú gần nhất</th></tr></thead>
        <tbody>${students.map((s) => html`<tr><td>${s.name}</td>${Array.from({ length: 7 }, (_, i) => { const m = week.find((x) => x.studentId === s.id && x.date === addDays(wk, i)); return html`<td title="${m ? moodOf(m.mood).label : ''}">${m ? moodOf(m.mood).emoji : ''}</td>`; })}<td class="small">${latest.get(s.id)?.note || ''}</td></tr>`)}</tbody></table></div></div>
    </div>${DISCLAIMER}`);
}

// ---------- Góc tự chăm sóc ----------
async function viewArticles(ctx, body) {
  const { isAdmin } = ctx;
  let stored = await list('articles');
  const items = () => (stored.length ? stored : DEFAULT_ARTICLES).sort((a, b) => (a.order || 0) - (b.order || 0));
  const draw = () => setHTML(body, html`
    ${isAdmin ? html`<div class="row" style="margin-bottom:12px;justify-content:flex-end">${stored.length ? '' : html`<span class="muted small">Đang hiển thị bài mẫu. </span><button class="btn" data-act="seed">📥 Lưu bài mẫu để chỉnh sửa</button>`}<button class="btn btn-primary" data-act="add">＋ Thêm bài</button></div>` : ''}
    <div class="grid">${items().map((a) => html`<div class="card"><div style="font-size:34px">${a.emoji || '📄'}</div><h3>${a.title}</h3><p class="muted small">${String(a.body || '').slice(0, 120)}…</p>
      <div class="row"><button class="btn btn-sm btn-primary" data-read="${a.id}">Đọc bài</button>${isAdmin && stored.length ? html`<button class="btn btn-sm" data-edit="${a.id}">Sửa</button><button class="btn btn-sm btn-danger-ghost" data-del="${a.id}">Xóa</button>` : ''}</div></div>`)}</div>
    ${DISCLAIMER}`);
  draw();
  on(body, 'click', '[data-read]', (e, t) => {
    const a = items().find((x) => x.id === t.dataset.read);
    modal({ title: `${a.emoji || ''} ${a.title}`, wide: true, body: html`<div class="article">${a.body}</div>${a.id === 'cang-thang-mua-thi' || a.id === 'con-gian' ? html`<p><a class="btn btn-accent" href="#/tam-li?tab=hit-tho">🫁 Tập thở 4-4-4-4</a></p>` : ''}` });
  });
  if (!isAdmin) return;
  const form = (a = {}) => formDialog({ title: a.id ? 'Sửa bài' : 'Thêm bài', wide: true, fields: [
    { name: 'emoji', label: 'Biểu tượng', value: a.emoji || '🌿', half: true, max: 4 },
    { name: 'order', label: 'Thứ tự', type: 'number', value: a.order ?? items().length + 1, half: true },
    { name: 'title', label: 'Tiêu đề', value: a.title, required: true, max: 150 },
    { name: 'body', label: 'Nội dung', type: 'textarea', rows: 12, value: a.body, required: true, max: 20000 }] });
  on(body, 'click', '[data-act="seed"]', async () => {
    try { const b = writeBatch(db); DEFAULT_ARTICLES.forEach((a) => b.set(ref('articles', a.id), a)); await b.commit(); stored = await list('articles'); draw(); toast('Đã lưu bài mẫu. Cô có thể sửa từng bài.'); } catch (err) { showError(err); }
  });
  on(body, 'click', '[data-act="add"]', async () => {
    const v = await form(); if (!v) return;
    try { const r = await addDoc(collection(db, 'articles'), v); stored.push({ id: r.id, ...v }); draw(); toast('Đã thêm bài.'); } catch (err) { showError(err); }
  });
  on(body, 'click', '[data-edit]', async (e, t) => {
    const a = stored.find((x) => x.id === t.dataset.edit); const v = await form(a); if (!v) return;
    try { await updateDoc(ref('articles', a.id), v); Object.assign(a, v); draw(); toast('Đã lưu.'); } catch (err) { showError(err); }
  });
  on(body, 'click', '[data-del]', async (e, t) => {
    if (!(await confirmDelete('bài đọc này'))) return;
    try { await deleteDoc(ref('articles', t.dataset.del)); stored = stored.filter((x) => x.id !== t.dataset.del); draw(); } catch (err) { showError(err); }
  });
}

// ---------- Bài tập thở 4-4-4-4 (thở hộp) ----------
function viewBreath(ctx, body) {
  setHTML(body, html`<div class="card center">
    <h3>🫁 Thở hộp 4-4-4-4</h3><p class="muted">Hít vào 4 nhịp · Giữ 4 nhịp · Thở ra 4 nhịp · Giữ 4 nhịp. Lặp lại 4–6 vòng.</p>
    <div class="breath-wrap"><div class="breath-box"><div class="breath-square"></div><div class="breath-core" id="core"><div><b id="phase">Sẵn sàng</b><span id="count">4</span></div></div><div class="breath-ball" id="ball"></div></div>
    <div class="row" style="justify-content:center"><button class="btn btn-primary btn-lg" id="bStart">▶ Bắt đầu</button><button class="btn btn-lg" id="bMusic"></button><span class="muted" id="rounds">Vòng 0</span></div></div>
    <p class="small muted">Mẹo: ngồi thẳng lưng, thả lỏng vai, hít bằng mũi và thở ra nhẹ nhàng bằng miệng.</p></div>`);
  const PH = [['Hít vào', 1.15], ['Giữ hơi', 1.15], ['Thở ra', 0.7], ['Giữ hơi', 0.7]];
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
  let timer = null; let step = 0; let sec = 0; let rounds = 0;
  const ball = $('#ball', body); const core = $('#core', body); const size = 240;
  const tick = () => {
    const [name, scale] = PH[step];
    $('#phase', body).textContent = name;
    $('#count', body).textContent = 4 - sec;
    const [x0, y0] = corners[step]; const [x1, y1] = corners[(step + 1) % 4];
    const p = (sec + 1) / 4;
    ball.style.transition = 'transform 1s linear';
    ball.style.transform = `translate(${(x0 + (x1 - x0) * p) * size}px, ${(y0 + (y1 - y0) * p) * size}px)`;
    core.style.transform = `scale(${step === 0 ? 0.7 + 0.45 * p : step === 2 ? 1.15 - 0.45 * p : scale})`;
    sec++;
    if (sec === 4) { sec = 0; step = (step + 1) % 4; if (step === 0) { rounds++; $('#rounds', body).textContent = `Vòng ${rounds}`; } }
  };
  const stop = () => { clearInterval(timer); timer = null; $('#bStart', body).textContent = '▶ Bắt đầu'; $('#phase', body).textContent = 'Tạm dừng'; };
  $('#bStart', body).onclick = () => {
    if (timer) return stop();
    $('#bStart', body).textContent = '⏸ Dừng';
    tick(); timer = setInterval(tick, 1000);
  };
  const drawMusic = () => { const b = $('#bMusic', body); if (b) b.textContent = isPlaying('thu_gian') ? '⏸ Tắt nhạc' : '🎵 Nhạc thư giãn'; };
  drawMusic(); $('#bMusic', body).onclick = () => toggleMood('thu_gian');
  const offMusic = watchMusic(drawMusic);
  ctx.cleanup(() => { clearInterval(timer); offMusic(); });
}

// ---------- Đặt lịch gặp ----------
const COUNSELOR = { gvcn: '👩‍🏫 Cô chủ nhiệm', tvv: '🧑‍⚕️ Tư vấn viên của trường' };
async function viewSlotsStudent(ctx, body) {
  const { user } = ctx;
  const t = todayKey();
  let slots = (await list('slots', where('date', '>=', t))).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  let mine = await list('bookings', where('uid', '==', user.uid));
  const draw = () => {
    const myIds = new Set(mine.map((b) => b.slotId));
    const open = slots.filter((s) => !s.taken);
    setHTML(body, html`<div class="grid">
      <div class="card"><h3>🗓️ Lịch hẹn của em</h3>${mine.length ? html`<div class="list">${mine.map((b) => { const s = slots.find((x) => x.id === b.slotId); return html`<div class="list-item"><div class="li-main"><div class="li-title">${s ? `${weekdayName(s.date)}, ${fmtDate(s.date)} · ${s.time}` : 'Khung giờ đã qua'}</div><div class="li-sub">${s ? `${COUNSELOR[s.counselor] || ''} · ${s.location || ''}` : ''}</div></div>${s ? html`<button class="btn btn-sm btn-danger-ghost" data-cancel="${b.slotId}">Hủy hẹn</button>` : ''}</div>`; })}</div>` : html`<p class="muted">Em chưa đặt lịch nào.</p>`}
        <p class="small muted" style="margin-top:8px">🔒 Các bạn khác không biết em đặt lịch.</p></div>
      <div class="card"><h3>🟢 Khung giờ còn trống</h3>${open.length ? html`<div class="list">${open.map((s) => html`<div class="list-item"><div class="li-main"><div class="li-title">${weekdayName(s.date)}, ${fmtDate(s.date)} · ${s.time}</div><div class="li-sub">${COUNSELOR[s.counselor] || ''}${s.location ? ' · ' + s.location : ''}</div></div>${myIds.has(s.id) ? '' : html`<button class="btn btn-sm btn-primary" data-book="${s.id}">Đặt</button>`}</div>`)}</div>` : html`<p class="muted">Hiện chưa có khung giờ trống. Em có thể viết thư “Khi em cần” để hẹn cô nhé.</p>`}</div>
    </div>${DISCLAIMER}`);
  };
  draw();
  on(body, 'click', '[data-book]', async (e, t) => {
    const s = slots.find((x) => x.id === t.dataset.book);
    const v = await formDialog({ title: `Đặt lịch ${fmtDate(s.date)} · ${s.time}`, fields: [{ name: 'note', label: 'Em muốn nói về điều gì? (không bắt buộc)', type: 'textarea', rows: 3, max: 300 }], submitText: 'Đặt lịch' });
    if (!v) return;
    try {
      const b = writeBatch(db);
      const data = { slotId: s.id, uid: user.uid, studentId: user.studentId, name: user.displayName, note: v.note, createdAt: serverTimestamp() };
      b.set(ref('bookings', s.id), data); b.update(ref('slots', s.id), { taken: true });
      await b.commit(); s.taken = true; mine.push(data); draw(); toast('Đã đặt lịch. Cô hẹn gặp em nhé!');
    } catch (err) { showError(err, 'Khung giờ có thể vừa được bạn khác đặt'); }
  });
  on(body, 'click', '[data-cancel]', async (e, t) => {
    if (!(await confirmDelete('lịch hẹn này'))) return;
    try {
      const b = writeBatch(db); b.delete(ref('bookings', t.dataset.cancel)); b.update(ref('slots', t.dataset.cancel), { taken: false });
      await b.commit(); mine = mine.filter((x) => x.slotId !== t.dataset.cancel); const s = slots.find((x) => x.id === t.dataset.cancel); if (s) s.taken = false; draw(); toast('Đã hủy hẹn.');
    } catch (err) { showError(err); }
  });
}
async function viewSlotsAdmin(ctx, body) {
  const t = todayKey();
  let slots = (await list('slots', where('date', '>=', addDays(t, -7)))).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  let bookings = await list('bookings');
  const draw = () => setHTML(body, html`
    <div class="row" style="justify-content:flex-end;margin-bottom:12px"><button class="btn btn-primary" data-act="add">＋ Mở khung giờ</button></div>
    ${slots.length ? html`<div class="list">${slots.map((s) => { const b = bookings.find((x) => x.slotId === s.id); return html`<div class="list-item ${s.date < t ? '' : ''}"><div class="li-main">
      <div class="li-title">${weekdayName(s.date)}, ${fmtDate(s.date)} · ${s.time} ${s.date < t ? html`<span class="chip">Đã qua</span>` : ''}</div>
      <div class="li-sub">${COUNSELOR[s.counselor] || ''}${s.location ? ' · ' + s.location : ''}</div>
      ${b ? html`<div class="li-sub pv">📌 <b>${b.name}</b>${b.note ? ' – “' + b.note + '”' : ''}</div>` : html`<div class="li-sub">🟢 Còn trống</div>`}</div>
      <button class="icon-btn" data-del="${s.id}" aria-label="Xóa">🗑️</button></div>`; })}</div>` : emptyState('📅', 'Chưa mở khung giờ nào.')}
    ${DISCLAIMER}`);
  draw();
  on(body, 'click', '[data-act="add"]', async () => {
    const v = await formDialog({ title: 'Mở khung giờ gặp', fields: [
      { name: 'date', label: 'Ngày', type: 'date', value: addDays(t, 1), required: true, half: true },
      { name: 'time', label: 'Giờ', type: 'time', value: '10:00', required: true, half: true },
      { name: 'count', label: 'Số khung liên tiếp (mỗi khung 20 phút)', type: 'number', value: 1, min: 1, maxv: 8, half: true },
      { name: 'counselor', label: 'Người gặp', type: 'select', value: 'gvcn', options: Object.entries(COUNSELOR), half: true },
      { name: 'location', label: 'Địa điểm', value: 'Phòng tư vấn tâm lí', max: 100 }] });
    if (!v) return;
    try {
      const b = writeBatch(db); const [h, m] = v.time.split(':').map(Number);
      for (let i = 0; i < Math.min(8, v.count || 1); i++) {
        const mins = h * 60 + m + i * 20;
        b.set(doc(collection(db, 'slots')), { date: v.date, time: `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`, counselor: v.counselor, location: v.location, taken: false, createdAt: serverTimestamp() });
      }
      await b.commit(); slots = (await list('slots', where('date', '>=', addDays(t, -7)))).sort((a, b2) => (a.date + a.time).localeCompare(b2.date + b2.time)); draw(); toast('Đã mở khung giờ.');
    } catch (err) { showError(err); }
  });
  on(body, 'click', '[data-del]', async (e, t2) => {
    if (!(await confirmDelete('khung giờ này (và lịch hẹn nếu có)'))) return;
    try { const b = writeBatch(db); b.delete(ref('slots', t2.dataset.del)); b.delete(ref('bookings', t2.dataset.del)); await b.commit(); slots = slots.filter((x) => x.id !== t2.dataset.del); bookings = bookings.filter((x) => x.slotId !== t2.dataset.del); draw(); } catch (err) { showError(err); }
  });
}

// ---------- Danh bạ hỗ trợ ----------
export const DEFAULT_SUPPORT = {
  school: 'Phòng tư vấn tâm lí học đường', schoolPhone: '', schoolRoom: 'Phòng … – tầng …', schoolHours: 'Giờ ra chơi và chiều thứ … hằng tuần', counselor: '', extra: ''
};
async function viewSupport(ctx, body) {
  const { isAdmin } = ctx;
  let d = await getContent('support', DEFAULT_SUPPORT);
  const draw = () => setHTML(body, html`<div class="grid">
    <div class="card"><h3>🆘 Khi khẩn cấp</h3>
      <a class="hotline" href="tel:111" style="background:var(--accent-soft)"><b>111</b><span><strong>Tổng đài quốc gia bảo vệ trẻ em</strong><br><small>Miễn phí · 24/7 – tư vấn, hỗ trợ khi trẻ em bị bạo lực, xâm hại, bắt nạt, gặp khó khăn tâm lí</small></span></a>
      <a class="hotline" href="tel:115" style="background:var(--danger-soft)"><b>115</b><span><strong>Cấp cứu y tế</strong><br><small>Khi có nguy hiểm đến tính mạng</small></span></a></div>
    <div class="card"><h3>🏫 ${d.school}</h3>
      ${d.counselor ? html`<p>👤 ${d.counselor}</p>` : ''}${d.schoolRoom ? html`<p>📍 ${d.schoolRoom}</p>` : ''}${d.schoolHours ? html`<p>🕒 ${d.schoolHours}</p>` : ''}
      ${d.schoolPhone ? html`<p>📞 <a href="tel:${d.schoolPhone}">${d.schoolPhone}</a></p>` : ''}${d.extra ? html`<p style="white-space:pre-wrap">${d.extra}</p>` : ''}
      ${isAdmin ? html`<button class="btn btn-sm" data-act="edit">✏️ Sửa thông tin</button>` : ''}</div>
    <div class="card"><h3>💬 Trong lớp mình</h3><p>Em luôn có thể viết thư <a href="#/khi-em-can">“Khi em cần”</a> cho cô (có thể ẩn danh), hoặc <a href="#/tam-li?tab=dat-lich">đặt lịch gặp</a>.</p></div>
  </div>${DISCLAIMER}`);
  draw();
  if (!isAdmin) return;
  on(body, 'click', '[data-act="edit"]', async () => {
    const v = await formDialog({ title: 'Thông tin phòng tư vấn', wide: true, fields: [
      { name: 'school', label: 'Tên phòng/đơn vị', value: d.school, max: 120 },
      { name: 'counselor', label: 'Người phụ trách', value: d.counselor, max: 120, half: true },
      { name: 'schoolPhone', label: 'Số điện thoại', type: 'tel', value: d.schoolPhone, max: 30, half: true },
      { name: 'schoolRoom', label: 'Địa điểm', value: d.schoolRoom, max: 120, half: true },
      { name: 'schoolHours', label: 'Thời gian tiếp nhận', value: d.schoolHours, max: 150, half: true },
      { name: 'extra', label: 'Thông tin thêm', type: 'textarea', rows: 3, value: d.extra, max: 1000 }] });
    if (!v) return;
    try { await saveContent('support', v); d = { ...d, ...v }; draw(); toast('Đã lưu.'); } catch (err) { showError(err); }
  });
}
export { toDate };

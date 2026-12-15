// 4.5 Lớp mình: lịch trực nhật theo tuần, nội quy lớp, ban cán sự, sinh nhật trong tháng (chỉ ngày/tháng).
import { setDoc, serverTimestamp } from '../firebase.js';
import { html, setHTML, $, on, toast, showError, emptyState, avatar, tabBar, todayKey, addDays, parseKey, WEEKDAYS, fmtDM, pad, modal, firstName } from './ui.js';
import { state, getOne, ref, getStudents, getContent, saveContent, groupName, groupList, weekLabel, weekNumber, currentWeek } from './store.js';

export const DEFAULT_RULES = [
  'Đi học đúng giờ, mặc đồng phục và đeo khăn quàng/huy hiệu đầy đủ.',
  'Lễ phép với thầy cô, hòa nhã và tôn trọng bạn bè. Không nói tục, chửi bậy.',
  'Chuẩn bị bài và làm bài tập đầy đủ trước khi đến lớp.',
  'Giữ trật tự trong giờ học, giơ tay khi muốn phát biểu.',
  'Giữ gìn vệ sinh lớp học, trực nhật đúng lịch.',
  'Không mang điện thoại vào giờ học khi chưa được thầy cô cho phép.',
  'Không bắt nạt, trêu chọc bạn – kể cả trên mạng xã hội. Thấy bạn bị bắt nạt hãy báo cô ngay.',
  'Bảo vệ của công, tiết kiệm điện nước.'
];

/** Lịch trực nhật của một tuần (lưu ở duty/{thứ Hai}). */
export async function getDuty(wk) { return (await getOne('duty', wk)) || null; }
export function autoDuty(wk, students) {
  const groups = groupList();
  const g = groups[((weekNumber(wk) - 1) % groups.length + groups.length) % groups.length];
  const members = students.filter((s) => Number(s.group) === g);
  const days = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  members.forEach((s, i) => days[(i % 6) + 1].push(s.id));
  return { weekStart: wk, group: g, days, note: `${groupName(g)} trực nhật tuần này` };
}

export async function render(ctx) {
  const { el, query } = ctx;
  const tab = ['truc-nhat', 'noi-quy', 'can-su', 'sinh-nhat'].includes(query.get('tab')) ? query.get('tab') : 'truc-nhat';
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>🏫 Lớp ${state.settings.className} của chúng mình</h2><p>Trực nhật, nội quy, ban cán sự và sinh nhật các bạn.</p></div></div>
    ${tabBar([['truc-nhat', '🧹 Trực nhật'], ['noi-quy', '📜 Nội quy'], ['can-su', '🎖️ Ban cán sự'], ['sinh-nhat', '🎂 Sinh nhật']].map(([id, label]) => ({ id, label, href: `#/lop-minh?tab=${id}` })), tab)}
    <div id="tabBody"></div></div>`);
  const body = $('#tabBody', el);
  if (tab === 'noi-quy') return viewRules(ctx, body);
  if (tab === 'can-su') return viewOfficers(ctx, body);
  if (tab === 'sinh-nhat') return viewBirthdays(ctx, body);
  return viewDuty(ctx, body);
}

async function viewDuty(ctx, body) {
  const { query, isAdmin, user } = ctx;
  const wk = query.get('w') || currentWeek();
  const students = await getStudents();
  const name = (id) => students.find((s) => s.id === id)?.name || '';
  let duty = await getDuty(wk);
  const today = todayKey();
  const draw = () => setHTML(body, html`
    <div class="row-between" style="margin-bottom:12px">
      <div class="week-pick"><a class="icon-btn" href="#/lop-minh?tab=truc-nhat&w=${addDays(wk, -7)}" aria-label="Tuần trước">‹</a><span>${weekLabel(wk)}</span><a class="icon-btn" href="#/lop-minh?tab=truc-nhat&w=${addDays(wk, 7)}" aria-label="Tuần sau">›</a></div>
      ${isAdmin ? html`<div class="row"><button class="btn" data-act="auto">🔄 Tự xếp theo tổ</button><button class="btn btn-primary" data-act="edit">✏️ Sửa lịch</button></div>` : ''}</div>
    ${duty ? html`${duty.note ? html`<p class="note">${duty.note}</p>` : ''}
      <div class="grid-sm" style="margin-top:10px">${[1, 2, 3, 4, 5, 6].map((d) => {
        const day = addDays(wk, d - 1); const ids = duty.days?.[d] || [];
        const mine = ids.includes(user.studentId);
        return html`<div class="card ${day === today ? 'warm' : ''}" style="${mine ? 'outline:3px solid var(--accent)' : ''}"><b>${WEEKDAYS[d]}</b> <small class="muted">${fmtDM(day)}</small>
          ${day === today ? html` <span class="chip chip-yellow">Hôm nay</span>` : ''}
          <div class="stack" style="gap:6px;margin-top:8px">${ids.length ? ids.map((id) => html`<div class="row" style="gap:6px">${avatar(name(id), 'sm')}<span class="small">${name(id)}</span></div>`) : html`<span class="muted small">—</span>`}</div></div>`;
      })}</div>
      ${user.studentId && Object.entries(duty.days || {}).some(([, ids]) => ids.includes(user.studentId)) ? html`<p class="note blue" style="margin-top:12px">🧹 ${user.role === 'parent' ? 'Con' : 'Em'} có lịch trực nhật trong tuần này – nhớ đến sớm 15 phút nhé!</p>` : ''}`
      : emptyState('🧹', 'Chưa có lịch trực nhật cho tuần này.', isAdmin ? 'Bấm “Tự xếp theo tổ” để tạo nhanh.' : '')}`);
  draw();
  if (!isAdmin) return;
  const save = async (d) => { await setDoc(ref('duty', wk), { ...d, weekStart: wk, updatedAt: serverTimestamp() }); duty = d; draw(); toast('Đã lưu lịch trực nhật.'); };
  on(body, 'click', '[data-act="auto"]', async () => { try { await save(autoDuty(wk, students)); } catch (err) { showError(err); } });
  on(body, 'click', '[data-act="edit"]', () => {
    const cur = duty || { days: {}, note: '' };
    const m = modal({
      title: `Sửa lịch trực nhật · ${weekLabel(wk)}`, wide: true,
      body: html`<div class="field"><label for="dtNote">Ghi chú</label><input id="dtNote" maxlength="200" value="${cur.note || ''}"></div>
        ${[1, 2, 3, 4, 5, 6].map((d) => html`<details class="card flat" style="margin-bottom:8px" ${d === 1 ? 'open' : ''}><summary><b>${WEEKDAYS[d]}</b> <small class="muted" data-cnt="${d}">${(cur.days?.[d] || []).length} bạn</small></summary>
          <div class="grid-sm" style="margin-top:8px">${students.map((s) => html`<label class="check"><input type="checkbox" data-day="${d}" value="${s.id}" ${(cur.days?.[d] || []).includes(s.id) ? 'checked' : ''}> <span class="small">${s.name}</span></label>`)}</div></details>`)}`,
      actions: html`<button class="btn" data-close>Hủy</button><button class="btn btn-primary" data-save>Lưu</button>`
    });
    m.el.querySelector('[data-save]').onclick = async () => {
      const days = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
      m.el.querySelectorAll('input[data-day]:checked').forEach((c) => days[c.dataset.day].push(c.value));
      try { await save({ days, note: m.el.querySelector('#dtNote').value.trim() }); m.close(); } catch (err) { showError(err); }
    };
  });
}

async function viewRules(ctx, body) {
  const { isAdmin } = ctx;
  let data = await getContent('classRules', { items: DEFAULT_RULES });
  const draw = () => setHTML(body, html`<div class="card warm">
    <h3>📜 Nội quy lớp ${state.settings.className}</h3>
    <ol style="padding-left:22px;display:grid;gap:8px">${(data.items || []).map((r) => html`<li>${r}</li>`)}</ol>
    ${isAdmin ? html`<div class="row" style="justify-content:flex-end"><button class="btn btn-primary" data-act="edit">✏️ Sửa nội quy</button></div>` : ''}</div>`);
  draw();
  if (!isAdmin) return;
  on(body, 'click', '[data-act="edit"]', () => {
    const m = modal({
      title: 'Sửa nội quy (mỗi dòng một điều)', wide: true,
      body: html`<textarea id="rulesText" rows="12" maxlength="5000">${(data.items || []).join('\n')}</textarea>`,
      actions: html`<button class="btn" data-close>Hủy</button><button class="btn btn-primary" data-save>Lưu</button>`
    });
    m.el.querySelector('[data-save]').onclick = async () => {
      const items = m.el.querySelector('#rulesText').value.split('\n').map((s) => s.trim()).filter(Boolean);
      try { await saveContent('classRules', { items }); data.items = items; m.close(); draw(); toast('Đã lưu nội quy.'); } catch (err) { showError(err); }
    };
  });
}

async function viewOfficers(ctx, body) {
  const students = await getStudents();
  const officers = students.filter((s) => s.position);
  const rank = (p) => { const n = p.toLowerCase(); return n.includes('lớp trưởng') ? 0 : n.includes('lớp phó') ? 1 : n.includes('tổ trưởng') ? 2 : n.includes('tổ phó') ? 3 : 4; };
  officers.sort((a, b) => rank(a.position) - rank(b.position) || (a.group || 0) - (b.group || 0));
  setHTML(body, officers.length ? html`<div class="grid-sm">${officers.map((s) => html`<div class="card center">${avatar(s.name, 'lg')}<h3 style="margin:8px 0 2px">${s.name}</h3>
    <span class="chip chip-yellow">🎖️ ${s.position}</span><div class="small muted" style="margin-top:4px">${groupName(s.group)}</div></div>`)}</div>`
    : emptyState('🎖️', 'Chưa có danh sách ban cán sự.', ctx.isAdmin ? 'Nhập “Chức vụ” trong hồ sơ học sinh để hiện ở đây.' : ''));
}

async function viewBirthdays(ctx, body) {
  const students = await getStudents();
  const t = todayKey(); const mm = t.slice(5, 7); const md = t.slice(5);
  const nextM = pad((Number(mm) % 12) + 1);
  const pick = (m) => students.filter((s) => s.bday?.slice(0, 2) === m).sort((a, b) => a.bday.localeCompare(b.bday));
  const section = (title, arr) => html`<div class="card"><h3>${title}</h3>${arr.length ? html`<div class="list">${arr.map((s) => html`<div class="list-item ${s.bday === md ? 'unread' : ''}">${avatar(s.name, 'sm')}<div class="li-main"><div class="li-title">${s.name}</div>
    <div class="li-sub">🎂 ${s.bday.split('-').reverse().join('/')}${s.bday === md ? ' · Hôm nay! Chúc mừng sinh nhật ' + firstName(s.name) + ' 🎉' : ''}</div></div></div>`)}</div>` : html`<p class="muted">Không có bạn nào.</p>`}</div>`;
  setHTML(body, html`<div class="grid">${section(`🎂 Sinh nhật tháng ${Number(mm)}`, pick(mm))}${section(`🎈 Tháng sau (tháng ${Number(nextM)})`, pick(nextM))}</div>
    <p class="muted small" style="margin-top:10px">Chỉ hiển thị ngày và tháng sinh để bảo vệ thông tin cá nhân.</p>`);
}
export { parseKey, firstName };

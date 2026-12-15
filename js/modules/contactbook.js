// 4.4 Sổ liên lạc điện tử: GVCN gửi nhận xét tuần/tháng cho từng phụ huynh, phụ huynh phản hồi.
import { db, collection, doc, updateDoc, deleteDoc, writeBatch, where, serverTimestamp } from '../firebase.js';
import { html, setHTML, $, on, toast, showError, confirmDelete, emptyState, avatar, fmtDate, fmtDateTime, todayKey, addDays, monthOf, fmtMonth } from './ui.js';
import { list, ref, getStudents, weekLabel, currentWeek } from './store.js';

const PERIOD = { week: 'Nhận xét tuần', month: 'Nhận xét tháng', other: 'Trao đổi' };
const defaultTitle = (p) => (p === 'week' ? `Nhận xét ${weekLabel(currentWeek())}` : p === 'month' ? `Nhận xét ${fmtMonth(monthOf(todayKey())).toLowerCase()}` : 'Cô trao đổi');

export async function render(ctx) {
  if (ctx.role === 'parent') return viewParent(ctx);
  if (ctx.params[0] === 'nhieu') return viewBulk(ctx);
  if (ctx.params[0]) return viewThread(ctx, ctx.params[0]);
  return viewOverview(ctx);
}

const entryCard = (e, admin) => html`<div class="card" style="margin-bottom:10px">
  <div class="row-between"><span class="chip chip-blue">${PERIOD[e.period] || 'Nhận xét'}</span><small class="muted">${fmtDate(e.date)}</small></div>
  <h3 style="margin:8px 0 4px">${e.title}</h3>
  <div class="chat"><div class="bubble them">${e.content}<small>Cô chủ nhiệm</small></div>
  ${e.parentReply ? html`<div class="bubble me">${e.parentReply}<small>${e.parentName || 'Phụ huynh'} · ${fmtDateTime(e.parentReplyAt)}</small></div>` : ''}</div>
  ${admin ? html`<div class="row" style="justify-content:flex-end">${e.parentReply ? '' : html`<span class="chip chip-orange">Phụ huynh chưa phản hồi</span>`}<button class="btn btn-sm btn-danger-ghost" data-del="${e.id}">Xóa</button></div>`
    : html`<div class="chat-box"><textarea data-reply-text="${e.id}" maxlength="2000" rows="2" placeholder="${e.parentReply ? 'Sửa phản hồi…' : 'Phụ huynh phản hồi cô…'}">${''}</textarea><button class="btn btn-primary" data-reply="${e.id}">Gửi</button></div>`}
</div>`;

async function viewOverview(ctx) {
  const { el } = ctx;
  const students = await getStudents();
  const recent = await list('contactBook', where('date', '>=', addDays(todayKey(), -45)));
  const last = {};
  recent.forEach((e) => { if (!last[e.studentId] || e.date > last[e.studentId].date) last[e.studentId] = e; });
  const replies = recent.filter((e) => e.parentReply).length;
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>📒 Sổ liên lạc điện tử</h2><p>45 ngày qua: ${recent.length} nhận xét đã gửi · ${replies} phản hồi của phụ huynh.</p></div>
      <a class="btn btn-primary" href="#/so-lien-lac/nhieu">✍️ Viết cho nhiều em</a></div>
    ${students.length ? html`<div class="list">${students.map((s) => {
      const e = last[s.id];
      return html`<a class="list-item clickable" href="#/so-lien-lac/${s.id}">${avatar(s.name, 'sm')}<div class="li-main"><div class="li-title">${s.name}</div>
        <div class="li-sub">${e ? `${fmtDate(e.date)} · ${e.title}` : 'Chưa gửi nhận xét gần đây'}</div></div>
        ${e?.parentReply ? html`<span class="chip chip-green">💬 PH đã phản hồi</span>` : e ? html`<span class="chip">Đã gửi</span>` : ''}</a>`;
    })}</div>` : emptyState('🧑‍🎓', 'Chưa có học sinh.')}</div>`);
}

async function viewThread(ctx, sid) {
  const { el } = ctx;
  const students = await getStudents();
  const s = students.find((x) => x.id === sid);
  let entries = (await list('contactBook', where('studentId', '==', sid))).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const draw = () => setHTML($('#cbList', el), entries.length ? entries.map((e) => entryCard(e, true)) : emptyState('📒', 'Chưa có nhận xét nào.'));
  setHTML(el, html`<div class="page">
    <div class="page-head"><div class="row">${avatar(s?.name || '?')}<div><h2>📒 ${s?.name || ''}</h2><p>Sổ liên lạc với phụ huynh em ${s?.name || ''}</p></div></div><a class="btn" href="#/so-lien-lac">← Danh sách</a></div>
    <div class="card" style="margin-bottom:14px"><h3>✍️ Viết nhận xét mới</h3>
      <div class="form-grid">
        <div class="field half"><label for="cbPeriod">Loại</label><select id="cbPeriod">${Object.entries(PERIOD).map(([k, v]) => html`<option value="${k}">${v}</option>`)}</select></div>
        <div class="field half"><label for="cbTitle">Tiêu đề</label><input id="cbTitle" maxlength="150" value="${defaultTitle('week')}"></div>
        <div class="field"><label for="cbContent">Nội dung</label><textarea id="cbContent" rows="4" maxlength="3000" placeholder="Ưu điểm, điều cần cố gắng, đề nghị phụ huynh phối hợp…"></textarea></div>
      </div><div class="row" style="justify-content:flex-end"><button class="btn btn-primary" id="cbSend">Gửi phụ huynh</button></div></div>
    <div id="cbList"></div></div>`);
  draw();
  $('#cbPeriod', el).onchange = (e) => { $('#cbTitle', el).value = defaultTitle(e.target.value); };
  $('#cbSend', el).onclick = async () => {
    const content = $('#cbContent', el).value.trim();
    if (!content) return toast('Hãy nhập nội dung nhận xét.', 'err');
    try {
      const r = doc(collection(db, 'contactBook'));
      const data = { studentId: sid, period: $('#cbPeriod', el).value, title: $('#cbTitle', el).value.trim() || 'Nhận xét', content, date: todayKey(), createdAt: serverTimestamp() };
      const b = writeBatch(db); b.set(r, data); await b.commit();
      entries.unshift({ id: r.id, ...data }); $('#cbContent', el).value = ''; draw(); toast('Đã gửi nhận xét đến phụ huynh.');
    } catch (err) { showError(err); }
  };
  on(el, 'click', '[data-del]', async (e, t) => {
    if (!(await confirmDelete('nhận xét này'))) return;
    try { await deleteDoc(ref('contactBook', t.dataset.del)); entries = entries.filter((x) => x.id !== t.dataset.del); draw(); } catch (err) { showError(err); }
  });
}

async function viewBulk(ctx) {
  const { el } = ctx;
  const students = await getStudents();
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>✍️ Viết nhận xét cho nhiều em</h2><p>Chỉ những ô có nội dung mới được gửi.</p></div><a class="btn" href="#/so-lien-lac">← Quay lại</a></div>
    <div class="card" style="margin-bottom:12px"><div class="form-grid">
      <div class="field half"><label for="bkPeriod">Loại</label><select id="bkPeriod">${Object.entries(PERIOD).map(([k, v]) => html`<option value="${k}">${v}</option>`)}</select></div>
      <div class="field half"><label for="bkTitle">Tiêu đề chung</label><input id="bkTitle" maxlength="150" value="${defaultTitle('week')}"></div></div></div>
    <div class="stack">${students.map((s) => html`<div class="card flat"><label class="row" for="bk_${s.id}" style="margin-bottom:6px">${avatar(s.name, 'sm')}<b>${s.name}</b></label>
      <textarea id="bk_${s.id}" data-sid="${s.id}" rows="2" maxlength="3000" placeholder="Nhận xét cho phụ huynh em ${s.name}…"></textarea></div>`)}</div>
    <div class="sticky-actions"><button class="btn btn-primary btn-lg" id="bkSend">📨 Gửi tất cả</button></div></div>`);
  $('#bkPeriod', el).onchange = (e) => { $('#bkTitle', el).value = defaultTitle(e.target.value); };
  $('#bkSend', el).onclick = async (ev) => {
    const items = [...el.querySelectorAll('textarea[data-sid]')].filter((t) => t.value.trim());
    if (!items.length) return toast('Chưa có nội dung nào.', 'err');
    ev.target.disabled = true;
    try {
      const b = writeBatch(db);
      items.forEach((t) => b.set(doc(collection(db, 'contactBook')), { studentId: t.dataset.sid, period: $('#bkPeriod', el).value, title: $('#bkTitle', el).value.trim() || 'Nhận xét', content: t.value.trim(), date: todayKey(), createdAt: serverTimestamp() }));
      await b.commit(); toast(`Đã gửi ${items.length} nhận xét.`); ctx.go('#/so-lien-lac');
    } catch (err) { showError(err); ev.target.disabled = false; }
  };
}

async function viewParent(ctx) {
  const { el, user } = ctx;
  let entries = (await list('contactBook', where('studentId', '==', user.studentId))).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const draw = () => setHTML($('#cbList', el), entries.length ? entries.map((e) => entryCard(e, false)) : emptyState('📒', 'Cô chưa gửi nhận xét nào.'));
  setHTML(el, html`<div class="page"><div class="page-head"><div><h2>📒 Sổ liên lạc</h2><p>Nhận xét của cô chủ nhiệm về con. Quý phụ huynh có thể phản hồi ngay dưới mỗi nhận xét.</p></div></div>
    <div id="cbList"></div></div>`);
  draw();
  on(el, 'click', '[data-reply]', async (e, t) => {
    const id = t.dataset.reply;
    const text = $(`[data-reply-text="${id}"]`, el).value.trim();
    if (!text) return toast('Hãy nhập nội dung phản hồi.', 'err');
    try {
      await updateDoc(ref('contactBook', id), { parentReply: text, parentReplyAt: serverTimestamp(), parentName: user.displayName });
      Object.assign(entries.find((x) => x.id === id), { parentReply: text, parentReplyAt: new Date(), parentName: user.displayName });
      draw(); toast('Đã gửi phản hồi đến cô.');
    } catch (err) { showError(err); }
  });
}

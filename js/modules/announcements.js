// 4.4 Bảng tin: nhãn Khẩn/Học tập/Hoạt động, đối tượng, ghim, đếm người đã đọc.
import { db, collection, addDoc, updateDoc, deleteDoc, where, serverTimestamp } from '../firebase.js';
import { html, setHTML, $, on, toast, showError, confirmDelete, formDialog, emptyState, timeAgo, toDate, modal } from './ui.js';
import { list, ref, ANN_TAGS, AUDIENCE } from './store.js';

export async function fetchAnnouncements(user) {
  const items = user.role === 'admin'
    ? await list('announcements')
    : await list('announcements', where('audience', 'in', ['all', user.role === 'student' ? 'students' : 'parents']));
  return items.sort((a, b) => (b.pinned === true) - (a.pinned === true) || (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
}
export const isUnread = (a, user) => user.role !== 'admin' && !a.readBy?.[user.uid];
export async function markRead(a, user) {
  if (!isUnread(a, user)) return;
  await updateDoc(ref('announcements', a.id), { [`readBy.${user.uid}`]: user.role });
  a.readBy = { ...(a.readBy || {}), [user.uid]: user.role };
}
export function annCard(a, user, { collapsed = true, admin = false, readers = null } = {}) {
  const tag = ANN_TAGS[a.tag] || ANN_TAGS.hoc_tap;
  const reads = Object.values(a.readBy || {});
  return html`<article class="card ann tag-${a.tag} ${isUnread(a, user) ? 'unread' : ''} ${collapsed ? 'collapsed' : ''}" data-ann="${a.id}">
    <div class="row-between"><div class="row">${a.pinned ? html`<span class="chip chip-yellow">📌 Ghim</span>` : ''}<span class="chip ${a.tag === 'khan' ? 'chip-red' : a.tag === 'hoat_dong' ? 'chip-yellow' : 'chip-blue'}">${tag.emoji} ${tag.label}</span>
      ${admin ? html`<span class="chip">👥 ${AUDIENCE[a.audience] || ''}</span>` : ''}</div><small class="muted">${timeAgo(a.createdAt)}</small></div>
    <h3 class="ann-title" style="margin:8px 0 4px">${a.title}</h3>
    <div class="ann-body">${a.body}</div>
    ${admin ? html`<div class="row-between" style="margin-top:10px">
      <button class="btn btn-sm btn-ghost" data-readers="${a.id}">👁️ Đã đọc: ${reads.filter((r) => r === 'student').length}${readers ? '/' + readers.student : ''} HS · ${reads.filter((r) => r === 'parent').length}${readers ? '/' + readers.parent : ''} PH</button>
      <div class="row"><button class="btn btn-sm" data-pin="${a.id}">${a.pinned ? 'Bỏ ghim' : '📌 Ghim'}</button><button class="btn btn-sm" data-edit="${a.id}">Sửa</button><button class="btn btn-sm btn-danger-ghost" data-del="${a.id}">Xóa</button></div></div>` : ''}
  </article>`;
}

export async function render(ctx) {
  const { el, user, isAdmin } = ctx;
  let items = await fetchAnnouncements(user);
  let readers = null; let users = [];
  if (isAdmin) {
    try {
      users = (await list('users')).filter((u) => u.status === 'active');
      readers = { student: users.filter((u) => u.role === 'student').length, parent: users.filter((u) => u.role === 'parent').length };
    } catch { /* bỏ qua */ }
  }
  let fTag = '';
  const draw = () => {
    const shown = items.filter((a) => !fTag || a.tag === fTag);
    setHTML($('#annList', el), shown.length ? html`<div class="stack">${shown.map((a) => annCard(a, user, { admin: isAdmin, readers, collapsed: !isAdmin }))}</div>` : emptyState('📭', 'Chưa có thông báo nào.'));
    const unread = items.filter((a) => isUnread(a, user)).length;
    const mb = $('#btnAllRead', el); if (mb) mb.hidden = !unread;
  };
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>📢 Bảng tin lớp</h2><p>${isAdmin ? 'Gửi thông báo đến học sinh, phụ huynh hoặc cả lớp.' : 'Chạm vào thông báo để đọc đầy đủ.'}</p></div>
      <div class="row">${isAdmin ? html`<button class="btn btn-primary" id="btnAdd">＋ Thông báo mới</button>` : html`<button class="btn" id="btnAllRead" hidden>✔ Đánh dấu đã đọc hết</button>`}</div></div>
    <div class="tabs">${[['', 'Tất cả'], ...Object.entries(ANN_TAGS).map(([k, v]) => [k, `${v.emoji} ${v.label}`])].map(([k, l]) => html`<button class="tab ${k === fTag ? 'active' : ''}" data-tag="${k}">${l}</button>`)}</div>
    <div id="annList"></div></div>`);
  draw();
  on(el, 'click', '[data-tag]', (e, t) => { fTag = t.dataset.tag; el.querySelectorAll('[data-tag]').forEach((b) => b.classList.toggle('active', b === t)); draw(); });
  on(el, 'click', '[data-ann]', async (e, card) => {
    if (isAdmin || e.target.closest('button')) return;
    card.classList.remove('collapsed');
    const a = items.find((x) => x.id === card.dataset.ann);
    try { await markRead(a, user); card.classList.remove('unread'); draw(); $(`[data-ann="${a.id}"]`, el)?.classList.remove('collapsed'); } catch (err) { console.warn(err); }
  });
  $('#btnAllRead', el)?.addEventListener('click', async () => {
    try { await Promise.all(items.filter((a) => isUnread(a, user)).map((a) => markRead(a, user))); draw(); toast('Đã đánh dấu đọc hết.'); } catch (err) { showError(err); }
  });
  if (!isAdmin) return;
  const form = (a = {}) => formDialog({
    title: a.id ? 'Sửa thông báo' : 'Thông báo mới', wide: true,
    fields: [
      { name: 'title', label: 'Tiêu đề', value: a.title, required: true, max: 150 },
      { name: 'body', label: 'Nội dung', type: 'textarea', rows: 6, value: a.body, required: true, max: 5000 },
      { name: 'tag', label: 'Nhãn', type: 'select', value: a.tag || 'hoc_tap', options: Object.entries(ANN_TAGS).map(([k, v]) => [k, `${v.emoji} ${v.label}`]), half: true },
      { name: 'audience', label: 'Gửi đến', type: 'select', value: a.audience || 'all', options: Object.entries(AUDIENCE), half: true },
      { name: 'pinned', label: 'Ghim lên đầu', type: 'checkbox', value: a.pinned, checkLabel: '📌 Ghim thông báo này lên đầu bảng tin' }
    ]
  });
  $('#btnAdd', el).onclick = async () => {
    const v = await form(); if (!v) return;
    try {
      const data = { ...v, readBy: {}, createdAt: serverTimestamp() };
      const r = await addDoc(collection(db, 'announcements'), data);
      items.unshift({ id: r.id, ...data, createdAt: new Date() }); draw(); toast('Đã đăng thông báo.');
    } catch (err) { showError(err); }
  };
  on(el, 'click', '[data-edit]', async (e, t) => {
    const a = items.find((x) => x.id === t.dataset.edit);
    const v = await form(a); if (!v) return;
    try { await updateDoc(ref('announcements', a.id), v); Object.assign(a, v); draw(); toast('Đã lưu.'); } catch (err) { showError(err); }
  });
  on(el, 'click', '[data-pin]', async (e, t) => {
    const a = items.find((x) => x.id === t.dataset.pin);
    try { await updateDoc(ref('announcements', a.id), { pinned: !a.pinned }); a.pinned = !a.pinned; items = await fetchAnnouncements(user); draw(); } catch (err) { showError(err); }
  });
  on(el, 'click', '[data-del]', async (e, t) => {
    if (!(await confirmDelete('thông báo này'))) return;
    try { await deleteDoc(ref('announcements', t.dataset.del)); items = items.filter((x) => x.id !== t.dataset.del); draw(); toast('Đã xóa.'); } catch (err) { showError(err); }
  });
  on(el, 'click', '[data-readers]', (e, t) => {
    const a = items.find((x) => x.id === t.dataset.readers);
    const read = new Set(Object.keys(a.readBy || {}));
    const targets = users.filter((u) => a.audience === 'all' || (a.audience === 'students' ? u.role === 'student' : u.role === 'parent'));
    const yes = targets.filter((u) => read.has(u.id)); const no = targets.filter((u) => !read.has(u.id));
    modal({ title: `👁️ ${a.title}`, body: html`<p><b>Đã đọc (${yes.length})</b></p><p class="small">${yes.map((u) => u.displayName).join(', ') || '—'}</p>
      <p><b>Chưa đọc (${no.length})</b></p><p class="small muted">${no.map((u) => u.displayName).join(', ') || '—'}</p>` });
  });
}

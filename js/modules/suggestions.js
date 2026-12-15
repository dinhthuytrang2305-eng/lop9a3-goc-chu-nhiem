// 4.5 Hộp thư góp ý cho lớp – GVCN trả lời.
import { db, collection, addDoc, updateDoc, deleteDoc, where, serverTimestamp } from '../firebase.js';
import { html, setHTML, $, on, toast, showError, confirmDelete, emptyState, timeAgo, toDate } from './ui.js';
import { list, ref, ROLE_LABEL } from './store.js';

const CATS = ['📚 Học tập', '📏 Nề nếp', '🎉 Hoạt động', '🏫 Cơ sở vật chất', '💬 Khác'];

export async function render(ctx) {
  const { el, user, isAdmin } = ctx;
  let items = isAdmin ? await list('suggestions') : await list('suggestions', where('uid', '==', user.uid));
  let filter = isAdmin ? 'new' : '';
  const draw = () => {
    items.sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
    const shown = items.filter((s) => !filter || (filter === 'new' ? s.status === 'new' : s.status !== 'new'));
    setHTML($('#sgList', el), shown.length ? shown.map((s) => html`<div class="card" style="margin-bottom:10px">
      <div class="row-between"><span class="chip">${s.category || '💬 Khác'}</span><small class="muted">${timeAgo(s.createdAt)}</small></div>
      ${isAdmin ? html`<p class="small muted pv" style="margin:6px 0 0">${s.authorName} · ${ROLE_LABEL[s.role] || ''}</p>` : ''}
      <div class="chat"><div class="bubble ${isAdmin ? 'them' : 'me'}">${s.text}</div>
      ${s.reply ? html`<div class="bubble ${isAdmin ? 'me' : 'them'}">${s.reply}<small>Cô trả lời · ${timeAgo(s.repliedAt)}</small></div>` : (isAdmin ? '' : html`<small class="muted">⏳ Cô sẽ trả lời sớm.</small>`)}</div>
      ${isAdmin ? html`<div class="chat-box"><textarea data-rt="${s.id}" rows="2" maxlength="2000" placeholder="${s.reply ? 'Sửa câu trả lời…' : 'Trả lời em/phụ huynh…'}"></textarea><button class="btn btn-primary" data-reply="${s.id}">Gửi</button><button class="icon-btn" data-del="${s.id}" aria-label="Xóa">🗑️</button></div>` : ''}
    </div>`) : emptyState('📬', isAdmin ? 'Không có góp ý nào trong mục này.' : 'Bạn chưa gửi góp ý nào.'));
  };
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>💡 Hộp thư góp ý</h2><p>${isAdmin ? 'Ý kiến của học sinh và phụ huynh về lớp.' : 'Góp ý để lớp mình tốt hơn. Chỉ cô đọc được góp ý của bạn.'}</p></div></div>
    ${isAdmin ? html`<div class="tabs">${[['new', '🆕 Chưa trả lời'], ['done', '✅ Đã trả lời'], ['', 'Tất cả']].map(([k, l]) => html`<button class="tab ${k === filter ? 'active' : ''}" data-f="${k}">${l}</button>`)}</div>`
      : html`<div class="card" style="margin-bottom:14px"><h3>✍️ Gửi góp ý</h3>
        <div class="field"><label for="sgCat">Chủ đề</label><select id="sgCat">${CATS.map((c) => html`<option>${c}</option>`)}</select></div>
        <div class="field"><label for="sgText">Nội dung</label><textarea id="sgText" rows="4" maxlength="2000" placeholder="Bạn muốn lớp mình thay đổi điều gì?"></textarea></div>
        <div class="row" style="justify-content:flex-end"><button class="btn btn-primary" id="sgSend">Gửi cô</button></div></div>`}
    <div id="sgList"></div></div>`);
  draw();
  on(el, 'click', '[data-f]', (e, t) => { filter = t.dataset.f; el.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('active', b === t)); draw(); });
  $('#sgSend', el)?.addEventListener('click', async (ev) => {
    const text = $('#sgText', el).value.trim();
    if (!text) return toast('Hãy nhập nội dung góp ý.', 'err');
    ev.target.disabled = true;
    try {
      const data = { uid: user.uid, role: user.role, authorName: user.displayName, category: $('#sgCat', el).value, text, status: 'new', createdAt: serverTimestamp() };
      const r = await addDoc(collection(db, 'suggestions'), data);
      items.unshift({ id: r.id, ...data, createdAt: new Date() }); $('#sgText', el).value = ''; draw(); toast('Đã gửi góp ý. Cảm ơn bạn!');
    } catch (err) { showError(err); } finally { ev.target.disabled = false; }
  });
  on(el, 'click', '[data-reply]', async (e, t) => {
    const s = items.find((x) => x.id === t.dataset.reply);
    const reply = $(`[data-rt="${s.id}"]`, el).value.trim();
    if (!reply) return toast('Hãy nhập câu trả lời.', 'err');
    try {
      await updateDoc(ref('suggestions', s.id), { reply, repliedAt: serverTimestamp(), status: 'replied' });
      Object.assign(s, { reply, repliedAt: new Date(), status: 'replied' }); draw(); toast('Đã trả lời.');
      window.dispatchEvent(new CustomEvent('app:badges'));
    } catch (err) { showError(err); }
  });
  on(el, 'click', '[data-del]', async (e, t) => {
    if (!(await confirmDelete('góp ý này'))) return;
    try { await deleteDoc(ref('suggestions', t.dataset.del)); items = items.filter((x) => x.id !== t.dataset.del); draw(); } catch (err) { showError(err); }
  });
}

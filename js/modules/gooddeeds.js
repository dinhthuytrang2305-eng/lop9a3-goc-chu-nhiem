// 4.5 Gương tốt việc tốt: học sinh đề cử bạn → GVCN duyệt rồi đăng → cả lớp thả tim.
import { db, collection, addDoc, updateDoc, deleteDoc, where, serverTimestamp, deleteField, increment } from '../firebase.js';
import { html, setHTML, $, on, toast, showError, confirmDelete, formDialog, emptyState, timeAgo, toDate, icons, avatar } from './ui.js';
import { list, ref, getStudents } from './store.js';
import { burst, originOf } from './fx.js';

export async function render(ctx) {
  const { el, user, isAdmin } = ctx;
  const students = await getStudents();
  const sortByTime = (arr) => arr.sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
  let approved = sortByTime(await list('goodDeeds', where('status', '==', 'approved')));
  let pending = isAdmin ? sortByTime(await list('goodDeeds', where('status', '==', 'pending')))
    : user.role === 'student' ? sortByTime((await list('goodDeeds', where('nominatedBy', '==', user.uid))).filter((d) => d.status !== 'approved')) : [];
  const deedCard = (d, mode) => {
    const liked = !!d.hearts?.[user.uid];
    return html`<div class="card" style="margin-bottom:10px"><div class="row">${avatar(d.nomineeName)}<div class="grow"><b>${d.nomineeName}</b>
      <div class="small muted">${d.nominatorName ? `Đề cử bởi ${d.nominatorName}` : 'Cô ghi nhận'} · ${timeAgo(d.createdAt)}</div></div>
      ${mode === 'approved' ? html`<button class="btn btn-ghost heart-btn ${liked ? 'on' : ''}" data-heart="${d.id}" aria-pressed="${String(liked)}" aria-label="Thả tim">${liked ? icons.heartFill : icons.heart} ${d.heartCount || 0}</button>` : html`<span class="chip ${d.status === 'rejected' ? 'chip-red' : 'chip-orange'}">${d.status === 'rejected' ? 'Chưa được đăng' : '⏳ Chờ cô duyệt'}</span>`}</div>
      <p style="margin:10px 0 0;white-space:pre-wrap">🌻 ${d.content}</p>
      ${isAdmin ? html`<div class="row" style="justify-content:flex-end;margin-top:8px">${mode === 'pending' ? html`<button class="btn btn-sm btn-primary" data-ok="${d.id}">✅ Duyệt & đăng</button><button class="btn btn-sm" data-no="${d.id}">Không đăng</button>` : ''}<button class="btn btn-sm btn-danger-ghost" data-del="${d.id}">Xóa</button></div>` : ''}
    </div>`;
  };
  const draw = () => {
    setHTML($('#gdBody', el), html`
      ${pending.length ? html`<h3>${isAdmin ? `⏳ Chờ duyệt (${pending.length})` : 'Đề cử của bạn'}</h3>${pending.map((d) => deedCard(d, 'pending'))}<h3 style="margin-top:18px">🌻 Đã đăng</h3>` : ''}
      ${approved.length ? approved.map((d) => deedCard(d, 'approved')) : emptyState('🌻', 'Chưa có gương tốt nào được đăng.', 'Hãy là người đầu tiên đề cử một bạn tốt bụng!')}`);
  };
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>🌻 Gương tốt việc tốt</h2><p>Lan tỏa những việc làm đẹp trong lớp mình.</p></div>
      ${user.role === 'student' ? html`<button class="btn btn-accent" id="btnNominate">💐 Đề cử một bạn</button>` : ''}
      ${isAdmin ? html`<button class="btn btn-primary" id="btnPost">＋ Cô ghi nhận</button>` : ''}</div>
    <div id="gdBody"></div></div>`);
  draw();
  const nominate = async (admin) => {
    const v = await formDialog({
      title: admin ? 'Cô ghi nhận gương tốt' : 'Đề cử gương tốt',
      fields: [
        { name: 'nomineeId', label: 'Bạn được đề cử', type: 'select', required: true, options: [['', '— Chọn bạn —'], ...students.filter((s) => s.id !== user.studentId).map((s) => [s.id, s.name])] },
        { name: 'content', label: 'Việc tốt bạn ấy đã làm', type: 'textarea', rows: 4, required: true, max: 1000, placeholder: 'VD: Bạn nhặt được ví và trả lại cho cô lao công.' }
      ]
    });
    if (!v) return;
    const s = students.find((x) => x.id === v.nomineeId);
    try {
      const data = admin
        ? { nomineeId: s.id, nomineeName: s.name, content: v.content, status: 'approved', createdAt: serverTimestamp(), hearts: {}, heartCount: 0 }
        : { nomineeId: s.id, nomineeName: s.name, content: v.content, nominatedBy: user.uid, nominatorName: user.displayName, status: 'pending', createdAt: serverTimestamp(), hearts: {}, heartCount: 0 };
      const r = await addDoc(collection(db, 'goodDeeds'), data);
      (admin ? approved : pending).unshift({ id: r.id, ...data, createdAt: new Date() }); draw();
      toast(admin ? 'Đã đăng.' : 'Đã gửi đề cử. Cô sẽ duyệt rồi đăng lên cho cả lớp.');
    } catch (err) { showError(err); }
  };
  $('#btnNominate', el)?.addEventListener('click', () => nominate(false));
  $('#btnPost', el)?.addEventListener('click', () => nominate(true));
  on(el, 'click', '[data-heart]', async (e, t) => {
    const d = approved.find((x) => x.id === t.dataset.heart);
    const liked = !!d.hearts?.[user.uid]; const at = originOf(t);
    try {
      await updateDoc(ref('goodDeeds', d.id), { [`hearts.${user.uid}`]: liked ? deleteField() : true, heartCount: increment(liked ? -1 : 1) });
      d.hearts = { ...(d.hearts || {}) }; if (liked) delete d.hearts[user.uid]; else d.hearts[user.uid] = true;
      d.heartCount = (d.heartCount || 0) + (liked ? -1 : 1); draw(); if (!liked) burst(at, ['❤️', '💖', '💛']);
    } catch (err) { showError(err); }
  });
  on(el, 'click', '[data-ok]', async (e, t) => {
    const d = pending.find((x) => x.id === t.dataset.ok);
    try {
      await updateDoc(ref('goodDeeds', d.id), { status: 'approved', nominatedBy: deleteField(), approvedAt: serverTimestamp() });
      pending = pending.filter((x) => x !== d); d.status = 'approved'; approved.unshift(d); draw(); toast('Đã đăng lên cho cả lớp.');
      window.dispatchEvent(new CustomEvent('app:badges'));
    } catch (err) { showError(err); }
  });
  on(el, 'click', '[data-no]', async (e, t) => {
    try { await updateDoc(ref('goodDeeds', t.dataset.no), { status: 'rejected' }); pending = pending.filter((x) => x.id !== t.dataset.no); draw(); window.dispatchEvent(new CustomEvent('app:badges')); } catch (err) { showError(err); }
  });
  on(el, 'click', '[data-del]', async (e, t) => {
    if (!(await confirmDelete('bài này'))) return;
    try { await deleteDoc(ref('goodDeeds', t.dataset.del)); approved = approved.filter((x) => x.id !== t.dataset.del); pending = pending.filter((x) => x.id !== t.dataset.del); draw(); } catch (err) { showError(err); }
  });
}

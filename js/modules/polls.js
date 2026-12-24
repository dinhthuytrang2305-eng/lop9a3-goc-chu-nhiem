// 4.5 Bình chọn ẩn danh: GVCN tạo câu hỏi, học sinh bình chọn, chỉ hiện kết quả tổng.
import { db, collection, addDoc, updateDoc, deleteDoc, serverTimestamp, increment } from '../firebase.js';
import { html, setHTML, on, toast, showError, confirmDelete, formDialog, emptyState, toDate, timeAgo } from './ui.js';
import { list, ref, getStudents } from './store.js';
import { burst, originOf } from './fx.js';

const KEYS = ['a', 'b', 'c', 'd', 'e', 'f'];

export async function render(ctx) {
  const { el, user, isAdmin } = ctx;
  let polls = (await list('polls')).sort((a, b) => (b.open === true) - (a.open === true) || (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
  const nStudents = isAdmin ? (await getStudents()).length : 0;
  const results = (p) => html`<div class="stack" style="gap:8px">${p.options.map((o, i) => {
    const c = p.counts?.[KEYS[i]] || 0; const pct = p.total ? Math.round((c / p.total) * 100) : 0;
    return html`<div><div class="row-between small"><span>${o}</span><b class="num">${c} phiếu · ${pct}%</b></div><div class="progress"><span style="width:${pct}%;background:var(--series-${(i % 6) + 1})"></span></div></div>`;
  })}</div>`;
  const draw = () => setHTML(el.querySelector('#plList'), polls.length ? polls.map((p) => {
    const voted = !!p.voters?.[user.uid];
    return html`<div class="card" style="margin-bottom:12px">
      <div class="row-between"><span class="chip ${p.open ? 'chip-green' : ''}">${p.open ? '🟢 Đang mở' : '🔒 Đã đóng'}</span><small class="muted">${timeAgo(p.createdAt)} · ${p.total || 0} phiếu${isAdmin && nStudents ? ` / ${nStudents} em` : ''}</small></div>
      <h3 style="margin:10px 0">${p.question}</h3>
      ${!isAdmin && p.open && !voted ? html`<div class="choice-grid">${p.options.map((o, i) => html`<button class="btn btn-lg" data-vote="${p.id}" data-k="${KEYS[i]}">${o}</button>`)}</div>
        <p class="small muted" style="margin-top:8px">🔒 Ẩn danh: web chỉ lưu tổng số phiếu, không lưu bạn chọn phương án nào.</p>`
        : html`${!isAdmin && voted ? html`<p class="chip chip-blue" style="margin-bottom:8px">✔ Bạn đã bình chọn</p>` : ''}${results(p)}`}
      ${isAdmin ? html`<div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn btn-sm" data-toggle="${p.id}">${p.open ? '🔒 Đóng bình chọn' : '🟢 Mở lại'}</button><button class="btn btn-sm btn-danger-ghost" data-del="${p.id}">Xóa</button></div>` : ''}
    </div>`;
  }) : emptyState('🗳️', 'Chưa có cuộc bình chọn nào.'));
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>🗳️ Bình chọn</h2><p>Ý kiến của mỗi bạn đều quan trọng. Bình chọn hoàn toàn ẩn danh.</p></div>
      ${isAdmin ? html`<button class="btn btn-primary" id="btnAdd">＋ Tạo bình chọn</button>` : ''}</div>
    <div id="plList"></div></div>`);
  draw();
  on(el, 'click', '[data-vote]', async (e, t) => {
    const p = polls.find((x) => x.id === t.dataset.vote); const at = originOf(t);
    el.querySelectorAll(`[data-vote="${p.id}"]`).forEach((b) => { b.disabled = true; });
    try {
      await updateDoc(ref('polls', p.id), { [`counts.${t.dataset.k}`]: increment(1), total: increment(1), [`voters.${user.uid}`]: true });
      p.counts[t.dataset.k] = (p.counts[t.dataset.k] || 0) + 1; p.total = (p.total || 0) + 1; p.voters = { ...(p.voters || {}), [user.uid]: true };
      draw(); burst(at, ['🎉', '🗳️', '⭐']); toast('Cảm ơn bạn đã bình chọn!');
    } catch (err) { showError(err); draw(); }
  });
  if (!isAdmin) return;
  el.querySelector('#btnAdd').onclick = async () => {
    const v = await formDialog({
      title: 'Tạo bình chọn',
      fields: [{ name: 'question', label: 'Câu hỏi', required: true, max: 200, placeholder: 'VD: Lớp mình đi dã ngoại ở đâu?' },
        ...KEYS.map((k, i) => ({ name: k, label: `Phương án ${i + 1}${i < 2 ? '' : ' (không bắt buộc)'}`, required: i < 2, max: 100, half: true }))]
    });
    if (!v) return;
    const options = KEYS.map((k) => v[k]).filter(Boolean);
    try {
      const data = { question: v.question, options, open: true, counts: Object.fromEntries(KEYS.map((k) => [k, 0])), total: 0, voters: {}, createdAt: serverTimestamp() };
      const r = await addDoc(collection(db, 'polls'), data);
      polls.unshift({ id: r.id, ...data, createdAt: new Date() }); draw(); toast('Đã tạo bình chọn.');
    } catch (err) { showError(err); }
  };
  on(el, 'click', '[data-toggle]', async (e, t) => {
    const p = polls.find((x) => x.id === t.dataset.toggle);
    try { await updateDoc(ref('polls', p.id), { open: !p.open }); p.open = !p.open; draw(); } catch (err) { showError(err); }
  });
  on(el, 'click', '[data-del]', async (e, t) => {
    if (!(await confirmDelete('cuộc bình chọn này'))) return;
    try { await deleteDoc(ref('polls', t.dataset.del)); polls = polls.filter((x) => x.id !== t.dataset.del); draw(); } catch (err) { showError(err); }
  });
}

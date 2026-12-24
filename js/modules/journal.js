// 4.3 Nhật ký chủ nhiệm: nhận xét & các lần trao đổi với phụ huynh (chỉ GVCN xem).
import { db, collection, addDoc, updateDoc, deleteDoc, serverTimestamp } from '../firebase.js';
import { html, setHTML, $, on, toast, showError, confirmDelete, formDialog, emptyState, fmtDate, todayKey, normalizeVN } from './ui.js';
import { list, ref, getStudents, studentName } from './store.js';

export const JOURNAL_TYPES = {
  nhan_xet: '📝 Nhận xét học sinh',
  trao_doi_ph: '📞 Trao đổi với phụ huynh',
  su_viec: '⚡ Sự việc cần lưu ý',
  khen: '🌟 Khen ngợi',
  ca_lop: '🏫 Nhận xét cả lớp',
  khac: '📌 Khác'
};

export async function render(ctx) {
  const { el, query } = ctx;
  const students = await getStudents();
  let items = await list('journal');
  let fStudent = query.get('sid') || ''; let fType = ''; let fText = '';
  const draw = () => {
    const t = normalizeVN(fText);
    const shown = items.filter((j) => (!fStudent || j.studentId === fStudent) && (!fType || j.type === fType) && (!t || normalizeVN(j.content).includes(t)))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    setHTML($('#jList', el), shown.length ? html`<div class="list">${shown.map((j) => html`<div class="list-item" style="align-items:flex-start">
      <div class="li-main"><div class="li-title">${fmtDate(j.date)} · ${JOURNAL_TYPES[j.type] || j.type}${j.studentId ? html` · <a href="#/hoc-sinh/${j.studentId}">${studentName(j.studentId)}</a>` : ''}</div>
      ${j.method ? html`<div class="li-sub">Hình thức: ${j.method}</div>` : ''}
      <div style="white-space:pre-wrap;margin-top:4px">${j.content}</div>
      ${j.followUp ? html`<div class="li-sub" style="margin-top:4px">➡️ Hướng xử lý: ${j.followUp}</div>` : ''}</div>
      <div class="row" style="flex-wrap:nowrap"><button class="icon-btn" data-edit="${j.id}" aria-label="Sửa">✏️</button><button class="icon-btn" data-del="${j.id}" aria-label="Xóa">🗑️</button></div></div>`)}</div>`
      : emptyState('📓', 'Chưa có ghi chép nào phù hợp.'));
  };
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>📓 Nhật ký chủ nhiệm</h2><p>🔒 Chỉ cô xem được. Trang này tự ẩn khi bật chế độ trình chiếu.</p></div>
      <button class="btn btn-primary" id="btnAdd">＋ Ghi nhật ký</button></div>
    <div class="row" style="margin-bottom:12px">
      <select id="fStudent" style="max-width:240px"><option value="">Tất cả học sinh</option>${students.map((s) => html`<option value="${s.id}" ${s.id === fStudent ? 'selected' : ''}>${s.name}</option>`)}</select>
      <select id="fType" style="max-width:240px"><option value="">Tất cả loại</option>${Object.entries(JOURNAL_TYPES).map(([k, v]) => html`<option value="${k}">${v}</option>`)}</select>
      <input type="search" id="fText" placeholder="🔎 Tìm nội dung…" style="max-width:240px">
    </div>
    <div id="jList"></div></div>`);
  draw();
  $('#fStudent', el).onchange = (e) => { fStudent = e.target.value; draw(); };
  $('#fType', el).onchange = (e) => { fType = e.target.value; draw(); };
  $('#fText', el).oninput = (e) => { fText = e.target.value; draw(); };
  const form = (j = {}) => formDialog({
    title: j.id ? 'Sửa ghi chép' : 'Ghi nhật ký chủ nhiệm', wide: true,
    fields: [
      { name: 'date', label: 'Ngày', type: 'date', value: j.date || todayKey(), required: true, half: true },
      { name: 'type', label: 'Loại', type: 'select', value: j.type || (fStudent ? 'nhan_xet' : 'ca_lop'), options: Object.entries(JOURNAL_TYPES), half: true },
      { name: 'studentId', label: 'Học sinh', type: 'select', value: j.studentId ?? fStudent, options: [['', '— Cả lớp / không gắn học sinh —'], ...students.map((s) => [s.id, s.name])], half: true },
      { name: 'method', label: 'Hình thức trao đổi', value: j.method, max: 80, placeholder: 'Gặp trực tiếp, điện thoại, Zalo…', half: true },
      { name: 'content', label: 'Nội dung', type: 'textarea', rows: 5, value: j.content, required: true, max: 5000 },
      { name: 'followUp', label: 'Hướng xử lý / kết quả', type: 'textarea', rows: 2, value: j.followUp, max: 1000 }
    ]
  });
  $('#btnAdd', el).onclick = async () => {
    const v = await form(); if (!v) return;
    try {
      const data = { ...v, typeLabel: JOURNAL_TYPES[v.type], createdAt: serverTimestamp() };
      const r = await addDoc(collection(db, 'journal'), data);
      items.push({ id: r.id, ...data }); draw(); toast('Đã ghi nhật ký.');
    } catch (err) { showError(err); }
  };
  on(el, 'click', '[data-edit]', async (e, t) => {
    const j = items.find((x) => x.id === t.dataset.edit);
    const v = await form(j); if (!v) return;
    try { await updateDoc(ref('journal', j.id), { ...v, typeLabel: JOURNAL_TYPES[v.type] }); Object.assign(j, v); draw(); toast('Đã lưu.'); } catch (err) { showError(err); }
  });
  on(el, 'click', '[data-del]', async (e, t) => {
    if (!(await confirmDelete('ghi chép này'))) return;
    try { await deleteDoc(ref('journal', t.dataset.del)); items = items.filter((x) => x.id !== t.dataset.del); draw(); toast('Đã xóa.'); } catch (err) { showError(err); }
  });
  if (query.get('sid')) $('#btnAdd', el).click();
}

// 4.4 Đơn xin phép nghỉ học: phụ huynh gửi, GVCN duyệt → tự ghi "Vắng có phép" vào điểm danh.
import { db, collection, addDoc, deleteDoc, writeBatch, where, serverTimestamp } from '../firebase.js';
import { html, setHTML, $, on, toast, showError, confirmDialog, formDialog, emptyState, fmtDate, todayKey, addDays, parseKey, timeAgo, toDate } from './ui.js';
import { state, list, ref, getStudents, SESSIONS } from './store.js';
import { attId } from './attendance.js';

const SESSION_OPT = { ca_ngay: 'Cả ngày', sang: 'Buổi sáng', chieu: 'Buổi chiều' };
const STATUS = { pending: ['⏳ Chờ cô duyệt', 'chip-orange'], approved: ['✅ Đã duyệt', 'chip-green'], rejected: ['✖ Chưa được duyệt', 'chip-red'] };

const card = (r, admin) => html`<div class="card" style="margin-bottom:10px">
  <div class="row-between"><b>${admin ? r.studentName : `Đơn của ${r.parentName || 'phụ huynh'}`}</b><span class="chip ${STATUS[r.status][1]}">${STATUS[r.status][0]}</span></div>
  <p style="margin:6px 0">📅 ${r.fromDate === r.toDate ? fmtDate(r.fromDate) : `${fmtDate(r.fromDate)} → ${fmtDate(r.toDate)}`} · ${SESSION_OPT[r.session] || ''}</p>
  <p class="pv" style="white-space:pre-wrap">Lý do: ${r.reason}</p>
  <small class="muted">Gửi ${timeAgo(r.createdAt)}${admin && r.parentName ? ' · ' + r.parentName : ''}</small>
  ${r.teacherNote ? html`<p class="note blue" style="margin-top:8px">Cô: ${r.teacherNote}</p>` : ''}
  ${admin && r.status === 'pending' ? html`<div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-danger-ghost" data-no="${r.id}">Không duyệt</button><button class="btn btn-primary" data-ok="${r.id}">✅ Duyệt & ghi điểm danh</button></div>` : ''}
  ${!admin && r.status === 'pending' ? html`<div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sm btn-danger-ghost" data-cancel="${r.id}">Rút đơn</button></div>` : ''}
</div>`;

export async function render(ctx) {
  const { el, user, isAdmin } = ctx;
  let items = isAdmin ? await list('leaveRequests') : await list('leaveRequests', where('studentId', '==', user.studentId));
  const sortItems = () => items.sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
  const draw = () => { sortItems(); setHTML($('#lvList', el), items.length ? items.slice(0, 60).map((r) => card(r, isAdmin)) : emptyState('📝', 'Chưa có đơn xin phép nào.')); };
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>📝 Đơn xin phép nghỉ học</h2><p>${isAdmin ? 'Duyệt đơn sẽ tự ghi “Vắng có phép” vào sổ điểm danh.' : 'Quý phụ huynh gửi đơn để cô biết và ghi nhận vắng có phép cho con.'}</p></div>
      ${isAdmin ? '' : html`<button class="btn btn-primary" id="btnNew">＋ Viết đơn xin phép</button>`}</div>
    <div id="lvList"></div></div>`);
  draw();

  if (!isAdmin) {
    $('#btnNew', el).onclick = async () => {
      const students = await getStudents();
      const child = students.find((s) => s.id === user.studentId);
      const v = await formDialog({
        title: `Đơn xin phép cho ${child?.name || 'con'}`,
        fields: [
          { name: 'fromDate', label: 'Từ ngày', type: 'date', value: todayKey(), required: true, half: true },
          { name: 'toDate', label: 'Đến ngày', type: 'date', value: todayKey(), required: true, half: true },
          { name: 'session', label: 'Buổi', type: 'select', value: 'ca_ngay', options: Object.entries(SESSION_OPT) },
          { name: 'reason', label: 'Lý do', type: 'textarea', rows: 3, required: true, max: 1000, placeholder: 'VD: Cháu bị sốt, gia đình xin cho cháu nghỉ để đi khám.' }
        ],
        validate: (x) => (x.toDate < x.fromDate ? '“Đến ngày” phải sau hoặc bằng “Từ ngày”.' : null)
      });
      if (!v) return;
      try {
        const data = { studentId: user.studentId, studentName: child?.name || '', parentUid: user.uid, parentName: user.displayName, ...v, status: 'pending', createdAt: serverTimestamp() };
        const r = await addDoc(collection(db, 'leaveRequests'), data);
        items.unshift({ id: r.id, ...data, createdAt: new Date() }); draw(); toast('Đã gửi đơn. Cô sẽ phản hồi sớm.');
      } catch (err) { showError(err); }
    };
    on(el, 'click', '[data-cancel]', async (e, t) => {
      if (!(await confirmDialog({ title: 'Rút đơn?', message: 'Đơn xin phép này sẽ bị xóa.', okText: 'Rút đơn', danger: true }))) return;
      try { await deleteDoc(ref('leaveRequests', t.dataset.cancel)); items = items.filter((x) => x.id !== t.dataset.cancel); draw(); } catch (err) { showError(err); }
    });
    return;
  }

  on(el, 'click', '[data-ok]', async (e, t) => {
    const r = items.find((x) => x.id === t.dataset.ok);
    t.disabled = true;
    try {
      const sessions = state.settings.sessions?.length ? state.settings.sessions : ['sang'];
      const use = r.session === 'ca_ngay' ? sessions : sessions.filter((s) => s === r.session);
      const b = writeBatch(db);
      let n = 0;
      for (let d = r.fromDate; d <= r.toDate && n < 60; d = addDays(d, 1)) {
        if (parseKey(d).getDay() === 0) continue; // bỏ Chủ nhật
        for (const s of (use.length ? use : sessions)) {
          b.set(ref('attendance', attId(d, s, r.studentId)), { date: d, session: s, studentId: r.studentId, status: 'P', reason: `Đơn xin phép: ${r.reason}`.slice(0, 200), leaveId: r.id, updatedAt: serverTimestamp() });
          n++;
        }
      }
      b.update(ref('leaveRequests', r.id), { status: 'approved', decidedAt: serverTimestamp() });
      await b.commit();
      r.status = 'approved'; draw();
      toast(`Đã duyệt và ghi ${n} buổi vắng có phép (${use.map((s) => SESSIONS[s]).join(', ')}).`);
      window.dispatchEvent(new CustomEvent('app:badges'));
    } catch (err) { showError(err); t.disabled = false; }
  });
  on(el, 'click', '[data-no]', async (e, t) => {
    const r = items.find((x) => x.id === t.dataset.no);
    const v = await formDialog({ title: 'Không duyệt đơn', fields: [{ name: 'teacherNote', label: 'Lời nhắn cho phụ huynh', type: 'textarea', rows: 3, max: 500, placeholder: 'VD: Cô cần trao đổi thêm, phụ huynh vui lòng gọi cho cô.' }], submitText: 'Xác nhận' });
    if (!v) return;
    try {
      const b = writeBatch(db); b.update(ref('leaveRequests', r.id), { status: 'rejected', teacherNote: v.teacherNote, decidedAt: serverTimestamp() }); await b.commit();
      Object.assign(r, { status: 'rejected', teacherNote: v.teacherNote }); draw();
      window.dispatchEvent(new CustomEvent('app:badges'));
    } catch (err) { showError(err); }
  });
}

// 4.3 Hồ sơ học sinh (GVCN quản lý; học sinh/phụ huynh xem hồ sơ của mình/của con).
import { db, doc, collection, setDoc, deleteDoc, writeBatch, where, serverTimestamp } from '../firebase.js';
import {
  html, setHTML, $, on, modal, toast, showError, confirmDelete, formDialog, emptyState, avatar, fmtDate, fmtDM, todayKey,
  monthOf, monthRange, normalizeVN, sum, fmtPoints, fmtDateTime, addDays
} from './ui.js';
import { state, list, getOne, ref, getStudents, groupName, groupList, ATT, moodOf, currentWeek } from './store.js';
import { SERIES } from './charts.js';

export async function render(ctx) {
  if (ctx.path === '/ho-so') return viewOwn(ctx);
  if (ctx.params[0]) return viewDetail(ctx, ctx.params[0]);
  return viewList(ctx);
}

/** Biểu mẫu hồ sơ dùng chung (thêm / sửa). */
export async function editStudent(s = {}, p = {}) {
  const students = await getStudents();
  const v = await formDialog({
    title: s.id ? `Sửa hồ sơ · ${s.name}` : 'Thêm học sinh', wide: true,
    fields: [
      { name: 'name', label: 'Họ và tên', value: s.name, required: true, max: 100 },
      { name: 'order', label: 'Số thứ tự (STT)', type: 'number', value: s.order ?? students.length + 1, half: true, min: 1, maxv: 99, help: 'Dùng để tạo mã đăng nhập hs01, ph01…' },
      { name: 'gender', label: 'Giới tính', type: 'select', value: s.gender || 'Nữ', options: [['Nữ', 'Nữ'], ['Nam', 'Nam']], half: true },
      { name: 'group', label: 'Tổ', type: 'select', value: s.group || 1, options: groupList().map((g) => [g, groupName(g)]), half: true },
      { name: 'dob', label: 'Ngày sinh', type: 'date', value: p.dob, half: true },
      { name: 'position', label: 'Chức vụ', value: s.position, max: 60, placeholder: 'VD: Lớp phó học tập', half: true },
      { name: 'parentName', label: 'Họ tên phụ huynh', value: p.parentName, max: 100, half: true },
      { name: 'parentPhone', label: 'Số điện thoại phụ huynh', type: 'tel', value: p.parentPhone, max: 20, half: true },
      { name: 'address', label: 'Địa chỉ', value: p.address, max: 200, half: true },
      { name: 'hobbies', label: 'Sở thích', type: 'textarea', rows: 2, value: p.hobbies, max: 300 },
      { name: 'talents', label: 'Năng khiếu', type: 'textarea', rows: 2, value: p.talents, max: 300 }
    ]
  });
  if (!v) return null;
  const id = s.id || doc(collection(db, 'students')).id;
  const pub = { name: v.name, order: Number(v.order) || 0, gender: v.gender, group: Number(v.group) || 1, position: v.position, bday: v.dob ? v.dob.slice(5) : '' };
  const priv = { dob: v.dob, parentName: v.parentName, parentPhone: v.parentPhone, address: v.address, hobbies: v.hobbies, talents: v.talents };
  const b = writeBatch(db);
  b.set(ref('students', id), pub, { merge: true });
  b.set(ref('studentPrivate', id), priv, { merge: true });
  await b.commit();
  await getStudents(true);
  return id;
}

// ---------- Danh sách (GVCN) ----------
async function viewList(ctx) {
  const { el } = ctx;
  let students = await getStudents(true);
  let filter = ''; let grp = '';
  const draw = () => {
    const f = normalizeVN(filter);
    const shown = students.filter((s) => (!f || normalizeVN(s.name).includes(f)) && (!grp || String(s.group) === grp));
    const boys = students.filter((s) => s.gender === 'Nam').length; const girls = students.filter((s) => s.gender === 'Nữ').length;
    const noSex = students.length - boys - girls; const noGroup = students.filter((s) => !Number(s.group)).length;
    setHTML($('#stList', el), shown.length ? html`<div class="list">${shown.map((s) => html`
      <a class="list-item clickable" href="#/hoc-sinh/${s.id}">${avatar(s.name)}
        <div class="li-main"><div class="li-title">${s.order ? `${s.order}. ` : ''}${s.name}</div>
        <div class="li-sub">${groupName(s.group)}${s.position ? ' · ' + s.position : ''}${s.bday ? ' · 🎂 ' + s.bday.split('-').reverse().join('/') : ''}</div></div>
        <span class="chip">${s.gender || ''}</span></a>`)}</div>` : emptyState('🔎', students.length ? 'Không tìm thấy học sinh phù hợp.' : 'Chưa có học sinh nào.', students.length ? '' : 'Bấm “Thêm học sinh”, nhập CSV ở trang Dữ liệu, hoặc tạo dữ liệu mẫu.'));
    $('#stCount', el).textContent = `${students.length} học sinh · ${boys} nam, ${girls} nữ${noSex ? `, ${noSex} em chưa ghi giới tính` : ''}${noGroup ? ` · ${noGroup} em chưa chia tổ` : ''}`;
  };
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>🧑‍🎓 Hồ sơ học sinh</h2><p id="stCount"></p></div>
      <div class="row"><button class="btn" id="btnGroups">👥 Chia tổ</button><a class="btn" href="#/du-lieu">📥 Nhập/xuất CSV</a><button class="btn btn-primary" id="btnAdd">＋ Thêm học sinh</button></div></div>
    <div class="row" style="margin-bottom:12px">
      <input type="search" id="stSearch" placeholder="🔎 Tìm theo tên…" style="max-width:320px">
      <select id="stGroup" aria-label="Lọc theo tổ" style="max-width:160px"><option value="">Tất cả các tổ</option>${groupList().map((g) => html`<option value="${g}">${groupName(g)}</option>`)}</select>
    </div>
    <div id="stList"></div></div>`);
  draw();
  $('#stSearch', el).addEventListener('input', (e) => { filter = e.target.value; draw(); });
  $('#stGroup', el).addEventListener('change', (e) => { grp = e.target.value; draw(); });
  $('#btnGroups', el).onclick = () => (students.length ? groupDialog(students, () => { students = state.students; draw(); }) : toast('Chưa có học sinh nào.', 'err'));
  $('#btnAdd', el).onclick = async () => {
    try { const id = await editStudent(); if (id) { toast('Đã thêm học sinh.'); students = state.students; draw(); } } catch (err) { showError(err); }
  };
}

/** Chia tổ cho cả lớp trên một bảng: bấm số tổ cạnh tên từng em rồi lưu một lần. */
function groupDialog(students, onSaved) {
  const pick = new Map(students.map((s) => [s.id, Number(s.group) || 0]));
  const m = modal({
    title: '👥 Chia tổ', wide: true,
    body: html`<p class="muted small" id="gdCount" role="status" style="position:sticky;top:-8px;z-index:1;background:var(--surface);padding:8px 0;margin:0"></p>
      <div class="list">${students.map((s) => html`<div class="list-item group-row"><div class="li-main"><div class="li-title">${s.order ? `${s.order}. ` : ''}${s.name}</div></div>
        <div class="group-pick" role="radiogroup" aria-label="Tổ của ${s.name}">${groupList().map((g) => html`<label class="choice" title="${groupName(g)}"><input type="radio" name="gd-${s.id}" value="${g}" ${pick.get(s.id) === g ? 'checked' : ''}><span>${g}</span></label>`)}</div></div>`)}</div>`,
    actions: html`<button class="btn" data-close>Hủy</button><button class="btn btn-primary" id="gdSave">Lưu</button>`
  });
  const count = () => {
    const none = [...pick.values()].filter((g) => !g).length;
    $('#gdCount', m.el).textContent = groupList().map((g) => `${groupName(g)}: ${[...pick.values()].filter((x) => x === g).length} em`).join(' · ') + (none ? ` · chưa chia: ${none} em` : '');
  };
  count();
  on(m.el, 'change', 'input[type=radio]', (e, t) => { pick.set(t.name.slice(3), Number(t.value)); count(); });
  $('#gdSave', m.el).onclick = async (e) => {
    const changed = students.filter((s) => (Number(s.group) || 0) !== pick.get(s.id));
    e.target.disabled = true;
    try {
      const b = writeBatch(db); changed.forEach((s) => b.update(ref('students', s.id), { group: pick.get(s.id) }));
      if (changed.length) await b.commit();
      await getStudents(true); m.close(); toast(changed.length ? `Đã xếp tổ cho ${changed.length} em.` : 'Không có thay đổi.'); onSaved();
    } catch (err) { showError(err); e.target.disabled = false; }
  };
}

// ---------- Hồ sơ chi tiết (GVCN) ----------
async function viewDetail(ctx, id) {
  const { el } = ctx;
  await getStudents();
  const [s, p, note, att, scores, journal, moods, career] = await Promise.all([
    getOne('students', id), getOne('studentPrivate', id), getOne('adminNotes', id),
    list('attendance', where('studentId', '==', id)), list('scores', where('studentId', '==', id)),
    list('journal', where('studentId', '==', id)), list('moods', where('studentId', '==', id)), getOne('career', id)
  ]);
  if (!s) { setHTML(el, html`<div class="page">${emptyState('🔎', 'Không tìm thấy học sinh này.')}<div class="center"><a class="btn" href="#/hoc-sinh">← Danh sách</a></div></div>`); return; }
  const pv = p || {};
  const mk = monthOf(todayKey());
  const [m0, m1] = monthRange(mk);
  const attMonth = att.filter((a) => a.date >= m0 && a.date <= m1);
  const approved = scores.filter((x) => x.status === 'approved');
  const recentMoods = moods.filter((m) => m.date >= addDays(todayKey(), -13)).sort((a, b) => a.date.localeCompare(b.date));
  journal.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  setHTML(el, html`<div class="page">
    <div class="page-head"><div class="row">${avatar(s.name, 'lg')}<div><h2>${s.name}</h2>
      <p>${s.order ? `STT ${s.order} · ` : ''}${groupName(s.group)}${s.position ? ' · ' + s.position : ''} · ${s.gender || ''}</p></div></div>
      <div class="row"><a class="btn" href="#/hoc-sinh">← Danh sách</a><button class="btn btn-primary" id="btnEdit">✏️ Sửa hồ sơ</button><button class="btn btn-danger-ghost" id="btnDel">🗑️ Xóa</button></div></div>
    <div class="grid">
      <div class="card"><div class="card-head"><h3>📇 Thông tin</h3></div>
        <div class="list">
          <div class="list-item"><div class="li-main"><div class="li-sub">Ngày sinh</div><div class="li-title pv">${pv.dob ? fmtDate(pv.dob) : '—'}</div></div></div>
          <div class="list-item"><div class="li-main"><div class="li-sub">Phụ huynh</div><div class="li-title pv">${pv.parentName || '—'}${pv.parentPhone ? html` · <a href="tel:${pv.parentPhone}">${pv.parentPhone}</a>` : ''}</div></div></div>
          <div class="list-item"><div class="li-main"><div class="li-sub">Địa chỉ</div><div class="li-title pv">${pv.address || '—'}</div></div></div>
          <div class="list-item"><div class="li-main"><div class="li-sub">Sở thích</div><div class="li-title">${pv.hobbies || '—'}</div></div></div>
          <div class="list-item"><div class="li-main"><div class="li-sub">Năng khiếu</div><div class="li-title">${pv.talents || '—'}</div></div></div>
        </div></div>
      <div class="card warm pv"><div class="card-head"><h3>🔒 Ghi chú riêng của cô</h3></div>
        <p class="muted small">Chỉ GVCN xem được. Ẩn khi trình chiếu.</p>
        <textarea id="adminNote" rows="6" maxlength="5000" placeholder="Hoàn cảnh gia đình, điểm mạnh, điều cần lưu ý…">${note?.note || ''}</textarea>
        <div class="row" style="margin-top:8px;justify-content:flex-end"><small class="muted">${note?.updatedAt ? 'Cập nhật ' + fmtDateTime(note.updatedAt) : ''}</small><button class="btn btn-primary btn-sm" id="saveNote">Lưu ghi chú</button></div></div>
      <div class="card"><div class="card-head"><h3>📅 Chuyên cần</h3></div>
        <div class="stats">
          <div class="stat"><div class="stat-label">Vắng có phép (tháng)</div><div class="stat-value">${attMonth.filter((a) => a.status === 'P').length}</div></div>
          <div class="stat"><div class="stat-label">Vắng không phép (tháng)</div><div class="stat-value">${attMonth.filter((a) => a.status === 'K').length}</div></div>
          <div class="stat"><div class="stat-label">Đi trễ (tháng)</div><div class="stat-value">${attMonth.filter((a) => a.status === 'T').length}</div></div>
          <div class="stat"><div class="stat-label">Cả năm (vắng)</div><div class="stat-value">${att.filter((a) => a.status !== 'T').length}</div></div>
        </div>
        <div class="list pv" style="margin-top:10px">${att.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map((a) => html`<div class="list-item"><div class="li-main"><div class="li-title">${ATT[a.status]?.emoji} ${ATT[a.status]?.label} · ${fmtDate(a.date)}</div><div class="li-sub">${a.reason || ''}</div></div></div>`)}</div></div>
      <div class="card"><div class="card-head"><h3>🏆 Thi đua</h3><a class="card-link" href="#/thi-dua?tab=cham">Chấm điểm →</a></div>
        <div class="stats">
          <div class="stat"><div class="stat-label">Tuần này</div><div class="stat-value">${fmtPoints(sum(approved.filter((x) => x.week === currentWeek()), (x) => x.points))}</div></div>
          <div class="stat"><div class="stat-label">Tháng này</div><div class="stat-value">${fmtPoints(sum(approved.filter((x) => monthOf(x.week) === mk), (x) => x.points))}</div></div>
          <div class="stat"><div class="stat-label">Cả năm</div><div class="stat-value">${fmtPoints(sum(approved, (x) => x.points))}</div></div>
        </div></div>
      <div class="card pv"><div class="card-head"><h3>🌈 Cảm xúc 14 ngày</h3><a class="card-link" href="#/tam-li">Chi tiết →</a></div>
        ${recentMoods.length ? html`<div class="row">${recentMoods.map((m) => html`<span class="chip" title="${m.note || ''}">${fmtDM(m.date)} ${moodOf(m.mood).emoji}</span>`)}</div>` : html`<p class="muted">Em chưa check-in cảm xúc gần đây.</p>`}</div>
      <div class="card"><div class="card-head"><h3>🧭 Hướng nghiệp</h3></div>
        ${career?.riasecTop ? html`<p>Nhóm nổi bật (Holland): <b>${career.riasecTop}</b></p>` : html`<p class="muted">Chưa làm trắc nghiệm.</p>`}
        ${career?.dreamJob ? html`<p>Ước mơ: <b>${career.dreamJob}</b></p>` : ''}
        ${career?.dreamSchool ? html`<p>Trường mơ ước: ${career.dreamSchool}${career.targetScore ? ` · mục tiêu ${career.targetScore} điểm` : ''}</p>` : ''}</div>
      <div class="card span-2 pv"><div class="card-head"><h3>📓 Nhật ký chủ nhiệm</h3><a class="card-link" href="#/nhat-ky?sid=${id}">＋ Ghi thêm</a></div>
        ${journal.length ? html`<div class="list">${journal.slice(0, 8).map((j) => html`<div class="list-item"><div class="li-main"><div class="li-title">${fmtDate(j.date)} · ${j.typeLabel || ''}</div><div class="li-sub" style="white-space:pre-wrap">${j.content}</div></div></div>`)}</div>` : html`<p class="muted">Chưa có ghi chép.</p>`}</div>
    </div></div>`);
  $('#btnEdit', el).onclick = async () => { try { if (await editStudent(s, pv)) { toast('Đã lưu hồ sơ.'); ctx.rerender(); } } catch (err) { showError(err); } };
  $('#saveNote', el).onclick = async () => {
    try { await setDoc(ref('adminNotes', id), { note: $('#adminNote', el).value.slice(0, 5000), updatedAt: serverTimestamp() }); toast('Đã lưu ghi chú riêng.'); } catch (err) { showError(err); }
  };
  $('#btnDel', el).onclick = async () => {
    if (!(await confirmDelete(`hồ sơ của ${s.name} (điểm thi đua và điểm danh đã ghi vẫn được giữ lại)`))) return;
    try {
      const b = writeBatch(db);
      ['students', 'studentPrivate', 'adminNotes'].forEach((c) => b.delete(ref(c, id)));
      await b.commit(); await getStudents(true);
      toast('Đã xóa hồ sơ. Nhớ khóa tài khoản của em ở trang Tài khoản.'); ctx.go('#/hoc-sinh');
    } catch (err) { showError(err); }
  };
}

// ---------- Hồ sơ của em / Tình hình của con ----------
async function viewOwn(ctx) {
  const { el, user } = ctx;
  const id = user.studentId;
  const isParent = user.role === 'parent';
  const [s, p, att, scores, career] = await Promise.all([
    getOne('students', id), getOne('studentPrivate', id), list('attendance', where('studentId', '==', id)),
    list('scores', where('studentId', '==', id)), getOne('career', id)
  ]);
  if (!s) { setHTML(el, html`<div class="page">${emptyState('🔎', 'Chưa tìm thấy hồ sơ. Hãy báo cô chủ nhiệm.')}</div>`); return; }
  const pv = p || {};
  const wk = currentWeek();
  const weekAtt = att.filter((a) => a.date >= wk && a.date <= addDays(wk, 6));
  const approved = scores.filter((x) => x.status === 'approved');
  const weekScores = approved.filter((x) => x.week === wk);
  setHTML(el, html`<div class="page">
    <div class="hero"><div class="row">${avatar(s.name, 'lg')}<div><h2>${isParent ? `Tình hình của ${s.name}` : s.name}</h2>
      <p>Lớp ${state.settings.className} · ${groupName(s.group)}${s.position ? ' · ' + s.position : ''}</p></div></div></div>
    <div class="grid" style="margin-top:14px">
      <div class="card"><div class="card-head"><h3>📅 Chuyên cần tuần này</h3><a class="card-link" href="#/chuyen-can">Xem tất cả →</a></div>
        ${weekAtt.length ? html`<div class="list">${weekAtt.map((a) => html`<div class="list-item"><div class="li-main"><div class="li-title">${ATT[a.status]?.emoji} ${ATT[a.status]?.label}</div><div class="li-sub">${fmtDate(a.date)}${a.reason ? ' · ' + a.reason : ''}</div></div></div>`)}</div>`
          : html`<p>✅ ${isParent ? 'Con' : 'Em'} đi học đầy đủ, đúng giờ trong tuần này.</p>`}</div>
      <div class="card"><div class="card-head"><h3>🏆 Thi đua tuần này</h3><a class="card-link" href="#/thi-dua?tab=cua-em">Chi tiết →</a></div>
        <div class="stats">
          <div class="stat"><div class="stat-label">Điểm cộng</div><div class="stat-value pts-plus">${fmtPoints(sum(weekScores.filter((x) => x.points > 0), (x) => x.points))}</div></div>
          <div class="stat"><div class="stat-label">Điểm trừ</div><div class="stat-value pts-minus">${fmtPoints(sum(weekScores.filter((x) => x.points < 0), (x) => x.points))}</div></div>
        </div></div>
      <div class="card"><div class="card-head"><h3>📇 Thông tin</h3></div>
        <div class="list">
          <div class="list-item"><div class="li-main"><div class="li-sub">Ngày sinh</div><div class="li-title pv">${pv.dob ? fmtDate(pv.dob) : '—'}</div></div></div>
          <div class="list-item"><div class="li-main"><div class="li-sub">Phụ huynh</div><div class="li-title pv">${pv.parentName || '—'} ${pv.parentPhone ? '· ' + pv.parentPhone : ''}</div></div></div>
          <div class="list-item"><div class="li-main"><div class="li-sub">Sở thích</div><div class="li-title">${pv.hobbies || '—'}</div></div></div>
          <div class="list-item"><div class="li-main"><div class="li-sub">Năng khiếu</div><div class="li-title">${pv.talents || '—'}</div></div></div>
        </div><p class="muted small" style="margin-top:8px">Thông tin chưa đúng? Hãy báo cô chủ nhiệm để cập nhật.</p></div>
      <div class="card"><div class="card-head"><h3>🧭 Hướng nghiệp</h3><a class="card-link" href="#/huong-nghiep">Mở →</a></div>
        ${career?.riasecTop ? html`<p>Nhóm sở thích nghề nghiệp nổi bật: <b>${career.riasecTop}</b></p>` : html`<p class="muted">${isParent ? 'Con' : 'Em'} chưa làm trắc nghiệm sở thích nghề nghiệp.</p>`}
        ${career?.dreamJob ? html`<p>Ước mơ: <b>${career.dreamJob}</b></p>` : ''}</div>
    </div></div>`);
}
export { SERIES };

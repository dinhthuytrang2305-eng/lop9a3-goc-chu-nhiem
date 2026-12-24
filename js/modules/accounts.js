// Quản lý tài khoản học sinh/phụ huynh (chỉ GVCN).
// – Mã đăng nhập (hs01, ph01) được đổi thành email ảo <mã>@<ACCOUNT_DOMAIN> để dùng Email/Password của Firebase.
// – Tạo tài khoản bằng "app Firebase phụ" nên GVCN không bị đăng xuất.
// – Khóa = cờ status trong Firestore. Đặt lại mật khẩu = tạo tài khoản thay thế và vô hiệu tài khoản cũ.
import {
  db, secondaryAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, deleteUser,
  doc, setDoc, updateDoc, writeBatch, where, serverTimestamp
} from '../firebase.js';
import { ACCOUNT_DOMAIN, STUDENT_CODE_PREFIX, PARENT_CODE_PREFIX } from '../config.js';
import { html, setHTML, $, $$, on, toast, showError, confirmDialog, emptyState, modal, pad, randomCode, sleep, esc, raw } from './ui.js';
import { state, list, ref, getStudents, groupName, groupList, OFFICERS, OFFICER_LABEL, ROLE_LABEL } from './store.js';

const PW_ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newPassword = () => randomCode(8, PW_ALPHA);
const emailOf = (code, suffix = '') => `${code}${suffix}@${ACCOUNT_DOMAIN}`;

/** Tạo một tài khoản Auth trên app phụ, trả về uid. Thử dùng lại nếu email đã tồn tại. */
export async function createAuthAccount(code, password, knownPassword = null) {
  const a2 = secondaryAuth();
  let email = emailOf(code);
  try {
    const cred = await createUserWithEmailAndPassword(a2, email, password);
    return { uid: cred.user.uid, email, password };
  } catch (err) {
    if (err.code !== 'auth/email-already-in-use') throw err;
    // Tài khoản đã có từ lần tạo trước (bị gián đoạn): đăng nhập lại bằng mật khẩu cũ nếu còn lưu.
    if (knownPassword) {
      try { const c = await signInWithEmailAndPassword(a2, email, knownPassword); return { uid: c.user.uid, email, password: knownPassword }; } catch { /* tạo email thay thế */ }
    }
    email = emailOf(code, `.r${randomCode(4, PW_ALPHA)}`);
    const cred = await createUserWithEmailAndPassword(a2, email, password);
    return { uid: cred.user.uid, email, password };
  } finally { await signOut(a2).catch(() => {}); }
}
/** Xóa hẳn tài khoản Auth (cần mật khẩu hiện tại – dùng cho tài khoản mẫu / tài khoản cũ đã thay thế). */
export async function deleteAuthAccount(email, password) {
  const a2 = secondaryAuth();
  try { const c = await signInWithEmailAndPassword(a2, email, password); await deleteUser(c.user); return true; } catch { return false; } finally { await signOut(a2).catch(() => {}); }
}

/** Ghi hồ sơ tài khoản vào Firestore (users, loginCodes, accountSlips). */
async function writeAccount({ uid, email, password }, { code, role, student, isSample = false }) {
  const b = writeBatch(db);
  const displayName = role === 'student' ? student.name : `PH em ${student.name}`;
  b.set(ref('users', uid), { role, studentId: student.id, displayName, status: 'active', loginCode: code, email, officer: '', createdAt: serverTimestamp(), ...(isSample ? { isSample: true } : {}) });
  b.set(ref('loginCodes', code), { email });
  b.set(ref('accountSlips', code), { code, password, role, studentId: student.id, name: student.name, email, uid, createdAt: serverTimestamp(), ...(isSample ? { isSample: true } : {}) });
  await b.commit();
}

/** Chọn mã đăng nhập chưa dùng: hs + số thứ tự (2 chữ số). */
function pickCode(prefix, student, used) {
  let n = Number(student.order) || 1;
  let code = `${prefix}${pad(n)}`;
  while (used.has(code)) { n++; code = `${prefix}${pad(n)}`; }
  used.add(code);
  return code;
}

/** Cấp tài khoản cho danh sách học sinh. onProgress(i, total, text). */
export async function provision(students, { roles = ['student', 'parent'], onProgress = () => {}, isSample = false, existing = null } = {}) {
  const [users, codes] = existing || await Promise.all([list('users'), list('loginCodes')]);
  const used = new Set(codes.map((c) => c.id));
  const has = (sid, role) => users.some((u) => u.studentId === sid && u.role === role && u.status !== 'disabled');
  const jobs = [];
  for (const st of students) for (const role of roles) if (!has(st.id, role)) jobs.push({ st, role });
  let done = 0; const created = [];
  for (const { st, role } of jobs) {
    const code = pickCode(role === 'student' ? STUDENT_CODE_PREFIX : PARENT_CODE_PREFIX, st, used);
    onProgress(done, jobs.length, `${ROLE_LABEL[role]} – ${st.name} (${code})`);
    const pw = newPassword();
    const acc = await createAuthAccount(code, pw);
    await writeAccount(acc, { code, role, student: st, isSample });
    created.push({ code, role, student: st, password: acc.password });
    done++;
    await sleep(120);
  }
  onProgress(done, jobs.length, 'Xong');
  return created;
}

// ---------- Phiếu đăng nhập ----------
function appUrl() {
  const s = state.settings;
  return s.webUrl || `${location.origin}${location.pathname}`.replace(/index\.html$/, '');
}
export function printSlips(slips) {
  const s = state.settings;
  const url = appUrl();
  const sheet = document.createElement('div');
  sheet.className = 'print-sheet';
  setHTML(sheet, html`<div class="print-toolbar no-print"><b>🖨️ ${slips.length} phiếu đăng nhập</b><div class="row"><button class="btn btn-primary" data-ps="print">In phiếu</button><button class="btn" data-ps="close">Đóng</button></div></div>
    <p class="note no-print" style="margin:0 0 10px">Cắt theo đường nét đứt và phát riêng cho từng em/từng gia đình. Nhắc các em không đưa mật khẩu cho người khác.</p>
    <div class="slips">${slips.map((x) => html`<div class="slip"><h4>${x.role === 'student' ? '👧 Phiếu đăng nhập HỌC SINH' : '👪 Phiếu đăng nhập PHỤ HUYNH'}</h4>
      <p><b>${x.role === 'student' ? x.name : `Phụ huynh em ${x.name}`}</b> · Lớp ${s.className}</p>
      <p>Trang web: <b>${url}</b></p>
      <p>Mã đăng nhập: <span class="slip-code">${x.code}</span></p>
      <p>Mật khẩu: <span class="slip-code">${x.password}</span></p>
      <small>Mở trang web → chọn “${x.role === 'student' ? 'Học sinh' : 'Phụ huynh'}” → nhập mã và mật khẩu. Quên mật khẩu? Báo cô chủ nhiệm cấp lại.${s.teacherName ? ` GVCN: ${s.teacherName}.` : ''}</small></div>`)}</div>`);
  document.body.append(sheet); document.body.classList.add('printing-sheet');
  const close = () => { sheet.remove(); document.body.classList.remove('printing-sheet'); window.removeEventListener('hashchange', close); };
  window.addEventListener('hashchange', close);
  sheet.addEventListener('click', (e) => { const a = e.target.closest('[data-ps]')?.dataset.ps; if (a === 'print') window.print(); if (a === 'close') close(); });
}

// ---------- Trang ----------
export async function render(ctx) {
  const { el } = ctx;
  const [students, users, slips] = await Promise.all([getStudents(true), list('users'), list('accountSlips')]);
  const live = users.filter((u) => u.status !== 'disabled');
  const acc = (sid, role) => live.find((u) => u.studentId === sid && u.role === role);
  const slipOf = (code) => slips.find((x) => x.id === code);
  const missing = students.reduce((n, st) => n + (acc(st.id, 'student') ? 0 : 1) + (acc(st.id, 'parent') ? 0 : 1), 0);
  const cell = (u) => (u ? html`<div class="acc-cell"><span class="slip-code">${u.loginCode}</span>
      <span class="chip ${u.status === 'active' ? 'chip-green' : 'chip-red'}">${u.status === 'active' ? 'Hoạt động' : '🔒 Đã khóa'}</span>
      <span class="row" style="gap:2px"><button class="icon-btn" data-lock="${u.id}" aria-label="${u.status === 'active' ? 'Khóa' : 'Mở khóa'} ${u.loginCode}" title="${u.status === 'active' ? 'Khóa' : 'Mở khóa'}">${u.status === 'active' ? '🔒' : '🔓'}</button>
      <button class="icon-btn" data-reset="${u.id}" aria-label="Cấp lại mật khẩu ${u.loginCode}" title="Cấp lại mật khẩu">🔑</button></span></div>`
    : html`<span class="muted small">Chưa có</span>`);
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>🔑 Tài khoản học sinh & phụ huynh</h2><p>Mỗi học sinh có 1 tài khoản học sinh và 1 tài khoản phụ huynh. Mật khẩu chỉ cô xem được.</p></div>
      <div class="row" style="flex-wrap:wrap"><button class="btn btn-primary" data-act="provision" ${students.length ? '' : 'disabled'}>✨ Cấp tài khoản${missing ? ` (${missing} còn thiếu)` : ''}</button>
        <button class="btn" data-act="print-all" ${slips.length ? '' : 'disabled'}>🖨️ In tất cả phiếu</button></div></div>
    <div class="note blue" style="margin-bottom:12px">ℹ️ <b>Khóa</b>: tài khoản không đọc/ghi được gì nữa (mở lại bất cứ lúc nào). <b>Cấp lại mật khẩu</b>: tạo tài khoản mới cùng mã đăng nhập, tài khoản cũ bị vô hiệu. <b>Cán sự</b> (lớp trưởng, tổ trưởng) được nhập điểm thi đua ở trạng thái chờ duyệt.</div>
    <div id="leaderBox"></div>
    ${students.length ? html`<div class="card"><div class="table-wrap"><table class="table acc-table"><thead><tr><th>Học sinh</th><th>Tài khoản học sinh</th><th>Tài khoản phụ huynh</th><th>Cán sự</th><th class="no-print">Phiếu</th></tr></thead><tbody>
      ${students.map((st) => { const su = acc(st.id, 'student'); const pu = acc(st.id, 'parent'); return html`<tr>
        <td><b>${st.name}</b><div class="small muted">${groupName(st.group)}</div></td><td>${cell(su)}</td><td>${cell(pu)}</td>
        <td><select data-officer="${su?.id || ''}" ${su ? '' : 'disabled'} aria-label="Cán sự – ${st.name}">${OFFICERS.map(([v, l]) => html`<option value="${v}" ${(su?.officer || '') === v ? 'selected' : ''}>${l}</option>`)}</select></td>
        <td class="no-print">${su || pu ? html`<button class="btn btn-sm" data-slip="${st.id}">🖨️</button>` : ''}</td></tr>`; })}
    </tbody></table></div></div>` : html`<div class="card">${emptyState('🧑‍🎓', 'Chưa có học sinh nào.', 'Hãy thêm danh sách học sinh (trang Học sinh hoặc Dữ liệu → nhập CSV) trước khi cấp tài khoản.')}</div>`}
    <p class="small muted" style="margin-top:10px">Lưu ý: Firebase giới hạn khoảng 100 tài khoản mới mỗi giờ từ một địa chỉ mạng. Lớp 40 em (80 tài khoản) tạo được trong một lần; nếu bị gián đoạn, bấm “Cấp tài khoản” lại sau – web chỉ tạo phần còn thiếu.</p>
  </div>`);

  const slipFor = (u) => { const sl = slipOf(u.loginCode); return sl ? { role: u.role, name: students.find((s) => s.id === u.studentId)?.name || sl.name, code: u.loginCode, password: sl.password } : null; };
  on(el, 'click', '[data-act="print-all"]', () => {
    const arr = [];
    students.forEach((st) => ['student', 'parent'].forEach((r) => { const u = acc(st.id, r); const s = u && slipFor(u); if (s) arr.push(s); }));
    if (!arr.length) return toast('Chưa có phiếu nào để in.', 'err');
    printSlips(arr);
  });
  on(el, 'click', '[data-slip]', (e, t) => {
    const arr = ['student', 'parent'].map((r) => acc(t.dataset.slip, r)).filter(Boolean).map(slipFor).filter(Boolean);
    if (arr.length) printSlips(arr); else toast('Không tìm thấy mật khẩu đã lưu – hãy cấp lại mật khẩu.', 'err');
  });
  // Giao tổ trưởng theo từng tổ: chọn em mới thì em cũ tự thôi quyền nhập điểm.
  const inGroup = (g) => students.filter((st) => Number(st.group) === g);
  const leadersOf = (g) => inGroup(g).filter((st) => acc(st.id, 'student')?.officer === 'to_truong');
  const drawLeaders = () => {
    if (!students.length) return;
    const lack = groupList().filter((g) => !leadersOf(g).length).length;
    setHTML($('#leaderBox', el), html`<div class="card" style="margin-bottom:14px"><div class="card-head"><h3>🎖️ Tổ trưởng nhập điểm</h3><span class="chip ${lack ? 'chip-orange' : 'chip-green'}">${lack ? `Còn ${lack} tổ chưa giao` : 'Đã giao đủ'}</span></div>
      ${students.some((st) => !Number(st.group)) ? html`<p class="note">Còn ${students.filter((st) => !Number(st.group)).length} em chưa chia tổ. Cô vào <a href="#/hoc-sinh">Hồ sơ học sinh → 👥 Chia tổ</a> trước nhé.</p>` : ''}
      <p class="small muted">Mỗi tổ trưởng chỉ nhập được điểm cho các bạn trong tổ mình. Điểm chờ cô duyệt ở <a href="#/thi-dua?tab=duyet">Thi đua → Duyệt điểm</a> rồi mới được tính.</p>
      <div class="grid-sm" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr))">${groupList().map((g) => { const cur = leadersOf(g); return html`<div class="field" style="margin:0"><label for="ld${g}">${groupName(g)}</label>
        <select id="ld${g}" data-leader="${g}"><option value="">— Chưa giao —</option>${inGroup(g).map((st) => { const u = acc(st.id, 'student'); const off = !u ? ' (chưa có tài khoản)' : u.officer === 'lop_truong' ? ' (lớp trưởng)' : ''; return html`<option value="${st.id}" ${off ? 'disabled' : ''} ${cur[0]?.id === st.id ? 'selected' : ''}>${st.name}${off}</option>`; })}</select>
        ${cur.length > 1 ? html`<span class="help">Đang có ${cur.length} tổ trưởng: ${cur.map((x) => x.name).join(', ')}</span>` : ''}</div>`; })}</div></div>`);
  };
  drawLeaders();
  on(el, 'change', '[data-leader]', async (e, t) => {
    const g = Number(t.dataset.leader); const next = students.find((st) => st.id === t.value); const prev = leadersOf(g).filter((st) => st !== next);
    t.disabled = true;
    try {
      const b = writeBatch(db); const title = `Tổ trưởng ${groupName(g).toLowerCase()}`; const local = [];
      const change = (st, officer) => {
        const u = acc(st.id, 'student'); b.update(ref('users', u.id), { officer }); local.push(() => { u.officer = officer; });
        // Cập nhật luôn chức vụ ở mục Ban cán sự, nhưng không đụng tới chức vụ khác cô đã ghi.
        const isLead = /^tổ trưởng/i.test(st.position || '');
        const position = officer ? (st.position && !isLead ? st.position : title) : (isLead ? '' : st.position || '');
        if (position !== (st.position || '')) { b.update(ref('students', st.id), { position }); local.push(() => { st.position = position; }); }
      };
      prev.forEach((st) => change(st, '')); if (next) change(next, 'to_truong');
      await b.commit(); local.forEach((f) => f());
      [...prev, next].filter(Boolean).forEach((st) => { const s = $(`[data-officer="${acc(st.id, 'student').id}"]`, el); if (s) s.value = acc(st.id, 'student').officer; });
      toast(next ? `Đã giao ${next.name} làm tổ trưởng ${groupName(g)}. Em ấy tải lại trang là nhập điểm được.` : `${groupName(g)} chưa có tổ trưởng nhập điểm.`);
    } catch (err) { showError(err); }
    drawLeaders();
  });
  on(el, 'change', '[data-officer]', async (e, t) => {
    const u = users.find((x) => x.id === t.dataset.officer);
    try { await updateDoc(ref('users', u.id), { officer: t.value }); u.officer = t.value; toast(t.value ? `Đã giao: ${OFFICER_LABEL[t.value]}` : 'Đã bỏ chức vụ cán sự'); } catch (err) { showError(err); t.value = u.officer || ''; }
    drawLeaders();
  });
  on(el, 'click', '[data-lock]', async (e, t) => {
    const u = users.find((x) => x.id === t.dataset.lock);
    const locking = u.status === 'active';
    if (locking && !(await confirmDialog({ title: 'Khóa tài khoản?', message: `Tài khoản ${u.loginCode} (${u.displayName}) sẽ không đăng nhập/xem được gì cho đến khi cô mở khóa.`, okText: 'Khóa', danger: true }))) return;
    try { await updateDoc(ref('users', u.id), { status: locking ? 'locked' : 'active' }); toast(locking ? 'Đã khóa.' : 'Đã mở khóa.'); ctx.rerender(); } catch (err) { showError(err); }
  });
  on(el, 'click', '[data-reset]', async (e, t) => {
    const u = users.find((x) => x.id === t.dataset.reset);
    if (!(await confirmDialog({ title: 'Cấp lại mật khẩu?', message: `Web sẽ tạo tài khoản mới cho mã ${u.loginCode} với mật khẩu mới. Mật khẩu cũ không dùng được nữa.`, okText: 'Cấp lại' }))) return;
    t.disabled = true;
    try {
      const s = await resetAccount(u, slipOf(u.loginCode));
      toast('Đã cấp mật khẩu mới.');
      printSlips([{ role: u.role, name: students.find((x) => x.id === u.studentId)?.name || u.displayName, code: u.loginCode, password: s.password }]);
      ctx.rerender();
    } catch (err) { showError(err); t.disabled = false; }
  });
  on(el, 'click', '[data-act="provision"]', () => provisionDialog(ctx, students));
}

/** Cấp lại mật khẩu: tạo tài khoản thay thế, chuyển dữ liệu gắn với uid cũ, vô hiệu tài khoản cũ. */
export async function resetAccount(u, slip) {
  const password = newPassword();
  const a2 = secondaryAuth();
  const email = emailOf(u.loginCode, `.r${randomCode(4, PW_ALPHA)}`);
  const cred = await createUserWithEmailAndPassword(a2, email, password);
  await signOut(a2).catch(() => {});
  const nu = cred.user.uid;
  const { id, createdAt, ...rest } = u;
  const b = writeBatch(db);
  b.set(ref('users', nu), { ...rest, email, status: u.status === 'locked' ? 'locked' : 'active', createdAt: serverTimestamp(), replaces: u.id });
  b.update(ref('users', u.id), { status: 'disabled', replacedBy: nu });
  b.set(ref('loginCodes', u.loginCode), { email });
  b.set(ref('accountSlips', u.loginCode), { code: u.loginCode, password, role: u.role, studentId: u.studentId, name: slip?.name || u.displayName, email, uid: nu, createdAt: serverTimestamp() });
  await b.commit();
  // Chuyển thư "Khi em cần" có tên, lịch hẹn, ảnh đã gửi sang tài khoản mới để em vẫn xem được.
  if (u.role === 'student') {
    const moves = [['letters', 'uid'], ['bookings', 'uid'], ['photos', 'uploadedBy']];
    for (const [c, f] of moves) {
      const docs = await list(c, where(f, '==', u.id)).catch(() => []);
      for (const d of docs) await updateDoc(ref(c, d.id), { [f]: nu }).catch(() => {});
    }
  }
  // Xóa hẳn tài khoản Auth cũ nếu còn biết mật khẩu (không bắt buộc – tài khoản cũ đã bị vô hiệu).
  if (slip?.password && u.email) await deleteAuthAccount(u.email, slip.password);
  return { password, uid: nu };
}

function provisionDialog(ctx, students) {
  let changed = false;
  const m = modal({
    title: '✨ Cấp tài khoản hàng loạt', onClose: () => { if (changed) ctx.rerender(); },
    body: html`<div class="stack">
      <p>Web sẽ tạo tài khoản cho các em <b>chưa có</b> tài khoản, với mã đăng nhập theo số thứ tự (VD: ${STUDENT_CODE_PREFIX}01, ${PARENT_CODE_PREFIX}01) và mật khẩu ngẫu nhiên 8 kí tự.</p>
      <label class="check"><input type="checkbox" id="pvS" checked> Tài khoản học sinh</label>
      <label class="check"><input type="checkbox" id="pvP" checked> Tài khoản phụ huynh</label>
      <div id="pvProg" hidden><div class="progress"><span id="pvBar" style="width:0%"></span></div><p class="small muted" id="pvText"></p></div>
      <div class="row" style="justify-content:flex-end"><button class="btn" data-x>Đóng</button><button class="btn btn-primary" id="pvGo">Bắt đầu</button></div></div>`
  });
  on(m.body, 'click', '[data-x]', () => m.close());
  $('#pvGo', m.body).onclick = async (e) => {
    const roles = [$('#pvS', m.body).checked && 'student', $('#pvP', m.body).checked && 'parent'].filter(Boolean);
    if (!roles.length) return;
    e.target.disabled = true; $('#pvProg', m.body).hidden = false;
    let created = [];
    try {
      created = await provision(students, {
        roles,
        onProgress: (i, n, text) => { $('#pvBar', m.body).style.width = `${n ? (i / n) * 100 : 100}%`; $('#pvText', m.body).textContent = n ? `${i}/${n} · ${text}` : 'Tất cả các em đã có tài khoản.'; }
      });
      changed = created.length > 0;
      toast(`Đã tạo ${created.length} tài khoản.`);
    } catch (err) {
      changed = true;
      showError(err, err.code === 'auth/too-many-requests' ? 'Firebase tạm chặn vì tạo quá nhiều tài khoản. Hãy thử lại sau khoảng 1 giờ – web sẽ tạo tiếp phần còn thiếu. ' : '');
    }
    if (created.length) {
      setHTML(m.body, html`<div class="stack"><p>✅ Đã tạo <b>${created.length}</b> tài khoản.</p>
        <div class="row" style="justify-content:flex-end"><button class="btn" data-x>Đóng</button><button class="btn btn-primary" id="pvPrint">🖨️ In phiếu vừa tạo</button></div></div>`);
      $('#pvPrint', m.body).onclick = () => { printSlips(created.map((c) => ({ role: c.role, name: c.student.name, code: c.code, password: c.password }))); };
    }
    e.target.disabled = false;
  };
}
export { esc, raw, $$, setDoc, doc };

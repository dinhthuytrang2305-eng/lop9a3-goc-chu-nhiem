// Quản lý tài khoản học sinh (chỉ GVCN).
// – Mã đăng nhập (hs01, hs02…) được đổi thành email ảo <mã>@<ACCOUNT_DOMAIN> để dùng Email/Password của Firebase.
// – Tạo tài khoản bằng "app Firebase phụ" nên GVCN không bị đăng xuất.
// – Khóa = cờ status trong Firestore. Đặt lại mật khẩu = tạo tài khoản thay thế và vô hiệu tài khoản cũ.
import {
  db, secondaryAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, deleteUser,
  doc, setDoc, updateDoc, writeBatch, where, serverTimestamp
} from '../firebase.js';
import { ACCOUNT_DOMAIN, STUDENT_CODE_PREFIX } from '../config.js';
import { html, setHTML, $, $$, on, toast, showError, confirmDialog, emptyState, modal, pad, randomCode, sleep, esc, raw } from './ui.js';
import { state, list, ref, getStudents, groupName, groupList, OFFICERS, OFFICER_LABEL } from './store.js';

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
async function writeAccount({ uid, email, password }, { code, student, isSample = false }) {
  const b = writeBatch(db); const role = 'student';
  b.set(ref('users', uid), { role, studentId: student.id, displayName: student.name, status: 'active', loginCode: code, email, officer: '', createdAt: serverTimestamp(), ...(isSample ? { isSample: true } : {}) });
  b.set(ref('loginCodes', code), { email });
  b.set(ref('accountSlips', code), { code, password, role, studentId: student.id, name: student.name, email, uid, createdAt: serverTimestamp(), ...(isSample ? { isSample: true } : {}) });
  await b.commit();
}

/** Chọn mã đăng nhập chưa dùng: hs + số thứ tự (2 chữ số). */
function pickCode(student, used) {
  let n = Number(student.order) || 1;
  let code = `${STUDENT_CODE_PREFIX}${pad(n)}`;
  while (used.has(code)) { n++; code = `${STUDENT_CODE_PREFIX}${pad(n)}`; }
  used.add(code);
  return code;
}

/** Cấp tài khoản cho danh sách học sinh. onProgress(i, total, text). */
export async function provision(students, { onProgress = () => {}, isSample = false, existing = null } = {}) {
  const [users, codes] = existing || await Promise.all([list('users'), list('loginCodes')]);
  const used = new Set(codes.map((c) => c.id));
  const jobs = students.filter((st) => !users.some((u) => u.studentId === st.id && u.role === 'student' && u.status !== 'disabled'));
  let done = 0; const created = [];
  for (const st of jobs) {
    const code = pickCode(st, used);
    onProgress(done, jobs.length, `${st.name} (${code})`);
    const pw = newPassword();
    const acc = await createAuthAccount(code, pw);
    await writeAccount(acc, { code, student: st, isSample });
    created.push({ code, student: st, password: acc.password });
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
    <p class="note no-print" style="margin:0 0 10px">Cắt theo đường nét đứt và phát riêng cho từng em. Nhắc các em không đưa mật khẩu cho người khác.</p>
    <div class="slips">${slips.map((x) => html`<div class="slip"><h4>👧 Phiếu đăng nhập HỌC SINH</h4>
      <p><b>${x.name}</b> · Lớp ${s.className}</p>
      <p>Trang web: <b>${url}</b></p>
      <p>Mã đăng nhập: <span class="slip-code">${x.code}</span></p>
      <p>Mật khẩu: <span class="slip-code">${x.password}</span></p>
      <small>Mở trang web → chọn “Học sinh” → nhập mã và mật khẩu. Quên mật khẩu? Báo cô chủ nhiệm cấp lại.${s.teacherName ? ` GVCN: ${s.teacherName}.` : ''}</small></div>`)}</div>`);
  document.body.append(sheet); document.body.classList.add('printing-sheet');
  const close = () => { sheet.remove(); document.body.classList.remove('printing-sheet'); window.removeEventListener('hashchange', close); };
  window.addEventListener('hashchange', close);
  sheet.addEventListener('click', (e) => { const a = e.target.closest('[data-ps]')?.dataset.ps; if (a === 'print') window.print(); if (a === 'close') close(); });
}

// ---------- Trang ----------
export async function render(ctx) {
  const { el } = ctx;
  const [students, users, slips] = await Promise.all([getStudents(true), list('users'), list('accountSlips')]);
  const live = users.filter((u) => u.role === 'student' && u.status !== 'disabled');
  const acc = (sid) => live.find((u) => u.studentId === sid);
  const slipOf = (code) => slips.find((x) => x.id === code);
  const missing = students.filter((st) => !acc(st.id)).length;
  const cell = (u) => (u ? html`<div class="acc-cell"><span class="slip-code">${u.loginCode}</span>
      <span class="chip ${u.status === 'active' ? 'chip-green' : 'chip-red'}">${u.status === 'active' ? 'Hoạt động' : '🔒 Đã khóa'}</span>
      <span class="row" style="gap:2px"><button class="icon-btn" data-lock="${u.id}" aria-label="${u.status === 'active' ? 'Khóa' : 'Mở khóa'} ${u.loginCode}" title="${u.status === 'active' ? 'Khóa' : 'Mở khóa'}">${u.status === 'active' ? '🔒' : '🔓'}</button>
      <button class="icon-btn" data-reset="${u.id}" aria-label="Cấp lại mật khẩu ${u.loginCode}" title="Cấp lại mật khẩu">🔑</button></span></div>`
    : html`<span class="muted small">Chưa có</span>`);
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>🔑 Tài khoản học sinh</h2><p>Mỗi em có 1 tài khoản. Mật khẩu chỉ cô xem được.</p></div>
      <div class="row" style="flex-wrap:wrap"><button class="btn btn-primary" data-act="provision" ${students.length ? '' : 'disabled'}>✨ Cấp tài khoản${missing ? ` (${missing} còn thiếu)` : ''}</button>
        <button class="btn" data-act="print-all" ${slips.length ? '' : 'disabled'}>🖨️ In tất cả phiếu</button></div></div>
    <div class="note blue" style="margin-bottom:12px">ℹ️ <b>Khóa</b>: tài khoản không đọc/ghi được gì nữa (mở lại bất cứ lúc nào). <b>Cấp lại mật khẩu</b>: tạo tài khoản mới cùng mã đăng nhập, tài khoản cũ bị vô hiệu. <b>Cán sự</b> được nhập điểm thi đua, điểm chờ cô duyệt rồi mới tính.</div>
    <div id="leaderBox"></div>
    ${students.length ? html`<div class="card"><div class="table-wrap"><table class="table acc-table"><thead><tr><th>Học sinh</th><th>Tài khoản</th><th>Cán sự</th><th class="no-print">Phiếu</th></tr></thead><tbody>
      ${students.map((st) => { const su = acc(st.id); return html`<tr>
        <td><b>${st.name}</b><div class="small muted">${groupName(st.group)}</div></td><td>${cell(su)}</td>
        <td><select data-officer="${su?.id || ''}" ${su ? '' : 'disabled'} aria-label="Cán sự – ${st.name}">${OFFICERS.map(([v, l]) => html`<option value="${v}" ${(su?.officer || '') === v ? 'selected' : ''}>${l}</option>`)}</select></td>
        <td class="no-print">${su ? html`<button class="btn btn-sm" data-slip="${st.id}">🖨️</button>` : ''}</td></tr>`; })}
    </tbody></table></div></div>` : html`<div class="card">${emptyState('🧑‍🎓', 'Chưa có học sinh nào.', 'Hãy thêm danh sách học sinh (trang Học sinh hoặc Dữ liệu → nhập CSV) trước khi cấp tài khoản.')}</div>`}
    <p class="small muted" style="margin-top:10px">Lưu ý: Firebase giới hạn khoảng 100 tài khoản mới mỗi giờ từ một địa chỉ mạng. Lớp 40–45 em tạo được trong một lần; nếu bị gián đoạn, bấm “Cấp tài khoản” lại sau – web chỉ tạo phần còn thiếu.</p>
  </div>`);

  const slipFor = (u) => { const sl = slipOf(u.loginCode); return sl ? { name: students.find((s) => s.id === u.studentId)?.name || sl.name, code: u.loginCode, password: sl.password } : null; };
  on(el, 'click', '[data-act="print-all"]', () => {
    const arr = students.map((st) => acc(st.id)).filter(Boolean).map(slipFor).filter(Boolean);
    if (!arr.length) return toast('Chưa có phiếu nào để in.', 'err');
    printSlips(arr);
  });
  on(el, 'click', '[data-slip]', (e, t) => {
    const arr = [acc(t.dataset.slip)].filter(Boolean).map(slipFor).filter(Boolean);
    if (arr.length) printSlips(arr); else toast('Không tìm thấy mật khẩu đã lưu – hãy cấp lại mật khẩu.', 'err');
  });
  // ---------- Ban cán sự nhập điểm ----------
  const officerOf = (st) => acc(st.id)?.officer || '';
  const inGroup = (g) => students.filter((st) => Number(st.group) === g);
  const leadersOf = (g) => inGroup(g).filter((st) => officerOf(st) === 'to_truong');
  const titleOf = (st, officer) => (officer !== 'to_truong' ? OFFICER_LABEL[officer] : Number(st.group) ? `Tổ trưởng ${groupName(st.group).toLowerCase()}` : 'Tổ trưởng');
  // Chức vụ do web tự ghi thì đổi theo; chức vụ cô tự viết (VD: Lớp phó học tập) thì giữ nguyên.
  const autoTitle = (p) => /^tổ trưởng/i.test(p) || OFFICERS.some(([v, l]) => v && l.toLowerCase() === p.toLowerCase());
  /** changes: [[học sinh, mã chức hoặc '']]. Ghi quyền nhập điểm và chức vụ ở mục Lớp mình → Ban cán sự trong một lần. */
  const assign = async (changes, msg) => {
    try {
      const b = writeBatch(db); const local = [];
      for (const [st, officer] of changes) {
        const u = acc(st.id); const now = (st.position || '').trim();
        b.update(ref('users', u.id), { officer }); local.push(() => { u.officer = officer; });
        const position = now && !autoTitle(now) ? now : officer ? titleOf(st, officer) : '';
        if (position !== (st.position || '')) { b.update(ref('students', st.id), { position }); local.push(() => { st.position = position; }); }
      }
      await b.commit(); local.forEach((f) => f()); toast(msg);
    } catch (err) { showError(err); }
    changes.forEach(([st]) => { const s = $(`[data-officer="${acc(st.id).id}"]`, el); if (s) s.value = officerOf(st); });
    drawOfficers();
  };
  const optionsFor = (pool, cur = null) => pool.map((st) => {
    const o = officerOf(st); const off = !acc(st.id) ? ' (chưa có tài khoản)' : o && st !== cur ? ` (${OFFICER_LABEL[o].toLowerCase()})` : '';
    return html`<option value="${st.id}" ${off ? 'disabled' : ''} ${st === cur ? 'selected' : ''}>${st.name}${off}</option>`;
  });
  const drawOfficers = () => {
    if (!students.length) return;
    const lack = groupList().filter((g) => !leadersOf(g).length).length; const noGroup = students.filter((st) => !Number(st.group)).length;
    setHTML($('#leaderBox', el), html`<div class="card" style="margin-bottom:14px"><div class="card-head"><h3>🎖️ Ban cán sự nhập điểm</h3><span class="chip ${lack ? 'chip-orange' : 'chip-green'}">${lack ? `Còn ${lack} tổ chưa có tổ trưởng` : 'Đủ tổ trưởng'}</span></div>
      <p class="small muted">Các em bấm theo tiêu chí hoặc ghi thẳng một con số tổng. Mọi điểm đều chờ cô duyệt ở <a href="#/thi-dua?tab=duyet">Thi đua → Duyệt điểm</a> rồi mới được tính. Mỗi em giữ một chức.</p>
      <h4 class="post-title">👥 Tổ trưởng – chỉ chấm cho tổ mình</h4>
      ${noGroup ? html`<p class="note">Còn ${noGroup} em chưa chia tổ. Cô vào <a href="#/hoc-sinh">Hồ sơ học sinh → 👥 Chia tổ</a> trước nhé.</p>` : ''}
      <div class="post-grid">${groupList().map((g) => { const cur = leadersOf(g); return html`<div class="field"><label for="ld${g}">${groupName(g)}</label>
        <select id="ld${g}" data-leader="${g}"><option value="">— Chưa giao —</option>${optionsFor(inGroup(g), cur[0])}</select>
        ${cur.length > 1 ? html`<span class="help">Đang có ${cur.length} tổ trưởng: ${cur.map((x) => x.name).join(', ')}</span>` : ''}</div>`; })}</div>
      <h4 class="post-title">🏫 Cán sự lớp – chấm cho cả lớp</h4>
      <div class="post-grid">${OFFICERS.filter(([v]) => v && v !== 'to_truong').map(([v, label]) => { const cur = students.filter((st) => officerOf(st) === v); return html`<div class="field"><label for="po_${v}">${label}</label>
        ${cur.map((st) => html`<span class="post-name">🎖️ <b>${st.name}</b><button class="icon-btn" type="button" data-unpost="${st.id}" aria-label="Thôi giao ${label} cho ${st.name}" title="Thôi giao">✕</button></span>`)}
        <select id="po_${v}" data-post="${v}"><option value="">${cur.length ? '＋ Thêm em nữa…' : '— Chưa giao —'}</option>${optionsFor(students)}</select></div>`; })}</div></div>`);
  };
  drawOfficers();
  on(el, 'change', '[data-leader]', (e, t) => {
    const g = Number(t.dataset.leader); const next = students.find((st) => st.id === t.value); t.disabled = true;
    const prev = leadersOf(g).filter((st) => st !== next); // chọn em mới thì em cũ tự thôi quyền
    return assign([...prev.map((st) => [st, '']), ...(next ? [[next, 'to_truong']] : [])],
      next ? `Đã giao ${next.name} làm tổ trưởng ${groupName(g)}. Em ấy tải lại trang là nhập điểm được.` : `${groupName(g)} chưa có tổ trưởng nhập điểm.`);
  });
  on(el, 'change', '[data-post]', (e, t) => {
    const st = students.find((x) => x.id === t.value); if (!st) return null; t.disabled = true;
    return assign([[st, t.dataset.post]], `Đã giao ${st.name}: ${OFFICER_LABEL[t.dataset.post]}. Em ấy tải lại trang là nhập điểm được.`);
  });
  on(el, 'click', '[data-unpost]', (e, t) => {
    const st = students.find((x) => x.id === t.dataset.unpost); t.disabled = true;
    return assign([[st, '']], `${st.name} thôi nhập điểm.`);
  });
  on(el, 'change', '[data-officer]', (e, t) => {
    const u = users.find((x) => x.id === t.dataset.officer); const st = students.find((x) => x.id === u.studentId);
    return assign([[st, t.value]], t.value ? `Đã giao ${st.name}: ${OFFICER_LABEL[t.value]}.` : `${st.name} thôi nhập điểm.`);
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
      printSlips([{ name: students.find((x) => x.id === u.studentId)?.name || u.displayName, code: u.loginCode, password: s.password }]);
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
      <p>Web sẽ tạo tài khoản cho các em <b>chưa có</b> tài khoản, với mã đăng nhập theo số thứ tự (VD: ${STUDENT_CODE_PREFIX}01…) và mật khẩu ngẫu nhiên 8 kí tự.</p>
      <div id="pvProg" hidden><div class="progress"><span id="pvBar" style="width:0%"></span></div><p class="small muted" id="pvText"></p></div>
      <div class="row" style="justify-content:flex-end"><button class="btn" data-x>Đóng</button><button class="btn btn-primary" id="pvGo">Bắt đầu</button></div></div>`
  });
  on(m.body, 'click', '[data-x]', () => m.close());
  $('#pvGo', m.body).onclick = async (e) => {
    e.target.disabled = true; $('#pvProg', m.body).hidden = false;
    let created = [];
    try {
      created = await provision(students, {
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
      $('#pvPrint', m.body).onclick = () => { printSlips(created.map((c) => ({ name: c.student.name, code: c.code, password: c.password }))); };
    }
    e.target.disabled = false;
  };
}
export { esc, raw, $$, setDoc, doc };

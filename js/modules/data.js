// Dữ liệu (chỉ GVCN): dữ liệu mẫu, nhập/xuất CSV (học sinh, điểm thi đua, điểm danh), sao lưu/khôi phục JSON.
import { db, doc, collection, getDocs, writeBatch, where, Timestamp, serverTimestamp } from '../firebase.js';
import { html, setHTML, $, on, toast, showError, confirmDialog, pickFile, downloadFile, fmtDate, todayKey, weekOf, toDate, dateKey } from './ui.js';
import { state, list, ref, getStudents, getCriteria, groupName, SESSIONS, ATT, getSettings } from './store.js';
import { toCSV, csvObjects, toDateKey } from './csv.js';
import { recomputeWeeks, recomputeAll } from './scoring.js';
import { attId } from './attendance.js';

const readText = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsText(file, 'utf-8'); });
const norm = (s) => String(s || '').normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');

async function commitOps(ops) {
  for (let i = 0; i < ops.length; i += 400) {
    const b = writeBatch(db);
    ops.slice(i, i + 400).forEach(([r, d, merge]) => (d === null ? b.delete(r) : merge ? b.set(r, d, { merge: true }) : b.set(r, d)));
    await b.commit();
  }
}

// ---------- CSV học sinh ----------
const ST_HEAD = ['STT', 'Họ và tên', 'Giới tính', 'Tổ', 'Chức vụ', 'Ngày sinh', 'Họ tên phụ huynh', 'SĐT phụ huynh', 'Địa chỉ', 'Sở thích', 'Năng khiếu'];
async function exportStudents() {
  const [students, priv] = await Promise.all([getStudents(true), list('studentPrivate')]);
  const P = new Map(priv.map((p) => [p.id, p]));
  downloadFile(`hoc-sinh-${state.settings.className}.csv`, toCSV([ST_HEAD, ...students.map((s) => { const p = P.get(s.id) || {}; return [s.order || '', s.name, s.gender || '', s.group || '', s.position || '', p.dob ? fmtDate(p.dob) : '', p.parentName || '', p.parentPhone || '', p.address || '', p.hobbies || '', p.talents || '']; })]), 'text/csv;charset=utf-8');
}
async function importStudents() {
  const f = await pickFile('.csv,text/csv'); if (!f) return;
  const rows = csvObjects(await readText(f), {
    order: ['STT', 'TT', 'Số thứ tự'], name: ['Họ và tên', 'Họ tên', 'Tên'], gender: ['Giới tính'], group: ['Tổ'], position: ['Chức vụ'],
    dob: ['Ngày sinh'], parentName: ['Họ tên phụ huynh', 'Phụ huynh'], parentPhone: ['SĐT phụ huynh', 'Số điện thoại', 'SĐT'], address: ['Địa chỉ'], hobbies: ['Sở thích'], talents: ['Năng khiếu']
  }).filter((r) => r.name);
  if (!rows.length) return toast('Không đọc được dòng nào. Hãy kiểm tra dòng tiêu đề có cột “Họ và tên”.', 'err');
  const students = await getStudents(true);
  const byName = new Map(students.map((s) => [norm(s.name), s]));
  const nNew = rows.filter((r) => !byName.has(norm(r.name))).length;
  if (!(await confirmDialog({ title: 'Nhập danh sách học sinh', message: `Đọc được ${rows.length} học sinh: ${nNew} em mới, ${rows.length - nNew} em đã có (sẽ cập nhật thông tin).`, okText: 'Nhập' }))) return;
  const ops = [];
  rows.forEach((r, i) => {
    // Ô trống hoặc thiếu cột: giữ nguyên thông tin đã có, không xóa trắng. Em mới chưa ghi tổ thì để "Chưa chia tổ".
    const old = byName.get(norm(r.name));
    const id = old?.id || doc(collection(db, 'students')).id;
    const dob = toDateKey(r.dob);
    const priv = Object.fromEntries(Object.entries({ dob, parentName: r.parentName, parentPhone: r.parentPhone, address: r.address, hobbies: r.hobbies, talents: r.talents }).filter(([, v]) => v || !old));
    ops.push([ref('students', id), { name: r.name, order: Number(r.order) || old?.order || i + 1, gender: r.gender || old?.gender || '', group: Math.max(0, Math.trunc(Number(r.group)) || Number(old?.group) || 0), position: r.position || old?.position || '', bday: dob ? dob.slice(5) : old?.bday || '' }, true]);
    if (Object.keys(priv).length) ops.push([ref('studentPrivate', id), priv, true]);
  });
  await commitOps(ops);
  await getStudents(true);
  const noGroup = state.students.filter((s) => !Number(s.group)).length;
  toast(`Đã nhập ${rows.length} học sinh.${noGroup ? ` ${noGroup} em chưa chia tổ: vào Hồ sơ học sinh → Chia tổ.` : ''}`, 'ok', { duration: 7000 });
}

// ---------- CSV điểm thi đua ----------
const SC_HEAD = ['Ngày', 'Họ và tên', 'Tổ', 'Tiêu chí', 'Điểm', 'Ghi chú', 'Trạng thái'];
async function exportScores() {
  const [students, scores] = await Promise.all([getStudents(), list('scores')]);
  const S = new Map(students.map((s) => [s.id, s]));
  scores.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const st = { approved: 'Đã duyệt', pending: 'Chờ duyệt', rejected: 'Không duyệt' };
  downloadFile(`diem-thi-dua-${todayKey()}.csv`, toCSV([SC_HEAD, ...scores.map((e) => [fmtDate(e.date), S.get(e.studentId)?.name || '(đã xóa)', groupName(e.group), e.criterionName, e.points, e.note || '', st[e.status] || e.status])]), 'text/csv;charset=utf-8');
}
async function importScores() {
  const f = await pickFile('.csv,text/csv'); if (!f) return;
  const rows = csvObjects(await readText(f), { date: ['Ngày'], name: ['Họ và tên', 'Họ tên', 'Học sinh'], crit: ['Tiêu chí', 'Nội dung'], points: ['Điểm'], note: ['Ghi chú'] });
  const [students, crit] = await Promise.all([getStudents(true), getCriteria(true)]);
  const byName = new Map(students.map((s) => [norm(s.name), s]));
  const byCrit = new Map(crit.map((c) => [norm(c.name), c]));
  const ok = []; const bad = [];
  rows.forEach((r, i) => {
    const s = byName.get(norm(r.name)); const date = toDateKey(r.date); const c = byCrit.get(norm(r.crit));
    const pts = r.points !== '' && !Number.isNaN(Number(r.points.replace(',', '.'))) ? Number(r.points.replace(',', '.')) : c?.points;
    if (!s || !date || pts == null || !r.crit) bad.push(i + 2); else ok.push({ s, date, c, pts, r });
  });
  if (!ok.length) return toast('Không có dòng hợp lệ. Cần các cột: Ngày, Họ và tên, Tiêu chí, Điểm.', 'err');
  if (!(await confirmDialog({ title: 'Nhập điểm thi đua', message: `${ok.length} dòng hợp lệ${bad.length ? `, ${bad.length} dòng bị bỏ qua (dòng ${bad.slice(0, 8).join(', ')}${bad.length > 8 ? '…' : ''})` : ''}. Điểm nhập vào ở trạng thái “Đã duyệt”.`, okText: 'Nhập' }))) return;
  const u = state.user; const weeks = new Set();
  const ops = ok.map(({ s, date, c, pts, r }) => { const wk = weekOf(date); weeks.add(wk); return [doc(collection(db, 'scores')), { studentId: s.id, group: Number(s.group) || 0, criterionId: c?.id || '', criterionName: c?.name || r.crit, points: pts, note: r.note.slice(0, 300), week: wk, date, status: 'approved', createdBy: u.uid, createdByName: u.displayName, createdAt: serverTimestamp() }]; });
  await commitOps(ops);
  await recomputeWeeks([...weeks]);
  toast(`Đã nhập ${ok.length} điểm thi đua.`);
}

// ---------- CSV điểm danh ----------
const AT_HEAD = ['Ngày', 'Buổi', 'Họ và tên', 'Trạng thái', 'Lý do'];
const ST_CODE = { P: 'P', K: 'K', T: 'T' };
async function exportAttendance() {
  const [students, recs] = await Promise.all([getStudents(), list('attendance')]);
  const S = new Map(students.map((s) => [s.id, s]));
  recs.sort((a, b) => (a.date + a.session).localeCompare(b.date + b.session));
  downloadFile(`diem-danh-${todayKey()}.csv`, toCSV([AT_HEAD, ...recs.map((r) => [fmtDate(r.date), SESSIONS[r.session] || r.session, S.get(r.studentId)?.name || '(đã xóa)', r.status, r.reason || ''])]), 'text/csv;charset=utf-8');
}
function parseStatus(v) {
  const s = norm(v).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  if (ST_CODE[v.trim().toUpperCase()]) return v.trim().toUpperCase();
  if (/khong phep/.test(s)) return 'K';
  if (/co phep|phep/.test(s)) return 'P';
  if (/tre|muon/.test(s)) return 'T';
  return '';
}
const parseSession = (v) => { const s = norm(v).normalize('NFD').replace(/[̀-ͯ]/g, ''); return /chieu/.test(s) ? 'chieu' : 'sang'; };
async function importAttendance() {
  const f = await pickFile('.csv,text/csv'); if (!f) return;
  const rows = csvObjects(await readText(f), { date: ['Ngày'], session: ['Buổi'], name: ['Họ và tên', 'Họ tên', 'Học sinh'], status: ['Trạng thái', 'Tình trạng'], reason: ['Lý do', 'Lí do', 'Ghi chú'] });
  const students = await getStudents(true);
  const byName = new Map(students.map((s) => [norm(s.name), s]));
  const ok = []; const bad = [];
  rows.forEach((r, i) => { const s = byName.get(norm(r.name)); const date = toDateKey(r.date); const st = parseStatus(r.status); if (!s || !date || !st) bad.push(i + 2); else ok.push({ s, date, session: parseSession(r.session), st, reason: r.reason }); });
  if (!ok.length) return toast('Không có dòng hợp lệ. Cần các cột: Ngày, Buổi, Họ và tên, Trạng thái (P/K/T).', 'err');
  if (!(await confirmDialog({ title: 'Nhập điểm danh', message: `${ok.length} dòng hợp lệ${bad.length ? `, ${bad.length} dòng bị bỏ qua` : ''}.`, okText: 'Nhập' }))) return;
  const ops = ok.map((x) => [ref('attendance', attId(x.date, x.session, x.s.id)), { date: x.date, session: x.session, studentId: x.s.id, status: x.st, reason: x.reason.slice(0, 200), updatedAt: serverTimestamp() }]);
  await commitOps(ops);
  // Cập nhật tổng hợp từng buổi
  const keys = [...new Set(ok.map((x) => `${x.date}|${x.session}`))];
  const sOps = [];
  for (const k of keys) {
    const [date, session] = k.split('|');
    const recs = (await list('attendance', where('date', '==', date))).filter((r) => r.session === session);
    sOps.push([ref('attendanceSessions', `${date}_${session}`), { date, session, total: students.length, absentP: recs.filter((r) => r.status === 'P').length, absentK: recs.filter((r) => r.status === 'K').length, late: recs.filter((r) => r.status === 'T').length, takenAt: serverTimestamp(), takenAtText: 'nhập CSV' }]);
  }
  await commitOps(sOps);
  toast(`Đã nhập ${ok.length} lượt điểm danh.`);
}

// ---------- Sao lưu / khôi phục JSON ----------
export const BACKUP_COLS = ['settings', 'content', 'adminData', 'boards', 'criteria', 'events', 'duty', 'articles', 'albums', 'students', 'studentPrivate', 'adminNotes', 'journal', 'scores', 'attendance', 'attendanceSessions', 'leaveRequests', 'announcements', 'contactBook', 'suggestions', 'goodDeeds', 'polls', 'letters', 'moods', 'slots', 'bookings', 'career', 'photos', 'photoData', 'users', 'loginCodes', 'accountSlips'];
const SUBS = { letters: 'messages', photos: 'comments' };
const enc = (v) => {
  if (v instanceof Timestamp) return { __ts: v.toMillis() };
  if (Array.isArray(v)) return v.map(enc);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)]));
  return v;
};
const dec = (v) => {
  if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 1 && typeof v.__ts === 'number') return Timestamp.fromMillis(v.__ts);
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dec(x)]));
  return v;
};
async function backup(onProgress) {
  const out = { app: 'lop9a3-goc-chu-nhiem', version: 1, exportedAt: new Date().toISOString(), collections: {} };
  for (const c of BACKUP_COLS) {
    onProgress(`Đang đọc ${c}…`);
    const snap = await getDocs(collection(db, c));
    out.collections[c] = {};
    for (const d of snap.docs) {
      const item = { data: enc(d.data()) };
      if (SUBS[c]) {
        const sub = await getDocs(collection(db, c, d.id, SUBS[c]));
        if (sub.size) item.sub = Object.fromEntries(sub.docs.map((x) => [x.id, enc(x.data())]));
      }
      out.collections[c][d.id] = item;
    }
  }
  downloadFile(`sao-luu-lop-${state.settings.className}-${todayKey()}.json`, JSON.stringify(out), 'application/json');
  return Object.values(out.collections).reduce((n, c) => n + Object.keys(c).length, 0);
}
async function restore(onProgress) {
  const f = await pickFile('.json,application/json'); if (!f) return null;
  let data;
  try { data = JSON.parse(await readText(f)); } catch { throw new Error('Tệp không phải bản sao lưu hợp lệ (JSON lỗi).'); }
  if (data?.app !== 'lop9a3-goc-chu-nhiem' || !data.collections) throw new Error('Tệp này không phải bản sao lưu của Góc chủ nhiệm.');
  const total = Object.values(data.collections).reduce((n, c) => n + Object.keys(c).length, 0);
  if (!(await confirmDialog({ title: 'Khôi phục dữ liệu?', message: `Bản sao lưu ngày ${fmtDate(dateKey(new Date(data.exportedAt)))} có ${total} bản ghi. Các bản ghi trùng mã sẽ bị ghi đè bằng dữ liệu trong tệp; dữ liệu khác được giữ nguyên.`, okText: 'Khôi phục', danger: true }))) return null;
  const ops = [];
  for (const [c, docs] of Object.entries(data.collections)) {
    if (!BACKUP_COLS.includes(c)) continue;
    for (const [id, item] of Object.entries(docs)) {
      ops.push([ref(c, id), dec(item.data)]);
      if (item.sub && SUBS[c]) for (const [sid, sd] of Object.entries(item.sub)) ops.push([doc(db, c, id, SUBS[c], sid), dec(sd)]);
    }
  }
  for (let i = 0; i < ops.length; i += 300) { onProgress(`Đang ghi ${Math.min(ops.length, i + 300)}/${ops.length}…`); await commitOps(ops.slice(i, i + 300)); }
  await getSettings(true); await getStudents(true);
  return ops.length;
}

// ---------- Trang ----------
export async function render(ctx) {
  const { el } = ctx;
  const students = await getStudents(true);
  const hasSample = students.some((s) => s.id.startsWith('mau'));
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>💾 Dữ liệu</h2><p>Dữ liệu mẫu, nhập/xuất Excel (CSV) và sao lưu toàn bộ.</p></div></div>
    <div class="grid">
      <div class="card warm"><h3>🧪 Dữ liệu mẫu</h3>
        <p>Tạo nhanh 40 học sinh giả, 4 tổ, 8 tuần thi đua, điểm danh, thông báo, lịch, thư mẫu, cảm xúc, ảnh minh họa… để dùng thử và chụp minh họa. Mọi dữ liệu mẫu đều được đánh dấu để xóa sạch sau.</p>
        <label class="check"><input type="checkbox" id="smAcc" checked> Tạo kèm 2 tài khoản dùng thử (1 học sinh – là lớp trưởng, 1 phụ huynh)</label>
        <div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="btn btn-primary" data-act="sample" ${hasSample ? 'disabled' : ''}>✨ Tạo dữ liệu mẫu</button>
          <button class="btn btn-danger-ghost" data-act="unsample">🗑️ Xóa dữ liệu mẫu</button></div>
        ${hasSample ? html`<p class="small muted">Đang có dữ liệu mẫu. Muốn tạo lại, hãy xóa trước.</p>` : ''}
        <p class="small muted" id="smProg" role="status"></p></div>
      <div class="card"><h3>📊 Nhập / xuất CSV (mở bằng Excel)</h3>
        <div class="list">
          <div class="list-item csv-item"><div class="li-main"><div class="li-title">🧑‍🎓 Danh sách học sinh</div><div class="li-sub">Cột: ${ST_HEAD.join(', ')}</div></div><div class="row"><button class="btn btn-sm" data-act="st-tpl">Mẫu</button><button class="btn btn-sm" data-act="st-in">⬆️ Nhập</button><button class="btn btn-sm" data-act="st-out">⬇️ Xuất</button></div></div>
          <div class="list-item csv-item"><div class="li-main"><div class="li-title">⭐ Điểm thi đua</div><div class="li-sub">Cột: Ngày, Họ và tên, Tiêu chí, Điểm, Ghi chú</div></div><div class="row"><button class="btn btn-sm" data-act="sc-tpl">Mẫu</button><button class="btn btn-sm" data-act="sc-in">⬆️ Nhập</button><button class="btn btn-sm" data-act="sc-out">⬇️ Xuất</button></div></div>
          <div class="list-item csv-item"><div class="li-main"><div class="li-title">✅ Điểm danh</div><div class="li-sub">Cột: Ngày, Buổi, Họ và tên, Trạng thái (P = có phép, K = không phép, T = trễ), Lý do</div></div><div class="row"><button class="btn btn-sm" data-act="at-tpl">Mẫu</button><button class="btn btn-sm" data-act="at-in">⬆️ Nhập</button><button class="btn btn-sm" data-act="at-out">⬇️ Xuất</button></div></div>
        </div>
        <p class="small muted">Tệp xuất có BOM UTF-8 nên Excel hiển thị đúng tiếng Việt. Khi lưu từ Excel, chọn “CSV UTF-8”. Ngày viết dạng dd/mm/yyyy.</p></div>
      <div class="card"><h3>🗄️ Sao lưu & khôi phục</h3>
        <p>Tải về <b>toàn bộ</b> dữ liệu của lớp thành một tệp JSON. Nên sao lưu định kì (VD: cuối mỗi tháng) và cất ở nơi an toàn.</p>
        <p class="note red small">🔒 Tệp sao lưu chứa cả thư “Khi em cần”, nhật ký chủ nhiệm và mật khẩu ban đầu của học sinh – tuyệt đối không chia sẻ.</p>
        <div class="row" style="flex-wrap:wrap"><button class="btn btn-primary" data-act="backup">⬇️ Tải bản sao lưu</button><button class="btn" data-act="restore">⬆️ Khôi phục từ tệp</button><button class="btn" data-act="recompute">🔄 Tính lại thi đua</button></div>
        <p class="small muted" id="bkProg" role="status"></p></div>
    </div></div>`);
  const prog = (id) => (t) => { const p = $(id, el); if (p) p.textContent = t; };
  const busy = async (btn, fn) => { btn.disabled = true; try { await fn(); } catch (err) { showError(err); } finally { if (btn.isConnected) btn.disabled = false; } };
  const tpl = (name, head, row) => downloadFile(name, toCSV([head, row]), 'text/csv;charset=utf-8');
  on(el, 'click', '[data-act]', (e, t) => {
    const a = t.dataset.act;
    if (a === 'st-tpl') return tpl('mau-danh-sach-hoc-sinh.csv', ST_HEAD, ['1', 'Nguyễn Văn An', 'Nam', '1', '', '05/03/2011', 'Nguyễn Văn Bình', '0900000000', '', 'Đá bóng', '']);
    if (a === 'sc-tpl') return tpl('mau-diem-thi-dua.csv', ['Ngày', 'Họ và tên', 'Tiêu chí', 'Điểm', 'Ghi chú'], [fmtDate(todayKey()), 'Nguyễn Văn An', 'Phát biểu xây dựng bài', '2', '']);
    if (a === 'at-tpl') return tpl('mau-diem-danh.csv', AT_HEAD, [fmtDate(todayKey()), 'Buổi sáng', 'Nguyễn Văn An', 'P', 'Ốm']);
    if (a === 'st-out') return busy(t, exportStudents);
    if (a === 'sc-out') return busy(t, exportScores);
    if (a === 'at-out') return busy(t, exportAttendance);
    if (a === 'st-in') return busy(t, async () => { await importStudents(); ctx.rerender(); });
    if (a === 'sc-in') return busy(t, importScores);
    if (a === 'at-in') return busy(t, importAttendance);
    if (a === 'recompute') return busy(t, async () => { await recomputeAll(); toast('Đã tính lại toàn bộ điểm thi đua.'); });
    if (a === 'backup') return busy(t, async () => { const n = await backup(prog('#bkProg')); prog('#bkProg')(`Đã tải bản sao lưu (${n} bản ghi).`); });
    if (a === 'restore') return busy(t, async () => { const n = await restore(prog('#bkProg')); if (n != null) { prog('#bkProg')(`Đã khôi phục ${n} bản ghi.`); toast('Khôi phục xong.'); } });
    if (a === 'sample') {
      return busy(t, async () => {
        const accounts = $('#smAcc', el).checked;
        const { createSample } = await import('./sample.js');
        const r = await createSample({ accounts, onProgress: prog('#smProg') });
        toast(`Đã tạo dữ liệu mẫu: ${r.students} học sinh, ${r.records} bản ghi.`);
        if (r.demo?.length) {
          const { printSlips } = await import('./accounts.js');
          printSlips(r.demo.map((c) => ({ role: c.role, name: c.student.name, code: c.code, password: c.password })));
        }
        ctx.rerender();
      });
    }
    if (a === 'unsample') {
      return busy(t, async () => {
        if (!(await confirmDialog({ title: 'Xóa dữ liệu mẫu?', message: 'Xóa toàn bộ học sinh mẫu và mọi dữ liệu gắn với các em (điểm, điểm danh, thư mẫu, ảnh mẫu, tài khoản dùng thử…). Dữ liệu thật của lớp không bị ảnh hưởng.', okText: 'Xóa dữ liệu mẫu', danger: true }))) return;
        const { deleteSample } = await import('./sample.js');
        const n = await deleteSample({ onProgress: prog('#smProg') });
        toast(`Đã xóa ${n} bản ghi mẫu.`); ctx.rerender();
      });
    }
  });
}
export { ATT, toDate };

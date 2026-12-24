// Kiểm thử firestore.rules trên Firebase Emulator.
// Chạy: cd tests && npm install && npx firebase emulators:exec --project demo-lop9a3 --only firestore "node --test rules.test.mjs"
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp, writeBatch, addDoc
} from 'firebase/firestore';

// Lấy email quản trị từ js/config.js: nếu config và firestore.rules không khớp nhau, các bài kiểm tra GVCN sẽ hỏng.
const ADMIN = readFileSync(new URL('../js/config.js', import.meta.url), 'utf8').match(/ADMIN_EMAIL = '([^']+)'/)[1];
let env;
const ctx = {};

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-lop9a3-rules',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 }
  });
});
after(async () => { await env?.cleanup(); });

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    const set = (p, data) => setDoc(doc(db, p), data);
    await set('users/s1', { role: 'student', studentId: 'A', status: 'active', displayName: 'An' });
    await set('users/s2', { role: 'student', studentId: 'B', status: 'active', displayName: 'Bình' });
    await set('users/lead', { role: 'student', studentId: 'C', status: 'active', displayName: 'Chi', officer: 'to_truong' });
    await set('users/p1', { role: 'parent', studentId: 'A', status: 'active', displayName: 'PH An' });
    await set('users/locked', { role: 'student', studentId: 'D', status: 'locked', displayName: 'Dũng' });
    await set('students/A', { name: 'Nguyễn An', group: 1 });
    await set('students/B', { name: 'Trần Bình', group: 2 });
    await set('students/C', { name: 'Lê Chi', group: 1 });
    await set('students/D', { name: 'Phạm Dũng', group: 2 });
    await set('studentPrivate/A', { dob: '2011-03-02' });
    await set('studentPrivate/B', { dob: '2011-05-06' });
    await set('criteria/c1', { name: 'Phát biểu', points: 2 });
    await set('scores/x1', { studentId: 'A', group: 1, points: -2, status: 'approved', createdBy: 'admin' });
    await set('scores/x2', { studentId: 'B', group: 2, points: -3, status: 'approved', createdBy: 'admin' });
    await set('settings/app', { className: '9A3' });
    await set('adminData/skkn', { title: 'SKKN' });
    await set('journal/j1', { studentId: 'A', content: 'riêng tư' });
    await set('loginCodes/hs01', { email: 'hs01@lop9a3.invalid' });
    await set('announcements/a1', { title: 'HS', audience: 'students', readBy: {} });
    await set('announcements/a2', { title: 'PH (tin cũ)', audience: 'parents', readBy: {} });
    await set('letters/named1', { mode: 'named', uid: 's1', studentId: 'A', topic: 'hoc_tap', level: 'tam_su', flagged: false, status: 'new', preview: 'x', lastFrom: 'student', teacherUnread: true, studentUnread: false });
    await set('letters/SECRETCODE12', { mode: 'anon', topic: 'ban_be', level: 'tam_su', flagged: false, status: 'new', preview: 'x', lastFrom: 'student', teacherUnread: true, studentUnread: false });
    await set('letters/named1/messages/m1', { from: 'student', text: 'Em chào cô' });
    await set('moods/A_2026-12-01', { uid: 's1', studentId: 'A', date: '2026-12-01', mood: 2, note: '' });
    await set('attendance/2026-12-01_sang_A', { studentId: 'A', date: '2026-12-01', status: 'K' });
    await set('attendance/2026-12-01_sang_B', { studentId: 'B', date: '2026-12-01', status: 'P' });
    await set('polls/p1', { question: '?', options: ['x', 'y'], open: true, counts: { a: 0, b: 0, c: 0, d: 0, e: 0, f: 0 }, total: 0, voters: {} });
    await set('goodDeeds/g1', { nomineeId: 'B', content: 'Giúp bạn', status: 'approved', hearts: {}, heartCount: 0 });
    await set('slots/t1', { date: '2026-12-20', time: '10:00', taken: false });
    await set('contactBook/cb1', { studentId: 'A', content: 'Con tiến bộ' });
    await set('photos/ph1', { albumId: 'al', status: 'approved', uploadedBy: 'admin', hearts: {}, heartCount: 0 });
    await set('photos/ph2', { albumId: 'al', status: 'pending', uploadedBy: 's2', hearts: {}, heartCount: 0 });
  });
  ctx.anon = env.unauthenticatedContext().firestore();
  ctx.admin = env.authenticatedContext('admin', { email: ADMIN, email_verified: true }).firestore();
  ctx.fakeAdmin = env.authenticatedContext('fake', { email: ADMIN, email_verified: false }).firestore();
  ctx.s1 = env.authenticatedContext('s1').firestore();
  ctx.s2 = env.authenticatedContext('s2').firestore();
  ctx.lead = env.authenticatedContext('lead').firestore();
  ctx.p1 = env.authenticatedContext('p1').firestore();
  ctx.locked = env.authenticatedContext('locked').firestore();
  ctx.stranger = env.authenticatedContext('nobody').firestore();
});

test('Chưa đăng nhập: chỉ tra được mã đăng nhập', async () => {
  await assertSucceeds(getDoc(doc(ctx.anon, 'loginCodes/hs01')));
  await assertFails(getDocs(collection(ctx.anon, 'loginCodes')));
  await assertFails(getDoc(doc(ctx.anon, 'students/A')));
  await assertFails(getDoc(doc(ctx.anon, 'settings/app')));
});

test('Admin: cần email đúng VÀ đã xác minh', async () => {
  await assertSucceeds(getDoc(doc(ctx.admin, 'journal/j1')));
  await assertSucceeds(setDoc(doc(ctx.admin, 'students/E'), { name: 'Mới', group: 3 }));
  await assertFails(getDoc(doc(ctx.fakeAdmin, 'journal/j1')));
  await assertFails(getDoc(doc(ctx.stranger, 'students/A')));
});

test('Tài khoản bị khóa: không đọc/ghi được gì', async () => {
  await assertFails(getDoc(doc(ctx.locked, 'users/locked')));
  await assertFails(getDoc(doc(ctx.locked, 'students/A')));
  await assertFails(getDoc(doc(ctx.locked, 'settings/app')));
  await assertFails(setDoc(doc(ctx.locked, 'moods/D_2026-12-02'), { uid: 'locked', studentId: 'D', date: '2026-12-02', mood: 3, note: '', at: serverTimestamp() }));
});

test('Học sinh: dữ liệu chung + của mình, không xem của bạn, không sửa điểm', async () => {
  await assertSucceeds(getDoc(doc(ctx.s1, 'users/s1')));
  await assertFails(getDoc(doc(ctx.s1, 'users/s2')));
  await assertSucceeds(getDoc(doc(ctx.s1, 'students/B')));
  await assertSucceeds(getDoc(doc(ctx.s1, 'studentPrivate/A')));
  await assertFails(getDoc(doc(ctx.s1, 'studentPrivate/B')));
  await assertSucceeds(getDocs(query(collection(ctx.s1, 'scores'), where('studentId', '==', 'A'))));
  await assertFails(getDocs(query(collection(ctx.s1, 'scores'), where('studentId', '==', 'B'))));
  await assertFails(updateDoc(doc(ctx.s1, 'scores/x1'), { points: 10 }));
  await assertFails(deleteDoc(doc(ctx.s1, 'scores/x1')));
  await assertFails(getDoc(doc(ctx.s1, 'journal/j1')));
  await assertFails(getDoc(doc(ctx.s1, 'adminData/skkn')));
  await assertFails(setDoc(doc(ctx.s1, 'students/A'), { name: 'Hack', group: 1 }));
});

test('Cán sự: nhập điểm chờ duyệt cho tổ mình', async () => {
  const entry = (sid, group, extra = {}) => ({
    studentId: sid, group, criterionId: 'c1', criterionName: 'Phát biểu', points: 2, note: '', week: '2026-11-30', date: '2026-12-01',
    status: 'pending', createdBy: 'lead', createdByName: 'Chi', createdAt: serverTimestamp(), ...extra
  });
  await assertSucceeds(addDoc(collection(ctx.lead, 'scores'), entry('A', 1)));
  await assertFails(addDoc(collection(ctx.lead, 'scores'), entry('B', 2)));           // tổ khác
  await assertFails(addDoc(collection(ctx.lead, 'scores'), entry('A', 1, { status: 'approved' })));
  await assertFails(addDoc(collection(ctx.lead, 'scores'), entry('A', 1, { points: 50 }))); // sai điểm tiêu chí
  await assertFails(addDoc(collection(ctx.s1, 'scores'), { ...entry('A', 1), createdBy: 's1' })); // không phải cán sự
  await assertSucceeds(getDocs(query(collection(ctx.lead, 'scores'), where('createdBy', '==', 'lead'))));
  // Ghi một con số tổng: chỉ cho tổ mình, chờ duyệt, tên cố định, là số nguyên khác 0 và có giới hạn
  const total = (sid, group, points, extra = {}) => entry(sid, group, { criterionId: '', criterionName: points > 0 ? 'Điểm cộng tổng hợp' : 'Điểm trừ tổng hợp', points, ...extra });
  await assertSucceeds(addDoc(collection(ctx.lead, 'scores'), total('A', 1, 25)));
  await assertSucceeds(addDoc(collection(ctx.lead, 'scores'), total('A', 1, -7)));
  await assertFails(addDoc(collection(ctx.lead, 'scores'), total('B', 2, 25)));
  await assertFails(addDoc(collection(ctx.lead, 'scores'), total('A', 1, 25, { status: 'approved' })));
  await assertFails(addDoc(collection(ctx.lead, 'scores'), total('A', 1, 1000)));
  await assertFails(addDoc(collection(ctx.lead, 'scores'), total('A', 1, 0)));
  await assertFails(addDoc(collection(ctx.lead, 'scores'), total('A', 1, 2.5)));
  await assertFails(addDoc(collection(ctx.lead, 'scores'), total('A', 1, 25, { criterionName: 'Cô chấm' })));
  await assertFails(addDoc(collection(ctx.lead, 'scores'), total('A', 1, 25, { criterionName: 'Điểm trừ tổng hợp' })));
  await assertFails(addDoc(collection(ctx.s1, 'scores'), { ...total('A', 1, 25), createdBy: 's1' })); // không phải cán sự
});

test('Cán sự lớp (lớp trưởng, lớp phó, lao động, trật tự, sao đỏ): chấm cả lớp, chờ duyệt', async () => {
  const e = (extra = {}) => ({ studentId: 'A', group: 1, criterionId: 'c1', criterionName: 'Phát biểu', points: 2, note: '', week: '2026-11-30', date: '2026-12-01', status: 'pending', createdBy: 's2', createdByName: 'Bình', createdAt: serverTimestamp(), ...extra });
  const total = { criterionId: '', criterionName: 'Điểm cộng tổng hợp', points: 30 };
  for (const officer of ['lop_truong', 'lop_pho', 'lop_pho_lao_dong', 'lop_pho_trat_tu', 'sao_do']) {
    await updateDoc(doc(ctx.admin, 'users/s2'), { officer });
    await assertSucceeds(addDoc(collection(ctx.s2, 'scores'), e()));
    await assertSucceeds(addDoc(collection(ctx.s2, 'scores'), e(total)));
    await assertFails(addDoc(collection(ctx.s2, 'scores'), e({ ...total, status: 'approved' })));
    await assertFails(addDoc(collection(ctx.s2, 'scores'), e({ points: 9 })));
    // không thêm quyền nào khác ngoài nhập điểm
    await assertFails(getDoc(doc(ctx.s2, 'letters/named1')));
    await assertFails(getDoc(doc(ctx.s2, 'moods/A_2026-12-01')));
    await assertFails(getDoc(doc(ctx.s2, 'studentPrivate/A')));
    await assertFails(getDocs(collection(ctx.s2, 'scores')));
    await assertFails(updateDoc(doc(ctx.s2, 'users/s2'), { officer: 'lop_truong' }));
  }
  for (const officer of ['', 'to_pho', 'admin']) {
    await updateDoc(doc(ctx.admin, 'users/s2'), { officer });
    await assertFails(addDoc(collection(ctx.s2, 'scores'), e(total)));
  }
});

test('Tài khoản phụ huynh cũ (đã bỏ): không đọc/ghi được dữ liệu nào', async () => {
  for (const p of ['settings/app', 'students/A', 'studentPrivate/A', 'scores/x1', 'criteria/c1', 'announcements/a2', 'contactBook/cb1', 'attendance/2026-12-01_sang_A',
    'moods/A_2026-12-01', 'letters/named1', 'polls/p1', 'goodDeeds/g1', 'photos/ph1', 'career/A']) await assertFails(getDoc(doc(ctx.p1, p)));
  await assertFails(getDocs(query(collection(ctx.p1, 'scores'), where('studentId', '==', 'A'))));
  await assertFails(updateDoc(doc(ctx.p1, 'announcements/a2'), { 'readBy.p1': 'parent' }));
  await assertFails(updateDoc(doc(ctx.p1, 'contactBook/cb1'), { parentReply: 'x', parentReplyAt: serverTimestamp(), parentName: 'PH An' }));
  await assertFails(addDoc(collection(ctx.p1, 'leaveRequests'), { studentId: 'A', studentName: 'An', parentUid: 'p1', parentName: 'PH An', fromDate: '2026-12-03', toDate: '2026-12-03', session: 'ca_ngay', reason: 'Ốm', status: 'pending', createdAt: serverTimestamp() }));
  await assertFails(addDoc(collection(ctx.p1, 'suggestions'), { uid: 'p1', role: 'parent', authorName: 'PH An', category: 'Khác', text: 'x', status: 'new', createdAt: serverTimestamp() }));
});

test('Mục đã bỏ (điểm danh, sổ liên lạc, đơn xin phép): chỉ GVCN đọc, xóa', async () => {
  await assertFails(getDoc(doc(ctx.s1, 'attendance/2026-12-01_sang_A')));
  await assertFails(getDoc(doc(ctx.s1, 'contactBook/cb1')));
  await assertSucceeds(getDocs(collection(ctx.admin, 'attendance')));
  await assertSucceeds(deleteDoc(doc(ctx.admin, 'attendance/2026-12-01_sang_A')));
  await assertSucceeds(deleteDoc(doc(ctx.admin, 'contactBook/cb1')));
});

test('Góp ý: học sinh gửi và chỉ đọc góp ý của mình', async () => {
  const g = { uid: 's1', role: 'student', authorName: 'An', category: 'Khác', text: 'Thêm giá sách', status: 'new', createdAt: serverTimestamp() };
  await assertSucceeds(setDoc(doc(ctx.s1, 'suggestions/g1'), g));
  await assertSucceeds(getDoc(doc(ctx.s1, 'suggestions/g1')));
  await assertFails(getDoc(doc(ctx.s2, 'suggestions/g1')));
  await assertFails(setDoc(doc(ctx.s1, 'suggestions/g2'), { ...g, uid: 's2' }));
});

test('Bảng tin: đúng đối tượng, đánh dấu đã đọc cho chính mình', async () => {
  await assertSucceeds(getDoc(doc(ctx.s1, 'announcements/a1')));
  await assertFails(getDoc(doc(ctx.s1, 'announcements/a2')));
  await assertSucceeds(getDocs(query(collection(ctx.s1, 'announcements'), where('audience', 'in', ['all', 'students']))));
  await assertSucceeds(updateDoc(doc(ctx.s1, 'announcements/a1'), { 'readBy.s1': 'student' }));
  await assertFails(updateDoc(doc(ctx.s1, 'announcements/a1'), { 'readBy.s2': 'student' }));
  await assertFails(updateDoc(doc(ctx.s1, 'announcements/a1'), { title: 'sửa' }));
});

test('Khi em cần: chỉ GVCN và người gửi; ẩn danh không lưu uid', async () => {
  const base = { topic: 'ban_be', level: 'khan_cap', flagged: true, status: 'new', preview: 'Em buồn', createdAt: serverTimestamp(), lastAt: serverTimestamp(), lastFrom: 'student', teacherUnread: true, studentUnread: false };
  await assertSucceeds(setDoc(doc(ctx.s1, 'letters/n2'), { ...base, mode: 'named', uid: 's1', studentId: 'A', name: 'An' }));
  await assertFails(setDoc(doc(ctx.s1, 'letters/n3'), { ...base, mode: 'named', uid: 's2', studentId: 'B', name: 'Bình' }));
  await assertSucceeds(setDoc(doc(ctx.s1, 'letters/ANONCODE0001'), { ...base, mode: 'anon' }));
  await assertFails(setDoc(doc(ctx.s1, 'letters/ANONCODE0002'), { ...base, mode: 'anon', uid: 's1' }));
  await assertFails(setDoc(doc(ctx.s1, 'letters/n4'), { ...base, mode: 'named', uid: 's1', studentId: 'A', name: 'An', text: 'x'.repeat(10) }));
  await assertSucceeds(getDoc(doc(ctx.s1, 'letters/named1')));
  await assertFails(getDoc(doc(ctx.s2, 'letters/named1')));
  await assertFails(getDoc(doc(ctx.lead, 'letters/named1')));
  await assertFails(getDocs(collection(ctx.s2, 'letters/named1/messages')));
  await assertSucceeds(getDocs(collection(ctx.s1, 'letters/named1/messages')));
  await assertSucceeds(getDoc(doc(ctx.s2, 'letters/SECRETCODE12')));       // biết mã bí mật
  await assertFails(getDocs(query(collection(ctx.s2, 'letters'), where('mode', '==', 'anon'))));
  await assertFails(getDocs(collection(ctx.s2, 'letters')));
  await assertSucceeds(getDocs(query(collection(ctx.s1, 'letters'), where('uid', '==', 's1'))));
  await assertFails(getDoc(doc(ctx.p1, 'letters/named1')));
  await assertSucceeds(addDoc(collection(ctx.s1, 'letters/named1/messages'), { from: 'student', text: 'Cô ơi', at: serverTimestamp() }));
  await assertFails(addDoc(collection(ctx.s1, 'letters/named1/messages'), { from: 'teacher', text: 'Giả cô', at: serverTimestamp() }));
  await assertFails(addDoc(collection(ctx.s1, 'letters/named1/messages'), { from: 'student', text: 'x'.repeat(5001), at: serverTimestamp() }));
  await assertSucceeds(addDoc(collection(ctx.admin, 'letters/named1/messages'), { from: 'teacher', text: 'Cô đây', at: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(ctx.s1, 'letters/named1'), { lastAt: serverTimestamp(), lastFrom: 'student', teacherUnread: true, studentUnread: false, preview: 'mới', flagged: false }));
  await assertFails(updateDoc(doc(ctx.s1, 'letters/named1'), { status: 'closed' }));
});

test('Cảm xúc: chỉ GVCN và chính em', async () => {
  const m = { uid: 's1', studentId: 'A', date: '2026-12-02', mood: 4, note: 'Vui', at: serverTimestamp() };
  await assertSucceeds(setDoc(doc(ctx.s1, 'moods/A_2026-12-02'), m));
  await assertFails(setDoc(doc(ctx.s1, 'moods/B_2026-12-02'), { ...m, studentId: 'B' }));
  await assertFails(setDoc(doc(ctx.s1, 'moods/A_2026-12-03'), { ...m, date: '2026-12-03', mood: 9 }));
  await assertSucceeds(getDoc(doc(ctx.s1, 'moods/A_2026-12-01')));
  await assertFails(getDoc(doc(ctx.s2, 'moods/A_2026-12-01')));
  await assertSucceeds(getDocs(collection(ctx.admin, 'moods')));
});

test('Bình chọn ẩn danh: mỗi em một phiếu, chỉ cộng 1', async () => {
  const ok = { 'counts.a': 1, total: 1, 'voters.s1': true };
  await assertFails(updateDoc(doc(ctx.s1, 'polls/p1'), { 'counts.a': 2, total: 1, 'voters.s1': true }));
  await assertFails(updateDoc(doc(ctx.s1, 'polls/p1'), { 'counts.a': 1, total: 1, 'voters.s2': true }));
  await assertSucceeds(updateDoc(doc(ctx.s1, 'polls/p1'), ok));
  await assertFails(updateDoc(doc(ctx.s1, 'polls/p1'), { 'counts.b': 1, total: 2, 'voters.s1': true }));
  await assertFails(getDoc(doc(ctx.p1, 'polls/p1')));
});

test('Gương tốt: đề cử chờ duyệt, thả tim đúng cách', async () => {
  await assertSucceeds(addDoc(collection(ctx.s1, 'goodDeeds'), { nomineeId: 'B', nomineeName: 'Bình', content: 'Nhặt được của rơi', nominatedBy: 's1', nominatorName: 'An', status: 'pending', createdAt: serverTimestamp(), hearts: {}, heartCount: 0 }));
  await assertFails(addDoc(collection(ctx.s1, 'goodDeeds'), { nomineeId: 'B', nomineeName: 'Bình', content: 'x', nominatedBy: 's1', nominatorName: 'An', status: 'approved', createdAt: serverTimestamp(), hearts: {}, heartCount: 0 }));
  await assertSucceeds(updateDoc(doc(ctx.s1, 'goodDeeds/g1'), { 'hearts.s1': true, heartCount: 1 }));
  await assertFails(updateDoc(doc(ctx.s2, 'goodDeeds/g1'), { 'hearts.s2': true, heartCount: 5 }));
});

test('Đặt lịch gặp: khung giờ không lộ người đặt', async () => {
  const b = writeBatch(ctx.s1);
  b.set(doc(ctx.s1, 'bookings/t1'), { slotId: 't1', uid: 's1', studentId: 'A', name: 'An', note: '', createdAt: serverTimestamp() });
  b.update(doc(ctx.s1, 'slots/t1'), { taken: true });
  await assertSucceeds(b.commit());
  await assertFails(getDoc(doc(ctx.s2, 'bookings/t1')));
  const b2 = writeBatch(ctx.s2);
  b2.update(doc(ctx.s2, 'slots/t1'), { taken: false });
  await assertFails(b2.commit());
  const b3 = writeBatch(ctx.s1);
  b3.delete(doc(ctx.s1, 'bookings/t1'));
  b3.update(doc(ctx.s1, 'slots/t1'), { taken: false });
  await assertSucceeds(b3.commit());
});

test('Hướng nghiệp & ảnh', async () => {
  await assertSucceeds(setDoc(doc(ctx.s1, 'career/A'), { uid: 's1', studentId: 'A', name: 'An', dreamJob: 'Bác sĩ', tasks: [], updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(ctx.s1, 'career/B'), { uid: 's1', studentId: 'B', updatedAt: serverTimestamp() }));
  await assertSucceeds(getDoc(doc(ctx.s1, 'photos/ph1')));
  await assertFails(getDoc(doc(ctx.s1, 'photos/ph2')));
  await assertSucceeds(getDoc(doc(ctx.s2, 'photos/ph2')));
  const img = 'data:image/jpeg;base64,' + 'A'.repeat(1000);
  await assertSucceeds(setDoc(doc(ctx.s1, 'photoData/new1'), { data: img, uploadedBy: 's1' }));
  await assertFails(setDoc(doc(ctx.s1, 'photoData/new2'), { data: 'data:image/jpeg;base64,' + 'A'.repeat(930000), uploadedBy: 's1' }));
  await assertFails(setDoc(doc(ctx.s1, 'photoData/new3'), { data: 'javascript:alert(1)', uploadedBy: 's1' }));
  await assertSucceeds(addDoc(collection(ctx.s1, 'photos/ph1/comments'), { uid: 's1', name: 'An', text: 'Đẹp quá', at: serverTimestamp() }));
  await assertFails(addDoc(collection(ctx.s1, 'photos/ph2/comments'), { uid: 's1', name: 'An', text: 'x', at: serverTimestamp() }));
});

test('Hộ chiếu nghề nghiệp: các mục mới có giới hạn', async () => {
  const base = { uid: 's1', studentId: 'A', name: 'An', updatedAt: serverTimestamp() }; const put = (x) => setDoc(doc(ctx.s1, 'career/A'), { ...base, ...x });
  await assertSucceeds(put({ saved: ['bac-si', 'oto'], passed: ['ke-toan'], done: ['ngay:oto', 'la-ban'], interview: { who: 'Bác Tư', job: 'Thợ mộc', learned: 'Kiên nhẫn' } }));
  await assertFails(put({ saved: Array(61).fill('a') }));
  await assertFails(put({ saved: ['x'.repeat(1600)] }));
  await assertFails(put({ done: 'la-ban' }));
  await assertFails(put({ interview: { job: 'x', email: 'a@b.c' } }));
  await assertFails(put({ interview: { job: 'x'.repeat(101) } }));
  await assertSucceeds(getDoc(doc(ctx.admin, 'career/A')));
  await assertFails(getDoc(doc(ctx.s2, 'career/A')));
});

test('Sổ tay riêng: chỉ chính em đọc và ghi được', async () => {
  const at = () => serverTimestamp(); const good = { jar: ['Được cô khen'], safe: { signs: 'cáu', people: 'mẹ' }, future: { text: 'Chào mình', openOn: '2027-05-31' }, updatedAt: at() };
  await assertSucceeds(getDoc(doc(ctx.s1, 'rieng/A')));
  await assertSucceeds(setDoc(doc(ctx.s1, 'rieng/A'), good));
  await assertSucceeds(setDoc(doc(ctx.s1, 'rieng/A'), { jar: [], updatedAt: at() }));
  await assertSucceeds(getDoc(doc(ctx.s1, 'rieng/A')));
  // Cô, bạn khác, phụ huynh, tài khoản khóa, khách: không đọc được; không ai liệt kê được.
  for (const who of ['admin', 's2', 'lead', 'p1', 'locked', 'anon']) if (ctx[who]) await assertFails(getDoc(doc(ctx[who], 'rieng/A')));
  await assertFails(getDocs(collection(ctx.admin, 'rieng')));
  await assertFails(getDocs(collection(ctx.s1, 'rieng')));
  await assertFails(setDoc(doc(ctx.s2, 'rieng/A'), good));
  await assertFails(setDoc(doc(ctx.admin, 'rieng/A'), good));
  await assertFails(setDoc(doc(ctx.locked, 'rieng/D'), good));
  await assertFails(setDoc(doc(ctx.s1, 'rieng/A'), { ...good, extra: 1 }));
  await assertFails(setDoc(doc(ctx.s1, 'rieng/A'), { ...good, jar: Array(61).fill('a') }));
  await assertFails(setDoc(doc(ctx.s1, 'rieng/A'), { ...good, safe: { signs: 'x'.repeat(401) } }));
  await assertFails(setDoc(doc(ctx.s1, 'rieng/A'), { ...good, future: { text: 'x', openOn: 'mai' } }));
  await assertFails(setDoc(doc(ctx.s1, 'rieng/A'), { ...good, future: { text: 'x'.repeat(3001), openOn: '2027-05-31' } }));
  await assertFails(deleteDoc(doc(ctx.s2, 'rieng/A')));
  await assertSucceeds(deleteDoc(doc(ctx.admin, 'rieng/A')));
});

test('Dữ liệu mẫu & gương tốt do GVCN tạo', async () => {
  // GVCN ghi trực tiếp gương tốt đã duyệt
  await assertSucceeds(addDoc(collection(ctx.admin, 'goodDeeds'), { nomineeId: 'A', nomineeName: 'An', content: 'Giúp bạn', status: 'approved', createdAt: serverTimestamp(), hearts: {}, heartCount: 0 }));
  // Thư mẫu: chỉ khi có cờ isSample; học sinh không tự gắn cờ isSample được
  await assertSucceeds(setDoc(doc(ctx.admin, 'letters/sample1'), { mode: 'anon', topic: 'ban_be', level: 'tam_su', flagged: false, status: 'new', preview: 'x', isSample: true }));
  await assertFails(setDoc(doc(ctx.admin, 'letters/real1'), { mode: 'anon', topic: 'ban_be', level: 'tam_su', flagged: false, status: 'new', preview: 'x' }));
  await assertSucceeds(addDoc(collection(ctx.admin, 'letters/sample1/messages'), { from: 'student', text: 'thư mẫu', at: serverTimestamp() }));
  await assertFails(addDoc(collection(ctx.admin, 'letters/named1/messages'), { from: 'student', text: 'giả mạo', at: serverTimestamp() }));
  await assertFails(setDoc(doc(ctx.s1, 'letters/s1fake'), { mode: 'anon', topic: 'ban_be', level: 'tam_su', flagged: false, status: 'new', preview: 'x', createdAt: serverTimestamp(), lastAt: serverTimestamp(), lastFrom: 'student', teacherUnread: true, studentUnread: false, isSample: true }));
  // Cảm xúc / hướng nghiệp mẫu
  await assertSucceeds(setDoc(doc(ctx.admin, 'moods/B_2026-12-02'), { uid: 'x', studentId: 'B', date: '2026-12-02', mood: 4, note: '', at: serverTimestamp(), isSample: true }));
  await assertFails(setDoc(doc(ctx.admin, 'moods/B_2026-12-03'), { uid: 'x', studentId: 'B', date: '2026-12-03', mood: 4, note: '', at: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(ctx.admin, 'career/B'), { studentId: 'B', riasec: { R: 3 }, isSample: true }));
  await assertFails(setDoc(doc(ctx.s2, 'career/B'), { uid: 's2', studentId: 'B', name: 'B', updatedAt: serverTimestamp(), isSample: true }));
});

// Tạo / xóa DỮ LIỆU MẪU để dùng thử và minh họa. Mọi tài liệu mẫu đều có cờ isSample: true.
import { db, doc, collection, writeBatch, getDocs, query, where, Timestamp, serverTimestamp, setDoc, addDoc, updateDoc } from '../firebase.js';
import { todayKey, addDays, weekOf, parseKey, pad, sleep } from './ui.js';
import { state, list, ref, getStudents, getCriteria, groupList } from './store.js';
import { DEFAULT_CRITERIA, recomputeAll } from './scoring.js';
import { attId } from './attendance.js';
import { ORDER, MAX, topCode } from './riasec.js';

// ---------- Ngẫu nhiên có hạt giống (để mỗi lần tạo giống nhau) ----------
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let R = rng(9);
const pick = (a) => a[Math.floor(R() * a.length)];
const chance = (p) => R() < p;
const int = (a, b) => a + Math.floor(R() * (b - a + 1));
const ts = (k, h = 8, m = 0) => { const d = parseKey(k); d.setHours(h, m, 0, 0); return Timestamp.fromDate(d); };

const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Phan', 'Võ'];
const DEM_NAM = ['Văn', 'Minh', 'Đức', 'Quang', 'Gia', 'Hoàng', 'Anh', 'Thành'];
const DEM_NU = ['Thị', 'Ngọc', 'Thu', 'Khánh', 'Bảo', 'Mai', 'Phương', 'Thảo'];
const TEN_NAM = ['An', 'Bình', 'Cường', 'Dũng', 'Đạt', 'Hải', 'Huy', 'Khang', 'Khoa', 'Long', 'Minh', 'Nam', 'Phúc', 'Quân', 'Sơn', 'Tài', 'Thắng', 'Trung', 'Tuấn', 'Vinh'];
const TEN_NU = ['Anh', 'Châu', 'Diệp', 'Giang', 'Hà', 'Hân', 'Hương', 'Lan', 'Linh', 'Ly', 'My', 'Ngân', 'Nhi', 'Oanh', 'Phương', 'Quỳnh', 'Thảo', 'Trang', 'Uyên', 'Vy'];
const HOBBIES = ['Đọc truyện', 'Đá bóng', 'Vẽ tranh', 'Chơi cầu lông', 'Nghe nhạc', 'Nấu ăn', 'Chơi cờ vua', 'Lập trình', 'Hát', 'Bơi lội', 'Chụp ảnh'];
const TALENTS = ['Hát hay', 'Vẽ đẹp', 'Giỏi Toán', 'Viết văn hay', 'Thể thao', 'Dẫn chương trình', 'Tiếng Anh tốt', 'Khéo tay'];

export const SAMPLE_IDS = Array.from({ length: 40 }, (_, i) => `mau${pad(i + 1)}`);

/** Ghi nhiều thao tác theo lô (≤ 400 thao tác/lô). */
async function commitAll(ops, onTick) {
  for (let i = 0; i < ops.length; i += 400) {
    const b = writeBatch(db);
    ops.slice(i, i + 400).forEach(([kind, r, data]) => (kind === 'del' ? b.delete(r) : b.set(r, data)));
    await b.commit();
    onTick?.(Math.min(ops.length, i + 400), ops.length);
  }
}

function makeStudents() {
  const used = new Set(); const arr = [];
  while (arr.length < 40) {
    const nu = arr.length % 2 === 1;
    const name = `${pick(HO)} ${pick(nu ? DEM_NU : DEM_NAM)} ${pick(nu ? TEN_NU : TEN_NAM)}`;
    if (used.has(name)) continue;
    used.add(name); arr.push({ name, gender: nu ? 'Nữ' : 'Nam' });
  }
  const given = (n) => n.split(' ').pop();
  arr.sort((a, b) => given(a.name).localeCompare(given(b.name), 'vi') || a.name.localeCompare(b.name, 'vi'));
  const y = Number((state.settings.yearStart || todayKey()).slice(0, 4)) - 15;
  return arr.map((s, i) => {
    const m = int(1, 12); const d = int(1, 28);
    return { id: SAMPLE_IDS[i], ...s, order: i + 1, group: (i % 4) + 1, position: '', bday: `${pad(m)}-${pad(d)}`, dob: `${y}-${pad(m)}-${pad(d)}` };
  });
}

// ---------- Ảnh minh họa SVG ----------
function svgScene(i, title) {
  const skies = [['#8ec5ff', '#e0f0ff'], ['#ffd6a5', '#fff4e0'], ['#b9f6ca', '#effff4'], ['#cdb4ff', '#f3edff'], ['#a0e7e5', '#eafffe'], ['#ffc8dd', '#fff0f6']];
  const [a, b] = skies[i % skies.length];
  const people = Array.from({ length: 7 }, (_, k) => {
    const x = 70 + k * 82; const c = ['#2f5bd3', '#f5b301', '#e4572e', '#17a589', '#8e44ad', '#ff7aa2', '#3fa9f5'][k];
    return `<g transform="translate(${x},${300 + (k % 2) * 18})"><circle r="22" fill="#ffdcb5"/><path d="M-22 -4 Q0 -34 22 -4 Q14 -20 0 -20 Q-14 -20 -22 -4Z" fill="#3b2a20"/><rect x="-26" y="24" width="52" height="70" rx="20" fill="${c}"/><circle cx="-8" cy="2" r="3" fill="#222"/><circle cx="8" cy="2" r="3" fill="#222"/><path d="M-8 11 Q0 18 8 11" stroke="#222" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;
  }).join('');
  const deco = [
    '<g fill="#ffffff" opacity=".9"><rect x="150" y="70" width="340" height="60" rx="12" fill="#e4572e"/><text x="320" y="111" font-size="28" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">CHÀO NĂM HỌC MỚI</text></g>',
    '<g><circle cx="520" cy="120" r="34" fill="#fff" stroke="#222" stroke-width="3"/><path d="M500 105 L540 135 M540 105 L500 135" stroke="#222" stroke-width="3"/><rect x="40" y="250" width="560" height="6" fill="#fff" opacity=".7"/></g>',
    '<g><rect x="300" y="150" width="14" height="120" fill="#8d5524"/><circle cx="307" cy="140" r="60" fill="#2e9d5b"/><circle cx="270" cy="160" r="40" fill="#38b26a"/><circle cx="345" cy="165" r="38" fill="#38b26a"/></g>',
    '<g><rect x="80" y="60" width="480" height="40" fill="#b5179e"/><path d="M80 100 Q120 160 160 100 Q200 160 240 100 Q280 160 320 100 Q360 160 400 100 Q440 160 480 100 Q520 160 560 100Z" fill="#7209b7"/><text x="320" y="88" font-size="24" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">MỪNG NGÀY NHÀ GIÁO 20/11</text></g>',
    '<g><rect x="190" y="170" width="260" height="90" rx="10" fill="#8d5524"/><rect x="215" y="150" width="70" height="26" rx="4" fill="#fff"/><rect x="300" y="146" width="60" height="30" rx="4" fill="#fde68a"/><rect x="370" y="152" width="56" height="24" rx="4" fill="#bfdbfe"/></g>',
    '<g><path d="M0 260 Q160 200 320 250 T640 240 V480 H0Z" fill="#7bc96f"/><path d="M420 250 L480 150 L540 250Z" fill="#f59e0b"/><path d="M460 250 L480 214 L500 250Z" fill="#78350f"/></g>'
  ][i % 6];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="640" height="480" fill="url(#g)"/><circle cx="560" cy="70" r="40" fill="#ffd166" opacity=".9"/>${deco}${people}<rect y="430" width="640" height="50" fill="rgba(0,0,0,.35)"/><text x="20" y="463" font-size="22" fill="#fff" font-family="sans-serif" font-weight="700">${title} (ảnh minh họa)</text></svg>`;
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
}

/**
 * Tạo dữ liệu mẫu. opts: { accounts: true để tạo 2 tài khoản dùng thử, onProgress(text) }.
 */
export async function createSample({ accounts = false, onProgress = () => {} } = {}) {
  R = rng(9);
  const user = state.user;
  const t = todayKey();
  const cw = weekOf(t);
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(cw, -7 * (7 - i)));
  const S = makeStudents();
  const ops = [];
  const set = (c, id, data) => ops.push(['set', id ? ref(c, id) : doc(collection(db, c)), { ...data, isSample: true }]);

  onProgress('Đang tạo danh sách 40 học sinh…');
  const positions = { 0: 'Lớp trưởng', 1: 'Lớp phó học tập', 2: 'Lớp phó văn thể', 4: 'Tổ trưởng tổ 1', 5: 'Tổ trưởng tổ 2', 6: 'Tổ trưởng tổ 3', 7: 'Tổ trưởng tổ 4' };
  S.forEach((s, i) => {
    set('students', s.id, { name: s.name, order: s.order, gender: s.gender, group: s.group, position: positions[i] || '', bday: s.bday });
    set('studentPrivate', s.id, { dob: s.dob, parentName: `${s.name.split(' ')[0]} Văn ${pick(TEN_NAM)} (mẫu)`, parentPhone: `0900 000 ${pad(i + 1, 3)}`, address: `Số ${int(1, 99)}, khu phố ${int(1, 9)} (địa chỉ mẫu)`, hobbies: pick(HOBBIES), talents: chance(0.6) ? pick(TALENTS) : '' });
  });
  // Tổ: đặt tên mặc định nếu chưa có
  if ((state.settings.groupCount || 4) !== 4) await setDoc(ref('settings', 'app'), { groupCount: 4, groupNames: ['Tổ 1', 'Tổ 2', 'Tổ 3', 'Tổ 4'] }, { merge: true });

  // Tiêu chí thi đua
  let crit = await getCriteria(true);
  if (!crit.length) {
    const b = writeBatch(db);
    DEFAULT_CRITERIA.forEach((c, i) => b.set(doc(collection(db, 'criteria')), { ...c, order: i }));
    await b.commit(); crit = await getCriteria(true);
  }
  const pos = crit.filter((c) => c.points > 0); const neg = crit.filter((c) => c.points < 0);

  onProgress('Đang tạo 8 tuần điểm thi đua…');
  weeks.forEach((wk, wi) => {
    const pNeg = 0.4 - wi * 0.03; // lớp tiến bộ dần
    S.forEach((s, si) => {
      const n = int(1, 4);
      for (let k = 0; k < n; k++) {
        const c = chance(pNeg + (si % 9 === 3 ? 0.15 : 0)) ? pick(neg) : pick(pos);
        const date = addDays(wk, int(0, 5));
        if (date > t) continue;
        set('scores', null, { studentId: s.id, group: s.group, criterionId: c.id, criterionName: c.name, points: c.points, note: '', week: wk, date, status: 'approved', createdBy: user.uid, createdByName: user.displayName, createdAt: ts(date, 10) });
      }
    });
  });
  // Vài điểm chờ duyệt (do cán sự nhập)
  S.slice(8, 12).forEach((s) => { const c = pick(pos); set('scores', null, { studentId: s.id, group: s.group, criterionId: c.id, criterionName: c.name, points: c.points, note: 'Cán sự nhập (mẫu)', week: cw, date: t, status: 'pending', createdBy: 'mau-can-su', createdByName: `${S[0].name} (lớp trưởng)`, createdAt: ts(t, 9) }); });

  onProgress('Đang tạo dữ liệu điểm danh…');
  const sessions = state.settings.sessions?.length ? state.settings.sessions : ['sang'];
  weeks.forEach((wk, wi) => {
    for (let d = 0; d < 6; d++) {
      const date = addDays(wk, d);
      if (date >= t) continue;
      sessions.forEach((ss) => {
        let P = 0; let K = 0; let T = 0;
        S.forEach((s, si) => {
          let st = '';
          const pAbs = 0.035 - wi * 0.003 + (si === 6 && wi >= 5 ? 0.25 : 0);
          if (chance(pAbs)) st = chance(0.7) ? 'P' : 'K';
          else if (chance(0.025 - wi * 0.002)) st = 'T';
          if (!st) return;
          if (st === 'P') P++; else if (st === 'K') K++; else T++;
          set('attendance', attId(date, ss, s.id), { date, session: ss, studentId: s.id, status: st, reason: st === 'P' ? pick(['Ốm, gia đình xin phép', 'Đi khám bệnh', 'Việc gia đình']) : st === 'T' ? 'Đến muộn 10 phút' : '', updatedAt: ts(date, 7, 30) });
        });
        set('attendanceSessions', `${date}_${ss}`, { date, session: ss, total: S.length, absentP: P, absentK: K, late: T, takenAt: ts(date, 7, 15), takenAtText: '07:15' });
      });
    }
  });

  onProgress('Đang tạo cảm xúc, hướng nghiệp, sổ liên lạc…');
  weeks.forEach((wk, wi) => {
    for (let d = 0; d < 7; d++) {
      const date = addDays(wk, d);
      if (date >= t) continue;
      S.forEach((s, si) => {
        if (si === 0) return; // em đầu tiên dành cho tài khoản dùng thử
        const streak = si === 11 && date >= addDays(t, -4);
        if (!streak && !chance(0.45 + wi * 0.05)) return;
        const base = 3.2 + wi * 0.1 + R() * 1.6;
        const mood = streak ? (chance(0.5) ? 2 : 1) : Math.max(1, Math.min(5, Math.round(base)));
        set('moods', `${s.id}_${date}`, { uid: `mau-uid-${s.id}`, studentId: s.id, date, mood, note: streak ? 'Dạo này em hơi áp lực chuyện ôn thi (mẫu)' : '', at: ts(date, 7, int(0, 50)) });
      });
    }
  });
  const JOBS = ['Bác sĩ', 'Giáo viên', 'Kĩ sư phần mềm', 'Kiến trúc sư', 'Đầu bếp', 'Công an', 'Kế toán', 'Nhà thiết kế đồ họa', 'Kĩ thuật viên ô tô', 'Điều dưỡng', 'Hướng dẫn viên du lịch'];
  S.forEach((s, si) => {
    if (si === 0 || !chance(0.7)) return;
    const r = Object.fromEntries(ORDER.map((k) => [k, int(1, MAX)]));
    const when = addDays(t, -int(1, 50));
    set('career', s.id, { uid: `mau-uid-${s.id}`, studentId: s.id, name: s.name, riasec: r, riasecTop: topCode(r), riasecAt: ts(when, 20), targetScore: chance(0.6) ? int(18, 27) : null, dreamSchool: chance(0.5) ? 'THPT … (mẫu)' : '', tasks: [], dreamJob: chance(0.7) ? pick(JOBS) : '', dreamReason: '', updatedAt: ts(when, 20) });
  });
  S.slice(0, 6).forEach((s, i) => {
    set('contactBook', null, { studentId: s.id, period: 'week', title: 'Nhận xét tuần', content: pick(['Con tích cực phát biểu, chuẩn bị bài đầy đủ. Gia đình tiếp tục động viên con nhé.', 'Tuần này con còn quên làm bài tập 2 lần, mong gia đình nhắc con sắp xếp thời gian.', 'Con có tiến bộ rõ ở môn Toán, hăng hái giúp đỡ bạn.']), date: addDays(t, -i - 1), createdAt: ts(addDays(t, -i - 1), 16) });
  });

  onProgress('Đang tạo thông báo, lịch, gương tốt…');
  [
    { title: 'Họp phụ huynh giữa học kì', body: 'Kính mời quý phụ huynh dự họp tại phòng học lớp vào 8h00 sáng Chủ nhật tuần này. Nội dung: kết quả học tập giữa kì và kế hoạch ôn thi vào 10.', tag: 'khan', audience: 'parents', pinned: true, d: -1 },
    { title: 'Lịch kiểm tra giữa kì', body: 'Tuần sau lớp kiểm tra Toán (thứ Ba) và Ngữ văn (thứ Năm). Các em ôn kĩ theo đề cương cô đã phát.', tag: 'hoc_tap', audience: 'all', pinned: false, d: -3 },
    { title: 'Đăng kí tiết mục văn nghệ', body: 'Mỗi tổ chuẩn bị ít nhất 1 tiết mục cho hội diễn. Tổ trưởng gửi danh sách cho lớp phó văn thể trước thứ Sáu.', tag: 'hoat_dong', audience: 'students', pinned: false, d: -6 },
    { title: 'Nộp đơn đăng kí nguyện vọng', body: 'Các gia đình tham khảo thông tin tuyển sinh chính thức của Sở GD&ĐT ở mục Hướng nghiệp, trao đổi cùng con trước khi đăng kí.', tag: 'hoc_tap', audience: 'all', pinned: false, d: -10 },
    { title: 'Phong trào “Mỗi tuần một việc tốt”', body: 'Các em ghi nhận việc tốt của bạn ở mục Gương tốt nhé. Cuối tháng lớp sẽ vinh danh!', tag: 'hoat_dong', audience: 'all', pinned: false, d: -20 }
  ].forEach((a) => { const { d, ...rest } = a; set('announcements', null, { ...rest, readBy: {}, createdAt: ts(addDays(t, d), 18) }); });
  [
    { title: 'Họp phụ huynh', type: 'hop_ph', d: 3, time: '08:00', note: 'Phòng học lớp' },
    { title: 'Kiểm tra giữa kì Toán', type: 'kiem_tra', d: 6, time: '07:30', note: '' },
    { title: 'Hội diễn văn nghệ', type: 'hoat_dong', d: 10, time: '14:00', note: 'Sân trường' },
    { title: 'Hạn nộp phiếu đăng kí nguyện vọng', type: 'han_nop', d: 13, time: '', note: 'Nộp cho GVCN' },
    { title: 'Lao động trồng cây', type: 'hoat_dong', d: -5, time: '15:00', note: '' }
  ].forEach((e) => { const { d, ...rest } = e; set('events', null, { ...rest, date: addDays(t, d) }); });
  [[3, 'Nhặt được ví và trả lại cho bạn lớp bên.'], [14, 'Kèm bạn cùng tổ ôn Toán mỗi giờ ra chơi.'], [21, 'Ở lại giúp cô dọn dẹp phòng học sau hội diễn.'], [30, 'Quyên góp sách cũ cho thư viện lớp.']]
    .forEach(([i, content], k) => set('goodDeeds', null, { nomineeId: S[i].id, nomineeName: S[i].name, content, status: 'approved', createdAt: ts(addDays(t, -k * 4 - 1), 12), hearts: {}, heartCount: int(3, 15) }));
  set('polls', null, { question: 'Cuối học kì lớp mình đi dã ngoại ở đâu?', options: ['Khu sinh thái', 'Bảo tàng', 'Công viên nước'], open: true, counts: { a: 12, b: 7, c: 15, d: 0, e: 0, f: 0 }, total: 34, voters: {}, createdAt: ts(addDays(t, -2), 19) });
  set('journal', null, { date: addDays(t, -4), type: 'trao_doi_ph', studentId: S[6].id, method: 'Điện thoại', content: 'Trao đổi với phụ huynh về việc em vắng nhiều trong tháng (mẫu).', followUp: 'Gia đình hứa nhắc nhở, cô theo dõi thêm 2 tuần.', typeLabel: '📞 Trao đổi với phụ huynh', createdAt: ts(addDays(t, -4), 17) });

  // Album ảnh minh họa
  const albumRef = doc(collection(db, 'albums'));
  const titles = ['Lễ khai giảng', 'Hội thao', 'Trồng cây', 'Văn nghệ 20/11', 'Học nhóm', 'Dã ngoại'];
  const photos = titles.map((title, i) => ({ id: doc(collection(db, 'photos')).id, title, thumb: svgScene(i, title) }));
  ops.push(['set', albumRef, { title: 'Kỷ niệm lớp mình (ảnh mẫu)', emoji: '🎒', date: addDays(t, -30), desc: 'Ảnh minh họa vẽ bằng máy – có thể xóa bằng “Xóa dữ liệu mẫu”.', cover: photos[0].thumb, coverId: photos[0].id, count: photos.length, createdAt: ts(addDays(t, -30)), isSample: true }]);
  photos.forEach((p, i) => set('photos', p.id, { albumId: albumRef.id, thumb: p.thumb, url: '', caption: p.title, status: 'approved', uploadedBy: user.uid, uploaderName: user.displayName, createdAt: ts(addDays(t, -30 + i)), hearts: {}, heartCount: int(2, 20), hasFull: false, w: 640, h: 480 }));

  onProgress(`Đang lưu ${ops.length} bản ghi…`);
  await commitAll(ops, (a, n) => onProgress(`Đang lưu ${a}/${n} bản ghi…`));

  onProgress('Đang tạo thư “Khi em cần” mẫu…');
  const letters = [
    { mode: 'named', uid: `mau-uid-${S[4].id}`, studentId: S[4].id, name: S[4].name, topic: 'hoc_tap', level: 'tam_su', flagged: false, msg: 'Cô ơi, dạo này em học mãi mà điểm Toán không lên, em thấy nản quá. Em nên ôn thế nào ạ? (thư mẫu)', reply: 'Cô hiểu cảm giác của em. Mình cùng lập kế hoạch ôn theo từng chuyên đề nhé, chiều thứ Năm em ở lại gặp cô 15 phút được không?', d: -9 },
    { mode: 'anon', topic: 'ban_be', level: 'gap_som', flagged: false, msg: 'Em và bạn thân giận nhau một tuần rồi, em không biết làm lành thế nào. (thư mẫu)', d: -2 },
    { mode: 'anon', topic: 'bat_nat', level: 'khan_cap', flagged: true, msg: 'Mấy bạn lập nhóm chat để chế ảnh em, em rất sợ đến lớp. (thư mẫu – minh họa cờ khẩn)', d: -1 }
  ];
  for (const L of letters) {
    const lr = doc(collection(db, 'letters'));
    const created = ts(addDays(t, L.d), 21);
    const base = { mode: L.mode, topic: L.topic, level: L.level, flagged: L.flagged, status: L.reply ? 'replied' : 'new', preview: L.reply || L.msg, createdAt: created, lastAt: L.reply ? Timestamp.fromMillis(created.toMillis() + 3 * 3600000) : created, lastFrom: L.reply ? 'teacher' : 'student', teacherUnread: !L.reply, studentUnread: !!L.reply, isSample: true, ...(L.reply ? { firstReplyAt: Timestamp.fromMillis(created.toMillis() + 3 * 3600000) } : {}) };
    if (L.mode === 'named') Object.assign(base, { uid: L.uid, studentId: L.studentId, name: L.name });
    await setDoc(lr, base);
    await addDoc(collection(db, 'letters', lr.id, 'messages'), { from: 'student', text: L.msg, at: serverTimestamp() });
    if (L.reply) { await sleep(20); await addDoc(collection(db, 'letters', lr.id, 'messages'), { from: 'teacher', text: L.reply, at: serverTimestamp() }); }
  }

  onProgress('Đang tính bảng xếp hạng thi đua…');
  state.students = null; await getStudents(true);
  await recomputeAll();

  let demo = null;
  if (accounts) {
    onProgress('Đang tạo 2 tài khoản dùng thử…');
    const { provision } = await import('./accounts.js');
    const created = await provision([S[0]], { roles: ['student', 'parent'], isSample: true });
    const su = (await list('users', where('studentId', '==', S[0].id))).find((u) => u.role === 'student' && u.status === 'active');
    if (su) await updateDoc(ref('users', su.id), { officer: 'lop_truong' });
    demo = created;
  }
  onProgress('Hoàn tất!');
  return { students: S.length, records: ops.length, demo };
}

/** Xóa toàn bộ dữ liệu mẫu (isSample == true) và dữ liệu gắn với học sinh mẫu. */
export async function deleteSample({ onProgress = () => {} } = {}) {
  const cols = ['students', 'studentPrivate', 'scores', 'attendance', 'attendanceSessions', 'announcements', 'events', 'moods', 'goodDeeds', 'polls', 'contactBook', 'career', 'albums', 'photos', 'photoData', 'journal'];
  const refs = new Map();
  const add = (r) => refs.set(r.path, r);
  for (const c of cols) {
    onProgress(`Đang tìm dữ liệu mẫu: ${c}…`);
    const snap = await getDocs(query(collection(db, c), where('isSample', '==', true)));
    snap.docs.forEach((d) => add(d.ref));
  }
  // Dữ liệu cô nhập thêm cho học sinh mẫu khi dùng thử
  for (const c of ['scores', 'attendance', 'contactBook', 'leaveRequests', 'moods', 'bookings', 'goodDeeds', 'journal']) {
    const field = c === 'goodDeeds' ? 'nomineeId' : 'studentId';
    for (let i = 0; i < SAMPLE_IDS.length; i += 30) {
      const snap = await getDocs(query(collection(db, c), where(field, 'in', SAMPLE_IDS.slice(i, i + 30)))).catch(() => ({ docs: [] }));
      snap.docs.forEach((d) => add(d.ref));
    }
  }
  SAMPLE_IDS.forEach((id) => { add(ref('adminNotes', id)); add(ref('career', id)); });
  // Bình luận ảnh, tin nhắn thư mẫu
  const photoSnap = await getDocs(query(collection(db, 'photos'), where('isSample', '==', true)));
  for (const p of photoSnap.docs) (await getDocs(collection(db, 'photos', p.id, 'comments'))).docs.forEach((d) => add(d.ref));
  const letterDocs = (await getDocs(query(collection(db, 'letters'), where('isSample', '==', true)))).docs;
  for (let i = 0; i < SAMPLE_IDS.length; i += 30) letterDocs.push(...(await getDocs(query(collection(db, 'letters'), where('studentId', 'in', SAMPLE_IDS.slice(i, i + 30))))).docs);
  for (const l of letterDocs) { (await getDocs(collection(db, 'letters', l.id, 'messages'))).docs.forEach((d) => add(d.ref)); add(l.ref); }
  // Tài khoản dùng thử
  const uSnap = await getDocs(query(collection(db, 'users'), where('isSample', '==', true)));
  const slips = await getDocs(query(collection(db, 'accountSlips'), where('isSample', '==', true)));
  const { deleteAuthAccount } = await import('./accounts.js');
  for (const s of slips.docs) {
    const sd = s.data();
    onProgress(`Đang xóa tài khoản dùng thử ${sd.code}…`);
    await deleteAuthAccount(sd.email, sd.password);
    add(s.ref); add(ref('loginCodes', sd.code));
  }
  uSnap.docs.forEach((d) => add(d.ref));
  const ops = [...refs.values()].map((r) => ['del', r]);
  onProgress(`Đang xóa ${ops.length} bản ghi…`);
  await commitAll(ops, (a, n) => onProgress(`Đã xóa ${a}/${n} bản ghi…`));
  state.students = null; await getStudents(true);
  onProgress('Đang tính lại bảng thi đua…');
  await recomputeAll();
  return ops.length;
}
export { groupList };

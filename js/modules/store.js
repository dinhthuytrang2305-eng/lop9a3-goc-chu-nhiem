// Lớp dữ liệu dùng chung: truy cập Firestore, bộ nhớ đệm, hằng số nghiệp vụ.
import { db, collection, doc, getDoc, getDocs, setDoc, query } from '../firebase.js';
import { todayKey, weekOf, parseKey, dateKey, daysBetween, pad } from './ui.js';
import { CLASS_NAME } from '../config.js';

export const state = { user: null, settings: null, students: null, criteria: null };

export const col = (name) => collection(db, name);
export const ref = (name, id) => doc(db, name, id);
export const snapList = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
/** Đọc danh sách theo truy vấn: list('scores', where(...)) */
export async function list(name, ...constraints) {
  return snapList(await getDocs(constraints.length ? query(col(name), ...constraints) : col(name)));
}
export async function getOne(name, id) {
  const s = await getDoc(ref(name, id));
  return s.exists() ? { id: s.id, ...s.data() } : null;
}

// ---------- Hằng số ----------
export const ROLE_LABEL = { admin: 'GVCN', student: 'Học sinh', parent: 'Phụ huynh' };
export const OFFICERS = [['', 'Không'], ['lop_truong', 'Lớp trưởng'], ['to_truong', 'Tổ trưởng']];
export const OFFICER_LABEL = Object.fromEntries(OFFICERS);
export const SESSIONS = { sang: 'Buổi sáng', chieu: 'Buổi chiều' };
export const ATT = {
  P: { label: 'Vắng có phép', short: 'P', emoji: '📝', cls: 'att-p' },
  K: { label: 'Vắng không phép', short: 'K', emoji: '❌', cls: 'att-k' },
  T: { label: 'Đi trễ', short: 'T', emoji: '⏰', cls: 'att-t' }
};
export const ANN_TAGS = { khan: { label: 'Khẩn', emoji: '🚨' }, hoc_tap: { label: 'Học tập', emoji: '📚' }, hoat_dong: { label: 'Hoạt động', emoji: '🎉' } };
export const AUDIENCE = { all: 'Cả lớp (HS + PH)', students: 'Học sinh', parents: 'Phụ huynh' };
export const EVENT_TYPES = {
  hop_ph: { label: 'Họp phụ huynh', emoji: '👪' },
  kiem_tra: { label: 'Kiểm tra', emoji: '📝' },
  hoat_dong: { label: 'Hoạt động', emoji: '🎈' },
  han_nop: { label: 'Hạn nộp', emoji: '⏳' },
  khac: { label: 'Khác', emoji: '📌' }
};
/** Thang cảm xúc 5 mức (5 = rất vui … 1 = buồn). */
export const MOODS = [
  { v: 5, emoji: '😄', label: 'Rất vui' },
  { v: 4, emoji: '🙂', label: 'Vui' },
  { v: 3, emoji: '😐', label: 'Bình thường' },
  { v: 2, emoji: '😟', label: 'Lo lắng' },
  { v: 1, emoji: '😢', label: 'Buồn' }
];
export const moodOf = (v) => MOODS.find((m) => m.v === Number(v)) || MOODS[2];
export const LETTER_TOPICS = { hoc_tap: '📚 Học tập', ban_be: '🤝 Bạn bè', gia_dinh: '🏠 Gia đình', ban_than: '🌱 Bản thân', bat_nat: '🛑 Bị bắt nạt', khac: '💬 Khác' };
export const LETTER_LEVELS = {
  tam_su: { label: 'Em muốn tâm sự', emoji: '💬' },
  gap_som: { label: 'Em cần gặp cô sớm', emoji: '⏰' },
  khan_cap: { label: 'Khẩn cấp', emoji: '🆘' }
};

// ---------- Cài đặt lớp ----------
function defaultYearStart() {
  const now = new Date();
  const y = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  const d = new Date(y, 8, 1);
  while (d.getDay() !== 1) d.setDate(d.getDate() + 1);
  return dateKey(d);
}
export function defaultSettings() {
  const ys = defaultYearStart();
  const y = Number(ys.slice(0, 4));
  return {
    className: CLASS_NAME, schoolName: 'Trường THCS …', schoolYear: `${y}–${y + 1}`, teacherName: 'Cô chủ nhiệm',
    yearStart: ys, hk1End: `${y + 1}-01-17`, hk2End: `${y + 1}-05-31`,
    examDate: '', examName: 'Kỳ thi tuyển sinh vào lớp 10',
    groupCount: 4, groupNames: ['Tổ 1', 'Tổ 2', 'Tổ 3', 'Tổ 4'],
    sessions: ['sang'], absenceWarn: 3, moodAlertDays: 3, webUrl: ''
  };
}
export async function getSettings(force = false) {
  if (state.settings && !force) return state.settings;
  let data = {};
  try { data = (await getOne('settings', 'app')) || {}; } catch (e) { console.warn(e); }
  state.settings = { ...defaultSettings(), ...data };
  return state.settings;
}
export async function saveSettings(patch) {
  await setDoc(ref('settings', 'app'), patch, { merge: true });
  state.settings = { ...(state.settings || defaultSettings()), ...patch };
}
export const groupName = (g, s = state.settings) => (Number(g) ? s?.groupNames?.[Number(g) - 1] || `Tổ ${g}` : 'Chưa chia tổ');
export const groupList = (s = state.settings) => Array.from({ length: s?.groupCount || 4 }, (_, i) => i + 1);

// ---------- Học sinh ----------
export async function getStudents(force = false) {
  if (state.students && !force) return state.students;
  const arr = await list('students');
  arr.sort((a, b) => (a.order || 999) - (b.order || 999) || String(a.name).localeCompare(String(b.name), 'vi'));
  state.students = arr;
  return arr;
}
export const studentMap = () => new Map((state.students || []).map((s) => [s.id, s]));
export const studentName = (id) => studentMap().get(id)?.name || '(đã xóa)';

// ---------- Tiêu chí thi đua ----------
export async function getCriteria(force = false) {
  if (state.criteria && !force) return state.criteria;
  const arr = await list('criteria');
  arr.sort((a, b) => (b.points > 0) - (a.points > 0) || (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name, 'vi'));
  state.criteria = arr;
  return arr;
}

// ---------- Nội dung soạn được (nội quy, con đường sau lớp 9, tuyển sinh, danh bạ…) ----------
export async function getContent(key, fallback = {}) {
  const d = await getOne('content', key);
  return d ? { ...fallback, ...d } : { ...fallback };
}
export const saveContent = (key, data) => setDoc(ref('content', key), data, { merge: true });

// ---------- Tuần học ----------
/** Số thứ tự tuần học tính từ ngày khai giảng (yearStart). */
export function weekNumber(wk, s = state.settings) {
  const start = weekOf(s?.yearStart || defaultYearStart());
  return Math.floor(daysBetween(start, wk) / 7) + 1;
}
export function weekLabel(wk, s = state.settings) {
  const n = weekNumber(wk, s);
  const end = new Date(parseKey(wk)); end.setDate(end.getDate() + 6);
  const a = parseKey(wk);
  return `${n > 0 ? `Tuần ${n}` : 'Tuần'} (${pad(a.getDate())}/${pad(a.getMonth() + 1)}–${pad(end.getDate())}/${pad(end.getMonth() + 1)})`;
}
export const currentWeek = () => weekOf(todayKey());
/** Học kì của một ngày: 1, 2 hoặc 0 (ngoài năm học). */
export function semesterOf(k, s = state.settings) {
  if (!s) return 0;
  if (k >= weekOf(s.yearStart) && k <= s.hk1End) return 1;
  if (k > s.hk1End && k <= s.hk2End) return 2;
  return 0;
}

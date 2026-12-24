// Tổng hợp điểm thi đua (không có Cloud Functions nên máy của GVCN tự tính rồi lưu kết quả).
//  - adminData/scoreTotals (chỉ GVCN): điểm cộng/trừ từng em theo tuần.
//  - boards/summary (cả lớp xem): tổng điểm tổ theo tuần + danh sách vinh danh.
import { setDoc, where, serverTimestamp } from '../firebase.js';
import { list, ref, getOne, getStudents, state, groupList } from './store.js';
import { monthOf, addMonths, debounce } from './ui.js';

export const DEFAULT_CRITERIA = [
  { name: 'Phát biểu xây dựng bài', points: 2, emoji: '🙋' },
  { name: 'Điểm kiểm tra 9–10', points: 3, emoji: '💯' },
  { name: 'Giúp đỡ bạn học tập', points: 2, emoji: '🤝' },
  { name: 'Tham gia phong trào', points: 5, emoji: '🎉' },
  { name: 'Việc tốt được ghi nhận', points: 3, emoji: '🌻' },
  { name: 'Đi trễ', points: -2, emoji: '⏰' },
  { name: 'Không thuộc bài', points: -3, emoji: '📕' },
  { name: 'Không làm bài tập', points: -2, emoji: '📝' },
  { name: 'Nói chuyện riêng', points: -1, emoji: '🤫' },
  { name: 'Không mặc đồng phục', points: -2, emoji: '👕' },
  { name: 'Trực nhật chưa tốt', points: -2, emoji: '🧹' },
  { name: 'Vắng không phép', points: -5, emoji: '❌' }
];

/** Tính tổng một tuần từ danh sách bản ghi điểm. */
export function summarize(entries) {
  const s = {}; const g = {};
  for (const e of entries) {
    if (e.status !== 'approved') continue;
    const p = Number(e.points) || 0;
    s[e.studentId] ??= [0, 0];
    if (p >= 0) s[e.studentId][0] += p; else s[e.studentId][1] += p;
    if (Number(e.group) > 0) g[e.group] = (g[e.group] || 0) + p; // em chưa chia tổ: chỉ tính điểm cá nhân
  }
  return { s, g };
}

export async function getTotals() {
  return (await getOne('adminData', 'scoreTotals')) || { weeks: {} };
}

/** Tính lại các tuần được chỉ định rồi công bố bảng xếp hạng. */
export async function recomputeWeeks(weeks) {
  const totals = await getTotals();
  totals.weeks ||= {};
  for (const wk of new Set(weeks)) {
    const entries = await list('scores', where('week', '==', wk));
    const sum = summarize(entries);
    if (Object.keys(sum.s).length) totals.weeks[wk] = sum; else delete totals.weeks[wk];
  }
  await saveTotals(totals.weeks);
  return totals.weeks;
}
/** Tính lại toàn bộ (dùng sau khi nhập CSV / khôi phục / tạo dữ liệu mẫu). */
export async function recomputeAll() {
  const entries = await list('scores');
  const byWeek = {};
  for (const e of entries) (byWeek[e.week] ||= []).push(e);
  const weeks = {};
  for (const [wk, arr] of Object.entries(byWeek)) {
    const sum = summarize(arr);
    if (Object.keys(sum.s).length) weeks[wk] = sum;
  }
  await saveTotals(weeks);
  return weeks;
}
async function saveTotals(weeks) {
  await setDoc(ref('adminData', 'scoreTotals'), { weeks, updatedAt: serverTimestamp() });
  const students = await getStudents();
  const board = { weeks: {}, honors: computeHonors(weeks, students), updatedAt: serverTimestamp() };
  for (const [wk, v] of Object.entries(weeks)) board.weeks[wk] = v.g;
  await setDoc(ref('boards', 'summary'), board);
}

const pending = new Set();
const flush = debounce(async () => {
  const weeks = [...pending]; pending.clear();
  try { await recomputeWeeks(weeks); window.dispatchEvent(new CustomEvent('app:scores')); } catch (e) { console.warn('recompute', e); }
}, 1200);
/** Gom các lần chấm liên tiếp rồi tính lại một lần. */
export function queueRecompute(wk) { pending.add(wk); flush(); }

/** Điểm ròng của từng em trong một tập tuần. */
export function studentNet(weeks, weekKeys) {
  const out = {};
  for (const wk of weekKeys) {
    for (const [sid, [p, m]] of Object.entries(weeks[wk]?.s || {})) out[sid] = (out[sid] || 0) + p + m;
  }
  return out;
}
export function groupNet(boardWeeks, weekKeys) {
  const out = {};
  for (const g of groupList()) out[g] = 0;
  for (const wk of weekKeys) for (const [g, v] of Object.entries(boardWeeks[wk] || {})) out[g] = (out[g] || 0) + v;
  return out;
}
export const weeksInMonth = (allWeeks, mk) => allWeeks.filter((wk) => monthOf(wk) === mk);

/** Gợi ý vinh danh: Tổ xuất sắc tuần, Ngôi sao tháng, Học sinh tiến bộ vượt bậc. */
export function computeHonors(weeks, students) {
  const name = new Map(students.map((s) => [s.id, s.name]));
  const allWeeks = Object.keys(weeks).sort();
  const weekly = {};
  for (const wk of allWeeks) {
    const g = weeks[wk].g || {};
    const max = Math.max(...Object.values(g));
    if (!Number.isFinite(max)) continue;
    weekly[wk] = { groups: Object.keys(g).filter((k) => g[k] === max).map(Number), points: max };
  }
  const months = [...new Set(allWeeks.map((wk) => monthOf(wk)))].sort();
  const monthly = {};
  for (const mk of months) {
    const cur = studentNet(weeks, weeksInMonth(allWeeks, mk));
    const prevWeeks = weeksInMonth(allWeeks, addMonths(mk, -1));
    const stars = Object.entries(cur).sort((a, b) => b[1] - a[1]);
    const top = stars.length ? stars[0][1] : 0;
    const starList = stars.filter(([, v], i) => v > 0 && (i < 3 || v === top)).slice(0, 5)
      .map(([id, v]) => ({ id, name: name.get(id) || '', points: v }));
    let progress = [];
    if (prevWeeks.length) {
      const prev = studentNet(weeks, prevWeeks);
      progress = students.map((s) => ({ id: s.id, name: s.name, from: prev[s.id] || 0, to: cur[s.id] || 0 }))
        .map((x) => ({ ...x, delta: x.to - x.from }))
        .filter((x) => x.delta >= 5)
        .sort((a, b) => b.delta - a.delta).slice(0, 3);
    }
    monthly[mk] = { stars: starList, progress };
  }
  return { weekly, monthly };
}

export async function getBoard() {
  return (await getOne('boards', 'summary')) || { weeks: {}, honors: { weekly: {}, monthly: {} } };
}
/** Xếp hạng tổ (cao → thấp) theo danh sách tuần. */
export function rankGroups(boardWeeks, weekKeys) {
  const net = groupNet(boardWeeks, weekKeys);
  return Object.entries(net).map(([g, v]) => ({ group: Number(g), points: v })).sort((a, b) => b.points - a.points);
}
export const medal = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}`;
export { state };

// 4.11 Thống kê & minh chứng SKKN (chỉ GVCN): biểu đồ theo tháng, so sánh trước–sau, xuất CSV, in báo cáo.
import { where } from '../firebase.js';
import { html, setHTML, $, on, emptyState, todayKey, addDays, monthOf, fmtMonth, addMonths, fmtDate, toDate, dateKey, downloadFile, sum, daysBetween } from './ui.js';
import { state, list, getStudents } from './store.js';
import { getTotals } from './scoring.js';
import { barChart, lineChart } from './charts.js';
import { toCSV } from './csv.js';

const r1 = (v) => (v == null || Number.isNaN(v) ? null : Math.round(v * 10) / 10);
const keyOf = (ts) => { const d = toDate(ts); return d ? dateKey(d) : null; };

/** Tải toàn bộ dữ liệu cần cho thống kê, từ ngày `from`. */
export async function loadAll(from) {
  const [students, totals, sessions, letters, anns, users, moods, careers] = await Promise.all([
    getStudents(true), getTotals(),
    list('attendanceSessions', where('date', '>=', from)),
    list('letters'), list('announcements'),
    list('users', where('role', '==', 'parent')),
    list('moods', where('date', '>=', from)),
    list('career')
  ]);
  return { students, totals, sessions, letters, anns, parents: users.filter((u) => u.status === 'active'), moods, careers };
}

/** Tính các chỉ số trong khoảng ngày [a, b]. */
export function metrics(D, a, b) {
  const inR = (k) => k && k >= a && k <= b;
  const n = D.students.length || 1;
  // 1. Điểm thi đua trung bình mỗi học sinh (tổng điểm ròng / sĩ số, tính theo tuần có thứ Hai trong khoảng)
  const wks = Object.keys(D.totals.weeks || {}).filter(inR);
  let net = 0;
  wks.forEach((w) => Object.values(D.totals.weeks[w].s || {}).forEach(([p, m]) => { net += p + m; }));
  const avgPoints = wks.length ? r1(net / n / wks.length) : null;
  // 2. Tỉ lệ chuyên cần
  const ss = D.sessions.filter((x) => inR(x.date));
  const slots = sum(ss, (x) => x.total); const abs = sum(ss, (x) => (x.absentP || 0) + (x.absentK || 0));
  const attendance = slots ? r1((1 - abs / slots) * 100) : null;
  // 3. Số thư "Khi em cần" và thời gian phản hồi trung bình (giờ)
  const ls = D.letters.filter((l) => inR(keyOf(l.createdAt)));
  const replied = ls.filter((l) => l.firstReplyAt && l.createdAt);
  const respHours = replied.length ? r1(sum(replied, (l) => (toDate(l.firstReplyAt) - toDate(l.createdAt)) / 3600000) / replied.length) : null;
  // 4. Tỉ lệ phụ huynh đọc thông báo
  const pa = D.anns.filter((x) => ['all', 'parents'].includes(x.audience) && inR(keyOf(x.createdAt)));
  const nParents = D.parents.length;
  const readRate = pa.length && nParents ? r1((sum(pa, (x) => Object.values(x.readBy || {}).filter((r) => r === 'parent').length) / (pa.length * nParents)) * 100) : null;
  // 5. Chỉ số cảm xúc lớp (1–5)
  const ms = D.moods.filter((m) => inR(m.date));
  const mood = ms.length ? Math.round((sum(ms, (m) => m.mood) / ms.length) * 100) / 100 : null;
  // 6. Tỉ lệ hoàn thành trắc nghiệm hướng nghiệp (tính dồn đến ngày b)
  const done = D.careers.filter((c) => c.riasec && (keyOf(c.riasecAt) || '0000') <= b).length;
  const career = D.students.length ? r1((done / D.students.length) * 100) : null;
  return { avgPoints, attendance, letters: ls.length, respHours, readRate, mood, career, moodCount: ms.length, sessions: ss.length, anns: pa.length };
}

/** Ngày sớm nhất có dữ liệu (để mặc định giai đoạn "trước"). */
export function firstDataDate(D, fallback) {
  const c = [...Object.keys(D.totals.weeks || {}), ...D.sessions.map((x) => x.date), ...D.moods.map((m) => m.date)].filter(Boolean).sort();
  return c[0] && c[0] > fallback ? c[0] : fallback;
}

/** Hai giai đoạn mặc định dài bằng nhau (tối đa 4 tuần) và không chồng ngày: đầu kì có dữ liệu và gần đây. */
export function defaultPeriods(first, today) {
  const n = Math.min(28, Math.max(1, Math.floor((daysBetween(first, today) + 1) / 2)));
  return { a1: first, a2: addDays(first, n - 1), b1: addDays(today, 1 - n), b2: today };
}
/** Cảnh báo khi hai giai đoạn chồng ngày (số liệu so sánh sẽ không có giá trị làm minh chứng). */
export const overlapNote = (a1, a2, b1, b2) => (a1 <= b2 && b1 <= a2
  ? html`<p class="note red small">⚠️ Hai giai đoạn đang chồng ngày nhau nên so sánh chưa chính xác. Hãy chọn “Sau” bắt đầu sau ngày kết thúc của “Trước”.</p>` : '');

export const METRICS = [
  ['avgPoints', 'Điểm thi đua TB / học sinh / tuần', ''],
  ['attendance', 'Tỉ lệ chuyên cần', '%'],
  ['letters', 'Số thư “Khi em cần”', ' thư'],
  ['respHours', 'Thời gian phản hồi thư TB', ' giờ'],
  ['readRate', 'Tỉ lệ phụ huynh đọc thông báo', '%'],
  ['mood', 'Chỉ số cảm xúc lớp (1–5)', ''],
  ['career', 'Hoàn thành trắc nghiệm hướng nghiệp', '%']
];
const fmtV = (v, u) => (v == null ? '—' : `${String(v).replace('.', ',')}${u}`);

export async function render(ctx) {
  const { el, query } = ctx;
  const s = state.settings;
  const start = s.yearStart || addDays(todayKey(), -270);
  setHTML(el, html`<div class="page"><div class="loading"><span class="spinner"></span><span>Đang tổng hợp số liệu…</span></div></div>`);
  const D = await loadAll(start);
  if (!ctx.alive()) return;
  // Các tháng từ đầu năm học đến hiện tại (tối đa 12)
  const months = [];
  for (let m = monthOf(start); m <= monthOf(todayKey()) && months.length < 12; m = addMonths(m, 1)) months.push(m);
  const rows = months.map((m) => ({ m, ...metrics(D, `${m}-01`, `${m}-31`) }));
  const lbl = months.map((m) => `T${Number(m.slice(5))}`);
  // Trước – sau
  const t = todayKey();
  const P = defaultPeriods(firstDataDate(D, start), t);
  const A1 = query.get('a1') || P.a1; const A2 = query.get('a2') || P.a2;
  const B1 = query.get('b1') || P.b1; const B2 = query.get('b2') || P.b2;
  const before = metrics(D, A1, A2); const after = metrics(D, B1, B2);
  const better = (k, d) => (k === 'respHours' ? d < 0 : k === 'letters' ? null : d > 0);
  const chart = (k, title, unit, kind = 'bar', extra = {}) => html`<div class="card"><h3>${title}</h3>${rows.some((r) => r[k] != null)
    ? (kind === 'line' ? lineChart({ labels: lbl, series: [{ name: title, values: rows.map((r) => r[k]) }], unit, height: 200, ...extra }) : barChart({ labels: lbl, series: [{ name: title, values: rows.map((r) => r[k]), color: 'var(--series-1)' }], unit, height: 200, ...extra }))
    : emptyState('📊', 'Chưa có dữ liệu.')}</div>`;
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>📊 Thống kê & minh chứng</h2><p>Số liệu tự động từ hoạt động của lớp ${s.className} – dùng làm minh chứng cho sáng kiến kinh nghiệm.</p></div>
      <div class="row no-print"><button class="btn" id="btnCsv">⬇️ Xuất CSV</button><button class="btn btn-primary" id="btnPrint">🖨️ In báo cáo</button></div></div>
    <div class="print-only"><h2>BÁO CÁO SỐ LIỆU LỚP ${s.className} – ${s.schoolName || ''}</h2><p>Năm học ${s.schoolYear || ''} · GVCN: ${s.teacherName || ''} · In ngày ${fmtDate(t)}</p></div>

    <div class="card" style="margin-bottom:14px"><div class="card-head"><h3>⚖️ So sánh trước – sau áp dụng biện pháp</h3></div>
      <form id="cmpForm" class="grid no-print" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));align-items:end;gap:10px">
        <div class="field"><label for="a1">Trước: từ ngày</label><input type="date" id="a1" value="${A1}"></div><div class="field"><label for="a2">đến ngày</label><input type="date" id="a2" value="${A2}"></div>
        <div class="field"><label for="b1">Sau: từ ngày</label><input type="date" id="b1" value="${B1}"></div><div class="field"><label for="b2">đến ngày</label><input type="date" id="b2" value="${B2}"></div>
        <button class="btn btn-primary" type="submit">So sánh</button></form>
      ${overlapNote(A1, A2, B1, B2)}
      <div class="table-wrap" style="margin-top:10px"><table class="table metrics"><thead><tr><th>Chỉ số</th><th class="num">Trước<br><small>${fmtDate(A1)}–${fmtDate(A2)}</small></th><th class="num">Sau<br><small>${fmtDate(B1)}–${fmtDate(B2)}</small></th><th class="num">Thay đổi</th></tr></thead><tbody>
        ${METRICS.map(([k, name, u]) => { const a = before[k]; const b = after[k]; const d = a != null && b != null ? r1(b - a) : null; const g = d == null || d === 0 ? null : better(k, d);
          return html`<tr><td>${name}</td><td class="num">${fmtV(a, u)}</td><td class="num"><b>${fmtV(b, u)}</b></td><td class="num ${g === true ? 'pts-plus' : g === false ? 'pts-minus' : ''}">${d == null ? '—' : `${d > 0 ? '▲ +' : d < 0 ? '▼ ' : ''}${fmtV(d, u)}`}</td></tr>`; })}
      </tbody></table></div>
      <p class="small muted">Gợi ý: “Trước” là giai đoạn đầu năm (trước khi áp dụng web), “Sau” là giai đoạn gần đây. Màu xanh = chuyển biến tích cực.</p></div>

    <h3 style="margin:16px 0 8px">📅 Diễn biến theo tháng</h3>
    <div class="grid">
      ${chart('avgPoints', 'Điểm thi đua TB / học sinh / tuần', '', 'line')}
      ${chart('attendance', 'Tỉ lệ chuyên cần', '%', 'line', { yMin: Math.min(80, ...rows.filter((r) => r.attendance != null).map((r) => Math.floor(r.attendance / 10) * 10)), yMax: 100 })}
      <div class="card"><h3>💌 Thư “Khi em cần” & thời gian phản hồi</h3>${rows.some((r) => r.letters)
        ? html`${barChart({ labels: lbl, series: [{ name: 'Số thư', values: rows.map((r) => r.letters), color: 'var(--series-1)' }], unit: ' thư', height: 170 })}
          <p class="small muted" style="margin:6px 0 0">Thời gian phản hồi trung bình: ${rows.filter((r) => r.respHours != null).map((r) => `T${Number(r.m.slice(5))}: ${fmtV(r.respHours, ' giờ')}`).join(' · ') || '—'}</p>`
        : emptyState('💌', 'Chưa có thư.')}</div>
      ${chart('readRate', 'Tỉ lệ phụ huynh đọc thông báo', '%', 'bar')}
      ${chart('mood', 'Chỉ số cảm xúc lớp (1 = buồn … 5 = rất vui)', '', 'line', { yMin: 1, yMax: 5 })}
      ${chart('career', 'Hoàn thành trắc nghiệm hướng nghiệp (dồn)', '%', 'line', { yMin: 0, yMax: 100 })}
    </div>
    <div class="card" style="margin-top:14px"><h3>📋 Bảng số liệu theo tháng</h3><div class="table-wrap"><table class="table"><thead><tr><th>Tháng</th>${METRICS.map(([, name]) => html`<th class="num">${name}</th>`)}</tr></thead><tbody>
      ${rows.map((r) => html`<tr><td>${fmtMonth(r.m)}</td>${METRICS.map(([k, , u]) => html`<td class="num">${fmtV(r[k], u)}</td>`)}</tr>`)}</tbody></table></div>
      <p class="small muted">Nguồn: điểm thi đua đã duyệt, phiên điểm danh, thư “Khi em cần”, lượt đọc thông báo của ${D.parents.length} tài khoản phụ huynh, ${D.moods.length} lượt chia sẻ cảm xúc, ${D.careers.filter((c) => c.riasec).length}/${D.students.length} bài trắc nghiệm.</p></div>
  </div>`);
  $('#cmpForm', el).addEventListener('submit', (e) => {
    e.preventDefault();
    const q = new URLSearchParams({ a1: $('#a1', el).value, a2: $('#a2', el).value, b1: $('#b1', el).value, b2: $('#b2', el).value });
    ctx.go(`#/thong-ke?${q}`);
  });
  $('#btnPrint', el).onclick = () => window.print();
  $('#btnCsv', el).onclick = () => {
    const head = ['Tháng', ...METRICS.map(([, n, u]) => `${n}${u.trim() ? ` (${u.trim()})` : ''}`)];
    const body = rows.map((r) => [fmtMonth(r.m), ...METRICS.map(([k]) => (r[k] == null ? '' : String(r[k]).replace('.', ',')))]);
    const cmp = [[], ['So sánh trước – sau'], ['Chỉ số', `Trước ${fmtDate(A1)}–${fmtDate(A2)}`, `Sau ${fmtDate(B1)}–${fmtDate(B2)}`],
      ...METRICS.map(([k, n]) => [n, before[k] ?? '', after[k] ?? ''].map((v) => String(v).replace('.', ',')))];
    downloadFile(`thong-ke-lop-${s.className}-${t}.csv`, toCSV([head, ...body, ...cmp]), 'text/csv;charset=utf-8');
  };
}
export { on };

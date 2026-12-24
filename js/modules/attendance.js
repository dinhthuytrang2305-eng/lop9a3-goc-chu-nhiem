// 4.3 Điểm danh theo buổi, thống kê chuyên cần theo tháng, cảnh báo vắng nhiều.
import { db, writeBatch, where, serverTimestamp } from '../firebase.js';
import {
  html, setHTML, $, $$, on, toast, showError, formDialog, emptyState, avatar, tabBar, todayKey, fmtDate, fmtDM,
  weekdayName, monthOf, monthRange, fmtMonth, addMonths, addDays, firstName, groupBy, downloadFile
} from './ui.js';
import { state, list, ref, getStudents, groupName, ATT, SESSIONS } from './store.js';
import { barChart } from './charts.js';
import { toCSV } from './csv.js';

const CYCLE = ['', 'P', 'K', 'T'];
export const attId = (date, session, sid) => `${date}_${session}_${sid}`;

export async function render(ctx) {
  if (ctx.path === '/chuyen-can') return viewMine(ctx);
  const { el, query } = ctx;
  const tab = query.get('tab') === 'thong-ke' ? 'thong-ke' : 'diem-danh';
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>✅ Điểm danh & chuyên cần</h2><p>Mặc định tất cả có mặt – chỉ cần chạm vào em vắng hoặc đi trễ.</p></div>
      <a class="btn" href="#/xin-phep">📝 Đơn xin phép</a></div>
    ${tabBar([{ id: 'diem-danh', label: '✅ Điểm danh', href: '#/diem-danh' }, { id: 'thong-ke', label: '📊 Thống kê tháng', href: '#/diem-danh?tab=thong-ke' }], tab)}
    <div id="tabBody"></div></div>`);
  const body = $('#tabBody', el);
  return tab === 'thong-ke' ? viewStats(ctx, body) : viewTake(ctx, body);
}

async function viewTake(ctx, body) {
  const { query } = ctx;
  const s = state.settings;
  const date = query.get('d') || todayKey();
  const sessions = s.sessions?.length ? s.sessions : ['sang'];
  const session = sessions.includes(query.get('s')) ? query.get('s') : sessions[0];
  const students = await getStudents();
  const existing = (await list('attendance', where('date', '==', date))).filter((a) => a.session === session);
  const sessionDoc = (await list('attendanceSessions', where('date', '==', date))).find((x) => x.session === session);
  const rec = new Map(existing.map((a) => [a.studentId, { status: a.status, reason: a.reason || '' }]));
  let dirty = false;
  const link = (d, ss) => `#/diem-danh?d=${d}&s=${ss}`;
  const draw = () => {
    const counts = { P: 0, K: 0, T: 0 };
    rec.forEach((r) => { if (r.status) counts[r.status]++; });
    const present = students.length - counts.P - counts.K;
    setHTML(body, html`
      <div class="row-between" style="margin-bottom:10px">
        <div class="week-pick"><a class="icon-btn" href="${link(addDays(date, -1), session)}" aria-label="Hôm trước">‹</a>
          <input type="date" id="attDate" aria-label="Ngày điểm danh" value="${date}" style="min-height:36px;border:0;width:auto">
          <a class="icon-btn" href="${link(addDays(date, 1), session)}" aria-label="Hôm sau">›</a></div>
        ${sessions.length > 1 ? html`<div class="seg">${sessions.map((ss) => html`<a class="seg-btn ${ss === session ? 'active' : ''}" style="text-decoration:none;text-align:center" href="${link(date, ss)}">${SESSIONS[ss]}</a>`)}</div>` : html`<span class="chip chip-blue">${SESSIONS[session]}</span>`}
      </div>
      <p class="muted" style="margin:0 0 8px">${weekdayName(date)}, ${fmtDate(date)} · ${sessionDoc ? html`<span class="chip chip-green">Đã điểm danh lúc ${sessionDoc.takenAtText || ''}</span>` : html`<span class="chip chip-orange">Chưa lưu điểm danh buổi này</span>`}</p>
      <div class="stats" style="margin-bottom:12px">
        <div class="stat"><div class="stat-label">Có mặt</div><div class="stat-value">${present}/${students.length}</div></div>
        <div class="stat"><div class="stat-label">📝 Vắng có phép</div><div class="stat-value">${counts.P}</div></div>
        <div class="stat"><div class="stat-label">❌ Vắng không phép</div><div class="stat-value">${counts.K}</div></div>
        <div class="stat"><div class="stat-label">⏰ Đi trễ</div><div class="stat-value">${counts.T}</div></div>
      </div>
      <div class="att-legend" style="margin-bottom:10px"><span>Chạm để đổi: ✅ Có mặt → 📝 Vắng có phép → ❌ Vắng không phép → ⏰ Đi trễ</span></div>
      ${students.length ? html`<div class="att-grid">${students.map((st) => {
        const r = rec.get(st.id) || { status: '' };
        const a = ATT[r.status];
        return html`<div class="att-tile ${a ? a.cls : ''}" role="button" tabindex="0" data-sid="${st.id}" aria-label="${st.name}: ${a ? a.label : 'Có mặt'}">
          ${avatar(st.name, 'sm')}<span class="grow"><span class="st-name">${st.name}</span>
          <span class="att-state">${a ? `${a.emoji} ${a.label}` : '✅ Có mặt'}</span>${r.reason ? html`<span class="att-reason pv">${r.reason}</span>` : ''}</span>
          ${a ? html`<button class="icon-btn" data-reason="${st.id}" aria-label="Ghi lý do" title="Ghi lý do">📝</button>` : ''}</div>`;
      })}</div>` : emptyState('🧑‍🎓', 'Chưa có danh sách học sinh.')}
      <div class="sticky-actions"><span class="grow muted small" style="align-self:center">${dirty ? '⚠️ Có thay đổi chưa lưu' : 'Đã đồng bộ'}</span>
        <button class="btn btn-primary btn-lg" id="btnSave" ${students.length ? '' : 'disabled'}>💾 Lưu điểm danh</button></div>`);
  };
  draw();
  body.addEventListener('change', (e) => { if (e.target.id === 'attDate' && e.target.value) ctx.go(link(e.target.value, session)); });
  const cycle = (sid) => {
    const r = rec.get(sid) || { status: '', reason: '' };
    r.status = CYCLE[(CYCLE.indexOf(r.status) + 1) % CYCLE.length];
    if (!r.status) r.reason = '';
    rec.set(sid, r); dirty = true; draw();
  };
  on(body, 'click', '[data-reason]', async (e, t) => {
    e.stopPropagation();
    const sid = t.dataset.reason; const r = rec.get(sid);
    const v = await formDialog({ title: `Lý do · ${state.students.find((x) => x.id === sid)?.name}`, fields: [{ name: 'reason', label: 'Lý do', value: r.reason, max: 200, placeholder: 'VD: ốm, gia đình có việc…' }] });
    if (v) { r.reason = v.reason; dirty = true; draw(); }
  });
  on(body, 'click', '[data-sid]', (e, t) => { if (!e.target.closest('[data-reason]')) cycle(t.dataset.sid); });
  on(body, 'keydown', '[data-sid]', (e, t) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycle(t.dataset.sid); } });
  on(body, 'click', '#btnSave', async (e, t) => {
    t.disabled = true;
    try {
      const b = writeBatch(db);
      let cP = 0; let cK = 0; let cT = 0;
      for (const st of students) {
        const r = rec.get(st.id);
        const had = existing.some((a) => a.studentId === st.id);
        if (r?.status) {
          b.set(ref('attendance', attId(date, session, st.id)), { date, session, studentId: st.id, status: r.status, reason: r.reason || '', updatedAt: serverTimestamp() });
          if (r.status === 'P') cP++; else if (r.status === 'K') cK++; else cT++;
        } else if (had) b.delete(ref('attendance', attId(date, session, st.id)));
      }
      const now = new Date();
      b.set(ref('attendanceSessions', `${date}_${session}`), { date, session, total: students.length, absentP: cP, absentK: cK, late: cT, takenAt: serverTimestamp(), takenAtText: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` });
      await b.commit();
      toast(`Đã lưu điểm danh ${SESSIONS[session].toLowerCase()} ${fmtDate(date)}.`);
      ctx.rerender();
    } catch (err) { showError(err, 'Chưa lưu được'); t.disabled = false; }
  });
}

/** Tổng hợp chuyên cần của một tháng (dùng cho Thống kê). */
export async function monthAttendance(mk) {
  const [a, b] = monthRange(mk);
  const [records, sessions] = await Promise.all([
    list('attendance', where('date', '>=', a), where('date', '<=', b)),
    list('attendanceSessions', where('date', '>=', a), where('date', '<=', b))
  ]);
  return { records, sessions };
}

async function viewStats(ctx, body) {
  const { query } = ctx;
  const mk = query.get('m') || monthOf(todayKey());
  const students = await getStudents();
  const { records, sessions } = await monthAttendance(mk);
  const warn = state.settings.absenceWarn || 3;
  const nSess = sessions.length;
  const rows = students.map((st) => {
    const mine = records.filter((r) => r.studentId === st.id);
    const P = mine.filter((r) => r.status === 'P').length; const K = mine.filter((r) => r.status === 'K').length; const T = mine.filter((r) => r.status === 'T').length;
    return { st, P, K, T, rate: nSess ? Math.round((1 - (P + K) / nSess) * 1000) / 10 : null, warn: P + K >= warn || K >= 2 };
  });
  const warned = rows.filter((r) => r.warn);
  const byDate = groupBy(sessions, (x) => x.date);
  const days = [...byDate.keys()].sort();
  const dayRate = days.map((d) => {
    const ss = byDate.get(d);
    const tot = ss.reduce((acc, x) => acc + (x.total || 0), 0);
    const abs = ss.reduce((acc, x) => acc + (x.absentP || 0) + (x.absentK || 0), 0);
    return tot ? Math.round((1 - abs / tot) * 1000) / 10 : null;
  });
  const totalSlots = sessions.reduce((acc, x) => acc + (x.total || 0), 0);
  const totalAbs = sessions.reduce((acc, x) => acc + (x.absentP || 0) + (x.absentK || 0), 0);
  setHTML(body, html`
    <div class="row-between" style="margin-bottom:12px">
      <div class="week-pick"><a class="icon-btn" href="#/diem-danh?tab=thong-ke&m=${addMonths(mk, -1)}" aria-label="Tháng trước">‹</a><span>${fmtMonth(mk)}</span><a class="icon-btn" href="#/diem-danh?tab=thong-ke&m=${addMonths(mk, 1)}" aria-label="Tháng sau">›</a></div>
      <button class="btn" id="btnCsv">⬇️ Xuất CSV tháng</button></div>
    <div class="stats" style="margin-bottom:14px">
      <div class="stat"><div class="stat-label">Số buổi đã điểm danh</div><div class="stat-value">${nSess}</div></div>
      <div class="stat"><div class="stat-label">Tỉ lệ chuyên cần</div><div class="stat-value">${totalSlots ? Math.round((1 - totalAbs / totalSlots) * 1000) / 10 + '%' : '—'}</div></div>
      <div class="stat"><div class="stat-label">Lượt vắng</div><div class="stat-value">${totalAbs}</div></div>
      <div class="stat"><div class="stat-label">Cần chú ý</div><div class="stat-value" style="color:var(--danger)">${warned.length}</div><div class="stat-sub">vắng ≥ ${warn} buổi hoặc không phép ≥ 2</div></div>
    </div>
    <div class="grid">
      ${warned.length ? html`<div class="card alert"><div class="card-head"><h3>⚠️ Cảnh báo vắng nhiều</h3></div><div class="list">${warned.map((r) => html`<a class="list-item clickable" href="#/hoc-sinh/${r.st.id}">${avatar(r.st.name, 'sm')}<div class="li-main"><div class="li-title">${r.st.name}</div><div class="li-sub">Có phép ${r.P} · Không phép ${r.K} · Trễ ${r.T}</div></div></a>`)}</div>
        <p class="small muted" style="margin-top:8px">Gợi ý: liên hệ phụ huynh qua Sổ liên lạc và ghi lại trong Nhật ký chủ nhiệm.</p></div>` : ''}
      <div class="card ${warned.length ? '' : 'span-2'}"><div class="card-head"><h3>📈 Tỉ lệ chuyên cần theo ngày</h3></div>
        ${days.length ? barChart({ labels: days.map(fmtDM), series: [{ name: 'Tỉ lệ có mặt', values: dayRate, color: 'var(--series-1)' }], unit: '%', showValues: days.length <= 12, height: 200 }) : emptyState('📅', 'Tháng này chưa có buổi điểm danh nào.')}</div>
      <div class="card span-2"><div class="card-head"><h3>📋 Bảng chuyên cần</h3></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Học sinh</th><th>Tổ</th><th class="num">Có phép</th><th class="num">Không phép</th><th class="num">Đi trễ</th><th class="num">Chuyên cần</th></tr></thead>
        <tbody>${rows.map((r) => html`<tr class="${r.warn ? 'warn-row' : ''}"><td>${r.st.name}</td><td>${groupName(r.st.group)}</td><td class="num">${r.P}</td><td class="num">${r.K}</td><td class="num">${r.T}</td><td class="num">${r.rate == null ? '—' : r.rate + '%'}</td></tr>`)}</tbody></table></div></div>
    </div>`);
  $('#btnCsv', body).onclick = () => {
    const header = ['STT', 'Họ và tên', 'Tổ', 'Vắng có phép', 'Vắng không phép', 'Đi trễ', 'Tỉ lệ chuyên cần (%)'];
    downloadFile(`chuyen-can-${mk}.csv`, toCSV([header, ...rows.map((r) => [r.st.order || '', r.st.name, groupName(r.st.group), r.P, r.K, r.T, r.rate ?? ''])]), 'text/csv;charset=utf-8');
  };
}

// ---------- Học sinh / phụ huynh xem chuyên cần ----------
async function viewMine(ctx) {
  const { el, user } = ctx;
  const recs = (await list('attendance', where('studentId', '==', user.studentId))).sort((a, b) => b.date.localeCompare(a.date));
  const mk = monthOf(todayKey());
  const thisMonth = recs.filter((r) => monthOf(r.date) === mk);
  const who = user.role === 'parent' ? 'Con' : 'Em';
  const byMonth = groupBy(recs, (r) => monthOf(r.date));
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>📅 Chuyên cần</h2><p>${who} chỉ thấy dữ liệu của ${user.role === 'parent' ? 'con mình' : 'chính em'}.</p></div>
      ${user.role === 'parent' ? html`<a class="btn btn-primary" href="#/xin-phep">📝 Gửi đơn xin phép</a>` : ''}</div>
    <div class="stats" style="margin-bottom:14px">
      <div class="stat"><div class="stat-label">📝 Vắng có phép (tháng này)</div><div class="stat-value">${thisMonth.filter((r) => r.status === 'P').length}</div></div>
      <div class="stat"><div class="stat-label">❌ Vắng không phép</div><div class="stat-value">${thisMonth.filter((r) => r.status === 'K').length}</div></div>
      <div class="stat"><div class="stat-label">⏰ Đi trễ</div><div class="stat-value">${thisMonth.filter((r) => r.status === 'T').length}</div></div>
    </div>
    ${recs.length ? [...byMonth.keys()].map((m) => html`<div class="card" style="margin-bottom:12px"><div class="card-head"><h3>${fmtMonth(m)}</h3></div>
      <div class="list">${byMonth.get(m).map((r) => html`<div class="list-item"><div class="li-main"><div class="li-title">${ATT[r.status]?.emoji} ${ATT[r.status]?.label}</div>
      <div class="li-sub">${weekdayName(r.date)}, ${fmtDate(r.date)} · ${SESSIONS[r.session] || ''}${r.reason ? ' · ' + r.reason : ''}</div></div></div>`)}</div></div>`)
      : html`<div class="card">${emptyState('🌟', `${who} chưa vắng buổi nào. Tuyệt vời!`)}</div>`}
  </div>`);
}
export { firstName, $$ };

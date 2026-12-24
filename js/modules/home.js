// 4.1 Trang chủ theo vai trò: GVCN, học sinh, phụ huynh.
import { where } from '../firebase.js';
import {
  html, setHTML, $, emptyState, avatar, todayKey, addDays, weekOf, parseKey, fmtDate, fmtDM, WEEKDAYS, fmtPoints, sum, firstName, timeAgo
} from './ui.js';
import { state, list, getStudents, groupName, groupList, weekLabel, currentWeek, ATT, SESSIONS, LETTER_TOPICS, EVENT_TYPES } from './store.js';
import { getBoard, rankGroups, medal } from './scoring.js';
import { getDuty, autoDuty } from './classinfo.js';
import { upcomingEvents, eventLine } from './calendar.js';
import { fetchAnnouncements, isUnread } from './announcements.js';
import { getTodayMood, moodPicker, bindMoodPicker, moodWeekChart, moodAlerts } from './wellbeing.js';
import { countdownBox } from './career.js';
import { firstTime, celebrate } from './fx.js';
import { SERIES } from './charts.js';

const greeting = () => { const h = new Date().getHours(); return h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'; };
/** Hình nổi trong khung chào, đổi theo buổi. */
const heroDeco = (own) => {
  const h = new Date().getHours();
  const e = own || (h < 11 ? ['☀️', '🌻', '📚'] : h < 14 ? ['🌤️', '🍀', '🎒'] : h < 18 ? ['🚀', '⭐', '📚'] : ['🌙', '✨', '📖']);
  return html`<span class="hero-deco" aria-hidden="true">${e.map((x) => html`<i>${x}</i>`)}</span>`;
};
const teacherCall = (s) => (/^(cô|thầy)(\s|$)/i.test(s.teacherName || '') ? s.teacherName : `cô ${s.teacherName || ''}`.trim());
const todayText = () => `${WEEKDAYS[new Date().getDay()]}, ${fmtDate(todayKey())}`;
const safe = (p, fallback) => p.catch((err) => { console.warn(err); return fallback; });

/** Sinh nhật trong 7 ngày tới (chỉ ngày/tháng). */
function birthdaysSoon(students, days = 7) {
  const out = [];
  for (let i = 0; i < days; i++) {
    const k = addDays(todayKey(), i); const md = k.slice(5);
    students.filter((s) => s.bday === md).forEach((s) => out.push({ s, k, today: i === 0 }));
  }
  return out;
}
const bdayCard = (arr) => html`<div class="card"><div class="card-head"><h3>🎂 Sinh nhật tuần này</h3><a class="small" href="#/lop-minh?tab=sinh-nhat">Xem tất cả</a></div>
  ${arr.length ? html`<div class="list">${arr.map((b) => html`<div class="list-item ${b.today ? 'unread' : ''}">${avatar(b.s.name, 'sm')}<div class="li-main"><div class="li-title">${b.s.name}</div>
  <div class="li-sub">${b.today ? `🎉 Hôm nay! Chúc mừng sinh nhật ${firstName(b.s.name)}!` : `${WEEKDAYS[parseKey(b.k).getDay()]} ${fmtDM(b.k)}`}</div></div></div>`)}</div>` : html`<p class="muted">Tuần này không có sinh nhật bạn nào.</p>`}</div>`;

function rankCard(board, myGroup, who) {
  const wk = currentWeek();
  const ranked = rankGroups(board.weeks || {}, [wk]);
  const maxAbs = Math.max(1, ...ranked.map((r) => Math.abs(r.points)));
  const all = groupList().map((g) => ranked.find((r) => r.group === g) || { group: g, points: 0 }).sort((a, b) => b.points - a.points);
  return html`<div class="card"><div class="card-head"><h3>🏅 Thi đua ${weekLabel(wk)}</h3><a class="small" href="#/thi-dua?tab=xep-hang">Chi tiết</a></div>
    ${ranked.length ? html`<div class="rank-list">${all.map((r, i) => html`<div class="rank-row ${r.group === myGroup ? 'me' : ''}"><span class="rank-medal">${medal(i)}</span>
      <div><b>${groupName(r.group)}</b>${r.group === myGroup ? html` <span class="chip chip-yellow">Tổ của ${who}</span>` : ''}<div class="rank-bar"><span style="width:${Math.max(4, (Math.abs(r.points) / maxAbs) * 100)}%;background:${SERIES[(r.group - 1) % SERIES.length]}"></span></div></div>
      <b class="num">${fmtPoints(r.points)}</b></div>`)}</div>` : html`<p class="muted">Tuần này chưa có điểm thi đua được duyệt.</p>`}</div>`;
}
async function dutyToday(students) {
  const wk = currentWeek();
  const duty = (await safe(getDuty(wk), null)) || autoDuty(wk, students);
  const wd = new Date().getDay();
  const ids = wd >= 1 && wd <= 6 ? duty.days?.[wd] || [] : [];
  return { duty, names: ids.map((id) => students.find((s) => s.id === id)).filter(Boolean), ids };
}
const dutyCard = (d, myId) => html`<div class="card"><div class="card-head"><h3>🧹 Trực nhật hôm nay</h3><a class="small" href="#/lop-minh">Cả tuần</a></div>
  <p class="small muted" style="margin:0 0 6px">${groupName(d.duty.group)} trực tuần này</p>
  ${d.names.length ? html`<div class="row" style="flex-wrap:wrap">${d.names.map((s) => html`<span class="chip ${s.id === myId ? 'chip-yellow' : 'chip-blue'}">${s.id === myId ? '⭐ Em' : s.name}</span>`)}</div>` : html`<p class="muted">Hôm nay không có lịch trực.</p>`}
  ${d.ids.includes(myId) ? html`<p class="note" style="margin-top:8px">Hôm nay đến lượt em trực nhật đó! 💪</p>` : ''}</div>`;
const eventsCard = (evs, title = '📅 Sắp diễn ra') => html`<div class="card"><div class="card-head"><h3>${title}</h3><a class="small" href="#/lich">Lịch tháng</a></div>
  ${evs.length ? html`<div class="list">${evs.slice(0, 5).map(eventLine)}</div>` : html`<p class="muted">Chưa có sự kiện nào sắp tới.</p>`}</div>`;
const annCard = (anns, user) => {
  const unread = anns.filter((a) => isUnread(a, user));
  const show = (unread.length ? unread : anns).slice(0, 3);
  return html`<div class="card"><div class="card-head"><h3>📢 Bảng tin ${unread.length ? html`<span class="badge" style="position:static">${unread.length} mới</span>` : ''}</h3><a class="small" href="#/bang-tin">Xem tất cả</a></div>
    ${show.length ? html`<div class="list">${show.map((a) => html`<a class="list-item clickable ${isUnread(a, user) ? 'unread' : ''}" href="#/bang-tin">${a.tag === 'khan' ? '🚨' : a.pinned ? '📌' : '📰'}<div class="li-main"><div class="li-title">${a.title}</div><div class="li-sub">${timeAgo(a.createdAt)}</div></div></a>`)}</div>` : html`<p class="muted">Chưa có thông báo.</p>`}</div>`;
};

export async function render(ctx) {
  if (ctx.role === 'admin') return renderAdmin(ctx);
  if (ctx.role === 'parent') return renderParent(ctx);
  return renderStudent(ctx);
}

// ---------- GVCN ----------
async function renderAdmin(ctx) {
  const { el } = ctx;
  const s = state.settings;
  const t = todayKey();
  const [students, board, absToday, letters, pendingScores, sugg, leaves, evs, moods] = await Promise.all([
    getStudents(true), safe(getBoard(), { weeks: {} }),
    safe(list('attendance', where('date', '==', t)), []),
    safe(list('letters', where('teacherUnread', '==', true)), []),
    safe(list('scores', where('status', '==', 'pending')), []),
    safe(list('suggestions', where('status', '==', 'new')), []),
    safe(list('leaveRequests', where('status', '==', 'pending')), []),
    safe(upcomingEvents(14), []),
    safe(list('moods', where('date', '>=', addDays(t, -13))), [])
  ]);
  const flagged = letters.filter((l) => l.flagged);
  const alerts = moodAlerts(moods, students);
  const todayMoods = moods.filter((m) => m.date === t);
  const duty = await dutyToday(students);
  const bdays = birthdaysSoon(students);
  if (!students.length) {
    setHTML(el, html`<div class="page"><div class="hero hero-home">${heroDeco()}<h2>👋 ${greeting()}, ${teacherCall(s)}!</h2><p>Chào mừng cô đến với Góc chủ nhiệm lớp ${s.className}.</p></div>
      <div class="card warm" style="margin-top:14px"><h3>🚀 Bắt đầu trong 3 bước</h3><ol class="steps">
        <li><b>Cài đặt lớp</b>: tên trường, năm học, số tổ, ngày thi vào 10. <a href="#/cai-dat">Mở Cài đặt</a></li>
        <li><b>Nhập danh sách học sinh</b> (thêm tay hoặc nhập CSV) – hoặc <b>tạo dữ liệu mẫu</b> để dùng thử. <a href="#/du-lieu">Mở Dữ liệu</a></li>
        <li><b>Cấp tài khoản</b> cho học sinh và phụ huynh, in phiếu đăng nhập. <a href="#/tai-khoan">Mở Tài khoản</a></li></ol></div></div>`);
    return;
  }
  const absList = absToday.filter((a) => a.status === 'P' || a.status === 'K');
  const late = absToday.filter((a) => a.status === 'T');
  setHTML(el, html`<div class="page">
    <div class="hero hero-home">${heroDeco()}<h2>👋 ${greeting()}, ${teacherCall(s)}!</h2><p>${todayText()} · Lớp ${s.className} · ${students.length} học sinh</p>
      <div class="row" style="margin-top:12px;flex-wrap:wrap"><a class="btn btn-accent" href="#/diem-danh">✅ Điểm danh</a><a class="btn btn-light" href="#/thi-dua">⭐ Chấm thi đua</a><a class="btn btn-light" href="#/bang-tin">📢 Đăng tin</a><a class="btn btn-light" href="#/so-lien-lac">📒 Sổ liên lạc</a></div></div>

    ${flagged.length ? html`<a class="card alert pv-hide" href="#/khi-em-can" style="display:block;margin-top:14px;text-decoration:none;color:inherit"><h3 style="margin:0">🚩 ${flagged.length} thư “Khi em cần” cần ưu tiên</h3>
      <p class="small" style="margin:4px 0 0">Có thư được đánh dấu khẩn hoặc chứa từ khóa đáng lo. Cô vui lòng đọc ngay.</p></a>` : ''}

    <div class="stats" style="margin:14px 0">
      <a class="stat clickable" href="#/diem-danh"><span class="stat-emoji">🙋</span><div class="stat-label">Vắng hôm nay</div><div class="stat-value">${absList.length}</div><div class="stat-sub">${late.length ? `${late.length} đi trễ` : absToday.length ? 'đã điểm danh' : 'chưa điểm danh'}</div></a>
      <a class="stat clickable pv-hide" href="#/khi-em-can"><span class="stat-emoji">💌</span><div class="stat-label">Thư chưa đọc</div><div class="stat-value">${letters.length}</div></a>
      <a class="stat clickable" href="#/thi-dua?tab=duyet"><span class="stat-emoji">⏳</span><div class="stat-label">Điểm chờ duyệt</div><div class="stat-value">${pendingScores.length}</div></a>
      <a class="stat clickable pv-hide" href="#/gop-y"><span class="stat-emoji">💡</span><div class="stat-label">Góp ý chưa trả lời</div><div class="stat-value">${sugg.length}</div></a>
      <a class="stat clickable pv-hide" href="#/xin-phep"><span class="stat-emoji">📝</span><div class="stat-label">Đơn xin phép chờ</div><div class="stat-value">${leaves.length}</div></a>
    </div>

    <div class="grid colorful" style="align-items:start">
      ${absList.length ? html`<div class="card pv-hide"><div class="card-head"><h3>🙋 Vắng hôm nay</h3></div><div class="list">${absList.map((a) => { const st = students.find((x) => x.id === a.studentId); return html`<div class="list-item">${avatar(st?.name || '?', 'sm')}<div class="li-main"><div class="li-title">${st?.name || '(đã xóa)'}</div><div class="li-sub">${ATT[a.status].emoji} ${ATT[a.status].label} · ${SESSIONS[a.session] || ''}${a.reason ? ' · ' + a.reason : ''}</div></div></div>`; })}</div></div>` : ''}
      ${alerts.length ? html`<div class="card alert pv-hide"><div class="card-head"><h3>💛 Cần quan tâm</h3></div><p class="small muted" style="margin-top:0">Các em chọn “buồn/lo lắng” ${s.moodAlertDays || 3} ngày liền trở lên.</p>
        <div class="list">${alerts.map((a) => html`<a class="list-item clickable" href="#/hoc-sinh/${a.student.id}">${avatar(a.student.name, 'sm')}<div class="li-main"><div class="li-title">${a.student.name}</div><div class="li-sub">${a.streak} ngày liền${a.last?.note ? ` · “${a.last.note}”` : ''}</div></div></a>`)}</div>
        <p class="small" style="margin-bottom:0">Gợi ý: trò chuyện riêng nhẹ nhàng, ghi lại trong Nhật ký chủ nhiệm.</p></div>` : ''}
      ${rankCard(board, null, '')}
      <div class="card pv-hide"><div class="card-head"><h3>🌡️ Nhiệt kế cảm xúc tuần này</h3><a class="small" href="#/tam-li">Chi tiết</a></div>
        <p class="small muted" style="margin-top:0">Hôm nay ${todayMoods.length}/${students.length} em đã chia sẻ cảm xúc.</p>
        ${moodWeekChart(moods.filter((m) => m.date >= currentWeek()), currentWeek(), { height: 180, table: false })}</div>
      ${dutyCard(duty, null)}
      ${bdayCard(bdays)}
      ${eventsCard(evs)}
      <div class="card"><div class="card-head"><h3>⏳ Đếm ngược thi vào 10</h3><a class="small" href="#/cai-dat">Sửa ngày thi</a></div>${countdownBox(s)}</div>
      ${letters.length ? html`<div class="card pv-hide"><div class="card-head"><h3>💌 Thư mới</h3><a class="small" href="#/khi-em-can">Mở hộp thư</a></div>
        <div class="list">${letters.sort((a, b) => (b.flagged === true) - (a.flagged === true)).slice(0, 4).map((l) => html`<a class="list-item clickable ${l.flagged ? 'urgent' : ''}" href="#/khi-em-can/${l.id}">${l.flagged ? '🚩' : '✉️'}<div class="li-main"><div class="li-title">${l.mode === 'anon' ? 'Ẩn danh' : l.name || 'Học sinh'} · ${LETTER_TOPICS[l.topic] || ''}</div><div class="li-sub">${timeAgo(l.lastAt)}</div></div></a>`)}</div></div>` : ''}
    </div></div>`);
}

// ---------- Học sinh ----------
async function renderStudent(ctx) {
  const { el, user } = ctx;
  const s = state.settings;
  const [students, board, mood, anns, evs, myScores] = await Promise.all([
    getStudents(), safe(getBoard(), { weeks: {} }), safe(getTodayMood(user), null), safe(fetchAnnouncements(user), []), safe(upcomingEvents(14), []),
    safe(list('scores', where('studentId', '==', user.studentId)), [])
  ]);
  const me = students.find((x) => x.id === user.studentId);
  const duty = await dutyToday(students);
  const wk = currentWeek();
  const weekScores = myScores.filter((e) => e.week === wk && e.status === 'approved');
  const isOfficer = !!user.officer;
  const myBday = !!me?.bday && me.bday === todayKey().slice(5);
  const ranked = rankGroups(board.weeks || {}, [wk]);
  const leading = !!me && ranked[0]?.points > 0 && ranked.find((r) => r.group === Number(me.group))?.points === ranked[0].points;
  setHTML(el, html`<div class="page">
    <div class="hero hero-home">${heroDeco(myBday ? ['🎂', '🎉', '🎁'] : null)}<h2>${myBday ? `🎂 Chúc mừng sinh nhật, ${firstName(user.displayName)}!` : `👋 ${greeting()}, ${firstName(user.displayName)}!`}</h2><p>${todayText()} · ${me ? groupName(me.group) : ''}</p>
      ${leading ? html`<span class="hero-pill">🔥 ${groupName(me.group)} đang dẫn đầu tuần này!</span>` : ''}
      ${isOfficer ? html`<div style="margin-top:12px"><a class="btn btn-accent" href="#/thi-dua?tab=nhap">✍️ ${user.officer === 'to_truong' && me ? `Nhập điểm ${groupName(me.group)}` : 'Nhập điểm thi đua'}</a></div>` : ''}
      <p style="margin-top:10px;font-weight:600">Hôm nay em thấy thế nào?</p><div id="moodBox">${moodPicker(mood)}</div></div>
    <div class="grid colorful" style="margin-top:14px;align-items:start">
      ${annCard(anns, user)}
      ${rankCard(board, me?.group, 'em')}
      <div class="card pv-hide"><div class="card-head"><h3>⭐ Điểm của em tuần này</h3><a class="small" href="#/thi-dua?tab=cua-em">Chi tiết</a></div>
        <div class="stats"><div class="stat"><div class="stat-label">Cộng</div><div class="stat-value pts-plus">${fmtPoints(sum(weekScores.filter((e) => e.points > 0), (e) => e.points))}</div></div>
        <div class="stat"><div class="stat-label">Trừ</div><div class="stat-value pts-minus">${fmtPoints(sum(weekScores.filter((e) => e.points < 0), (e) => e.points))}</div></div></div></div>
      ${dutyCard(duty, user.studentId)}
      <div class="card"><div class="card-head"><h3>⏳ Đếm ngược thi vào 10</h3><a class="small" href="#/huong-nghiep?tab=ke-hoach">Kế hoạch ôn tập</a></div>${countdownBox(s)}</div>
      ${eventsCard(evs)}
      ${bdayCard(birthdaysSoon(students))}
      <div class="card warm"><h3>💛 Góc của em</h3><div class="quick-links">
        <a class="quick" href="#/khi-em-can"><span>💌</span>Khi em cần</a><a class="quick" href="#/tam-li?tab=hit-tho"><span>🫧</span>Hít thở 4-4-4-4</a>
        <a class="quick" href="#/huong-nghiep"><span>🧭</span>Hướng nghiệp</a><a class="quick" href="#/guong-tot"><span>🌟</span>Gương tốt</a>
        <a class="quick" href="#/gop-y"><span>💡</span>Góp ý</a><a class="quick" href="#/anh"><span>🖼️</span>Ảnh lớp</a></div></div>
    </div></div>`);
  bindMoodPicker($('#moodBox', el), user);
  // Ăn mừng một lần mỗi ngày sinh nhật / mỗi tuần dẫn đầu; hôm nào em đang buồn thì thôi.
  const reason = myBday ? `bday:${user.uid}:${todayKey()}` : leading ? `lead:${user.uid}:${wk}` : '';
  if (reason && ctx.alive() && !(mood?.mood <= 2) && firstTime(reason)) ctx.cleanup(celebrate());
}

// ---------- Phụ huynh ----------
async function renderParent(ctx) {
  const { el, user } = ctx;
  const s = state.settings;
  const sid = user.studentId;
  const wk = currentWeek();
  const [students, board, anns, evs, att, scores, notes, leaves] = await Promise.all([
    getStudents(), safe(getBoard(), { weeks: {} }), safe(fetchAnnouncements(user), []), safe(upcomingEvents(45), []),
    safe(list('attendance', where('studentId', '==', sid)), []),
    safe(list('scores', where('studentId', '==', sid)), []),
    safe(list('contactBook', where('studentId', '==', sid)), []),
    safe(list('leaveRequests', where('studentId', '==', sid)), [])
  ]);
  const child = students.find((x) => x.id === sid);
  const childName = child?.name || 'con';
  const weekAtt = att.filter((a) => a.date >= wk && a.date <= addDays(wk, 6));
  const weekScores = scores.filter((e) => e.week === wk && e.status === 'approved');
  const latestNote = notes.sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
  const meetings = evs.filter((e) => e.type === 'hop_ph');
  const pendingLeaves = leaves.filter((l) => l.status === 'pending');
  setHTML(el, html`<div class="page">
    <div class="hero hero-home">${heroDeco()}<h2>👋 Kính chào phụ huynh em ${childName}</h2><p>${todayText()} · Lớp ${s.className}${child ? ' · ' + groupName(child.group) : ''}</p>
      <div class="row" style="margin-top:12px;flex-wrap:wrap"><a class="btn btn-accent" href="#/xin-phep">📝 Xin phép cho con nghỉ</a><a class="btn btn-light" href="#/so-lien-lac">📒 Sổ liên lạc</a></div></div>
    ${meetings.length ? html`<div class="card warm" style="margin-top:14px"><h3>👪 Lịch họp phụ huynh</h3><div class="list">${meetings.map(eventLine)}</div></div>` : ''}
    <h3 style="margin:16px 0 8px">📋 Tóm tắt tuần này của con <small class="muted">(${weekLabel(wk)})</small></h3>
    <div class="stats">
      <a class="stat clickable" href="#/chuyen-can"><span class="stat-emoji">📅</span><div class="stat-label">Vắng</div><div class="stat-value">${weekAtt.filter((a) => a.status !== 'T').length}</div><div class="stat-sub">${weekAtt.filter((a) => a.status === 'T').length} lần đi trễ</div></a>
      <a class="stat clickable" href="#/thi-dua?tab=cua-em"><span class="stat-emoji">⭐</span><div class="stat-label">Điểm thi đua</div><div class="stat-value">${fmtPoints(sum(weekScores, (e) => e.points))}</div><div class="stat-sub">${weekScores.length} ghi nhận</div></a>
      <a class="stat clickable" href="#/bang-tin"><span class="stat-emoji">📢</span><div class="stat-label">Thông báo chưa đọc</div><div class="stat-value">${anns.filter((a) => isUnread(a, user)).length}</div></a>
      <a class="stat clickable" href="#/xin-phep"><span class="stat-emoji">📝</span><div class="stat-label">Đơn đang chờ duyệt</div><div class="stat-value">${pendingLeaves.length}</div></a>
    </div>
    <div class="grid colorful" style="margin-top:14px;align-items:start">
      ${weekAtt.length ? html`<div class="card"><h3>📅 Chuyên cần tuần này</h3><div class="list">${weekAtt.sort((a, b) => a.date.localeCompare(b.date)).map((a) => html`<div class="list-item"><div class="li-main"><div class="li-title">${ATT[a.status]?.emoji} ${ATT[a.status]?.label}</div><div class="li-sub">${fmtDate(a.date)} · ${SESSIONS[a.session] || ''}${a.reason ? ' · ' + a.reason : ''}</div></div></div>`)}</div></div>` : ''}
      <div class="card"><div class="card-head"><h3>📒 Nhận xét mới nhất</h3><a class="small" href="#/so-lien-lac">Sổ liên lạc</a></div>
        ${latestNote ? html`<p class="small muted" style="margin:0">${fmtDate(latestNote.date)}</p><b>${latestNote.title}</b><p style="white-space:pre-wrap">${latestNote.content}</p>${latestNote.parentReply ? '' : html`<a class="btn btn-sm" href="#/so-lien-lac">↩️ Phản hồi cô</a>`}` : html`<p class="muted">Chưa có nhận xét.</p>`}</div>
      ${annCard(anns, user)}
      ${rankCard(board, child?.group, 'con')}
      ${eventsCard(evs.filter((e) => e.date <= addDays(todayKey(), 14)))}
      <div class="card"><div class="card-head"><h3>⏳ Đếm ngược thi vào 10</h3><a class="small" href="#/huong-nghiep">Hướng nghiệp của con</a></div>${countdownBox(s)}</div>
    </div></div>`);
}
export { EVENT_TYPES, weekOf };

// 4.1 Trang chủ theo vai trò: GVCN, học sinh.
import { where } from '../firebase.js';
import {
  html, setHTML, $, avatar, todayKey, addDays, weekOf, parseKey, fmtDate, fmtDM, WEEKDAYS, fmtPoints, sum, firstName, timeAgo
} from './ui.js';
import { state, list, getStudents, groupName, groupList, weekLabel, currentWeek, LETTER_TOPICS, EVENT_TYPES } from './store.js';
import { getBoard, rankGroups, medal } from './scoring.js';
import { getDuty, autoDuty } from './classinfo.js';
import { upcomingEvents, eventLine } from './calendar.js';
import { fetchAnnouncements, isUnread } from './announcements.js';
import { getTodayMood, moodPicker, bindMoodPicker, moodWeekChart, moodAlerts } from './wellbeing.js';
import { countdownBox, countdown } from './career.js';
import { careStrip } from './care-tools.js';
import { CAREERS, DAYS } from './careers-data.js';
import { SCENES, TOOLS } from './care-data.js';
import { firstTime, celebrate } from './fx.js';
import { SERIES } from './charts.js';
import { yard, bindYard, setChin, chinFor, groupColor } from './san-truong.js';
import { sticker } from './nhan-dan.js';
import { cover, bindCover } from './bia.js';
import { greeting, teacherCall, greetInfo, afterGreeting } from './chao.js';

const todayText = () => `${WEEKDAYS[new Date().getDay()]}, ${fmtDate(todayKey())}`;
const safe = (p, fallback) => p.catch((err) => { console.warn(err); return fallback; });

const head = (id, text) => html`<h3>${sticker(id, { size: 44 })}<span>${text}</span></h3>`;
/** Mỗi tổ một con diều; độ cao theo điểm đã duyệt trong tuần. */
const kitesOf = (board) => {
  const ranked = rankGroups(board.weeks || {}, [currentWeek()]);
  return groupList().map((g) => ({ label: g, name: groupName(g), points: ranked.find((r) => r.group === g)?.points || 0, color: groupColor(g), href: '#/thi-dua?tab=xep-hang' }));
};
/** Sinh nhật trong 7 ngày tới (chỉ ngày/tháng). */
function birthdaysSoon(students, days = 7) {
  const out = [];
  for (let i = 0; i < days; i++) {
    const k = addDays(todayKey(), i); const md = k.slice(5);
    students.filter((s) => s.bday === md).forEach((s) => out.push({ s, k, today: i === 0 }));
  }
  return out;
}
const bdayCard = (arr) => html`<div class="card"><div class="card-head">${head('sinh-nhat', 'Sinh nhật tuần này')}<a class="small" href="#/lop-minh?tab=sinh-nhat">Xem tất cả</a></div>
  ${arr.length ? html`<div class="list">${arr.map((b) => html`<div class="list-item ${b.today ? 'unread' : ''}">${avatar(b.s.name, 'sm')}<div class="li-main"><div class="li-title">${b.s.name}</div>
  <div class="li-sub">${b.today ? `🎉 Hôm nay! Chúc mừng sinh nhật ${firstName(b.s.name)}!` : `${WEEKDAYS[parseKey(b.k).getDay()]} ${fmtDM(b.k)}`}</div></div></div>`)}</div>` : html`<p class="muted">Tuần này không có sinh nhật bạn nào.</p>`}</div>`;

function rankCard(board, myGroup) {
  const wk = currentWeek();
  const ranked = rankGroups(board.weeks || {}, [wk]);
  const maxAbs = Math.max(1, ...ranked.map((r) => Math.abs(r.points)));
  const all = groupList().map((g) => ranked.find((r) => r.group === g) || { group: g, points: 0 }).sort((a, b) => b.points - a.points);
  return html`<div class="card"><div class="card-head">${head('/vinh-danh', `Thi đua ${weekLabel(wk)}`)}<a class="small" href="#/thi-dua?tab=xep-hang">Chi tiết</a></div>
    ${ranked.length ? html`<div class="rank-list">${all.map((r, i) => html`<div class="rank-row ${r.group === myGroup ? 'me' : ''}"><span class="rank-medal">${medal(i)}</span>
      <div><b>${groupName(r.group)}</b>${r.group === myGroup ? html` <span class="chip chip-yellow">Tổ của em</span>` : ''}<div class="rank-bar"><span style="width:${Math.max(4, (Math.abs(r.points) / maxAbs) * 100)}%;background:${SERIES[(r.group - 1) % SERIES.length]}"></span></div></div>
      <b class="num">${fmtPoints(r.points)}</b></div>`)}</div>` : html`<p class="muted">Tuần này chưa có điểm thi đua được duyệt. Diều các tổ đang chờ gió.</p>`}</div>`;
}
async function dutyToday(students) {
  const wk = currentWeek();
  const duty = (await safe(getDuty(wk), null)) || autoDuty(wk, students);
  const wd = new Date().getDay();
  const ids = wd >= 1 && wd <= 6 ? duty.days?.[wd] || [] : [];
  return { duty, names: ids.map((id) => students.find((s) => s.id === id)).filter(Boolean), ids };
}
const dutyCard = (d, myId) => html`<div class="card"><div class="card-head">${head('truc-nhat', 'Trực nhật hôm nay')}<a class="small" href="#/lop-minh">Cả tuần</a></div>
  <p class="small muted" style="margin:0 0 6px">${groupName(d.duty.group)} trực tuần này</p>
  ${d.names.length ? html`<div class="row" style="flex-wrap:wrap">${d.names.map((s) => html`<span class="chip ${s.id === myId ? 'chip-yellow' : 'chip-blue'}">${s.id === myId ? '⭐ Em' : s.name}</span>`)}</div>` : html`<p class="muted">Hôm nay không có lịch trực.</p>`}
  ${d.ids.includes(myId) ? html`<p class="note" style="margin-top:8px">Hôm nay đến lượt em trực nhật đó! 💪</p>` : ''}</div>`;
const eventsCard = (evs, title = 'Sắp diễn ra') => html`<div class="card"><div class="card-head">${head('/lich', title)}<a class="small" href="#/lich">Lịch tháng</a></div>
  ${evs.length ? html`<div class="list">${evs.slice(0, 5).map(eventLine)}</div>` : html`<p class="muted">Chưa có sự kiện nào sắp tới.</p>`}</div>`;
const annCard = (anns, user) => {
  const unread = anns.filter((a) => isUnread(a, user));
  const show = (unread.length ? unread : anns).slice(0, 3);
  return html`<div class="card"><div class="card-head">${head('/bang-tin', html`Bảng tin ${unread.length ? html`<span class="badge" style="position:static">${unread.length} mới</span>` : ''}`)}<a class="small" href="#/bang-tin">Xem tất cả</a></div>
    ${show.length ? html`<div class="list">${show.map((a) => html`<a class="list-item clickable ${isUnread(a, user) ? 'unread' : ''}" href="#/bang-tin">${a.tag === 'khan' ? '🚨' : a.pinned ? '📌' : '📰'}<div class="li-main"><div class="li-title">${a.title}</div><div class="li-sub">${timeAgo(a.createdAt)}</div></div></a>`)}</div>` : html`<p class="muted">Chưa có thông báo.</p>`}</div>`;
};

export async function render(ctx) {
  if (ctx.role === 'admin') return renderAdmin(ctx);
  return renderStudent(ctx);
}

/** Mỗi ngày một gợi ý nhỏ, cả lớp cùng thấy một nội dung nên dễ trò chuyện với nhau. */
function todayCard() {
  const n = Math.round(parseKey(todayKey()).getTime() / 86400000); const at = (arr) => arr[Math.floor(n / 5) % arr.length];
  const job = CAREERS[(Math.floor(n / 5) * 7) % CAREERS.length]; const sc = at(SCENES); const day = at(DAYS); const [tid, tool] = at(Object.entries(TOOLS));
  const x = [
    { e: job.emoji, k: 'Nghề của ngày', t: job.name, d: job.tryIt, h: `#/huong-nghiep?tab=the-nghe&nghe=${job.id}`, b: 'Xem thẻ nghề' },
    { e: sc.emoji, k: 'Nếu là em…', t: sc.title, d: 'Em sẽ xử lí thế nào?', h: `#/tam-li?tab=neu-la-em&th=${sc.id}`, b: 'Thử chọn' },
    { e: tool.emoji, k: `Sạc pin ${tool.time}`, t: tool.name, d: tool.desc, h: tool.href || `#/tam-li?tab=tram-sac&ct=${tid}`, b: 'Thử ngay' },
    { e: '🎬', k: 'Sống thử một nghề', t: day.title, d: 'Ba cảnh, ba quyết định, khoảng 3 phút.', h: `#/huong-nghiep?tab=mot-ngay&nghe=${day.id}`, b: 'Bắt đầu' },
    { e: '🎒', k: 'Lên lớp 10', t: 'Em chọn môn nào?', d: 'Trắc nghiệm 4 phút, rồi thử ghép tổ hợp xem ngành nào mở ra.', h: '#/huong-nghiep?tab=chon-mon', b: 'Vào xem' }
  ][n % 5];
  return html`<div class="card"><div class="card-head">${head('/huong-nghiep', 'Khám phá hôm nay')}</div><div class="next-step" style="margin-top:0"><span class="ns-emoji" aria-hidden="true">${x.e}</span><div class="grow"><small class="muted">${x.k}</small><h3>${x.t}</h3><p class="small muted" style="margin:2px 0 0">${x.d}</p></div></div><a class="btn btn-primary btn-block" href="${x.h}" style="margin-top:12px">${x.b} →</a></div>`;
}

// ---------- GVCN ----------
async function renderAdmin(ctx) {
  const { el } = ctx;
  const s = state.settings;
  const t = todayKey();
  const [students, board, letters, pendingScores, sugg, evs, moods] = await Promise.all([
    getStudents(true), safe(getBoard(), { weeks: {} }),
    safe(list('letters', where('teacherUnread', '==', true)), []),
    safe(list('scores', where('status', '==', 'pending')), []),
    safe(list('suggestions', where('status', '==', 'new')), []),
    safe(upcomingEvents(14), []),
    safe(list('moods', where('date', '>=', addDays(t, -13))), [])
  ]);
  const flagged = letters.filter((l) => l.flagged);
  const alerts = moodAlerts(moods, students);
  const todayMoods = moods.filter((m) => m.date === t);
  const duty = await dutyToday(students);
  const bdays = birthdaysSoon(students);
  if (!students.length) {
    setHTML(el, html`${cover(s)}${yard({ head: html`<h2>${greeting()}, ${teacherCall(s)}!</h2><p>Chào mừng cô đến với Góc chủ nhiệm lớp ${s.className}.</p>`, kites: kitesOf(board), className: s.className, look: 'chao', say: 'Em là Chín, linh vật của lớp. Cô làm ba bước bên dưới là sân trường đông vui ngay ạ!' })}<div class="page">
      <div class="card warm"><h3>🚀 Bắt đầu trong 3 bước</h3><ol class="steps">
        <li><b>Cài đặt lớp</b>: tên trường, năm học, số tổ, ngày thi vào 10. <a href="#/cai-dat">Mở Cài đặt</a></li>
        <li><b>Nhập danh sách học sinh</b> (thêm tay hoặc nhập CSV) – hoặc <b>tạo dữ liệu mẫu</b> để dùng thử. <a href="#/du-lieu">Mở Dữ liệu</a></li>
        <li><b>Cấp tài khoản</b> cho học sinh, in phiếu đăng nhập. <a href="#/tai-khoan">Mở Tài khoản</a></li></ol></div></div>`);
    bindYard(el); bindCover(ctx); return;
  }
  setHTML(el, html`${cover(s)}${yard({ head: html`<h2>${greeting()}, ${teacherCall(s)}!</h2><p>${todayText()}, lớp ${s.className} có ${students.length} học sinh</p>`, kites: kitesOf(board), days: countdown(s.examDate), className: s.className, look: 'chao',
    ground: html`<div class="ys-acts"><a class="btn btn-accent" href="#/thi-dua">Chấm thi đua</a><a class="btn btn-light" href="#/bang-tin">Đăng tin</a><a class="btn btn-light" href="#/khi-em-can">Đọc thư</a></div>` })}<div class="page">

    ${flagged.length ? html`<a class="card alert pv-hide" href="#/khi-em-can" style="display:block;text-decoration:none;color:inherit"><h3 style="margin:0">🚩 ${flagged.length} thư “Khi em cần” cần ưu tiên</h3>
      <p class="small" style="margin:4px 0 0">Có thư được đánh dấu khẩn hoặc chứa từ khóa đáng lo. Cô vui lòng đọc ngay.</p></a>` : ''}

    <div class="stats" style="margin:14px 0">
      <a class="stat clickable pv-hide" href="#/khi-em-can"><span class="stat-emoji">${sticker('/khi-em-can', { size: 48 })}</span><div class="stat-label">Thư chưa đọc</div><div class="stat-value">${letters.length}</div></a>
      <a class="stat clickable" href="#/thi-dua?tab=duyet"><span class="stat-emoji">${sticker('dong-ho', { size: 48 })}</span><div class="stat-label">Điểm chờ duyệt</div><div class="stat-value">${pendingScores.length}</div></a>
      <a class="stat clickable pv-hide" href="#/gop-y"><span class="stat-emoji">${sticker('/gop-y', { size: 48 })}</span><div class="stat-label">Góp ý chưa trả lời</div><div class="stat-value">${sugg.length}</div></a>
    </div>

    <div class="grid colorful" style="align-items:start">
      ${alerts.length ? html`<div class="card alert pv-hide"><div class="card-head"><h3>💛 Cần quan tâm</h3></div><p class="small muted" style="margin-top:0">Các em chọn “buồn/lo lắng” ${s.moodAlertDays || 3} ngày liền trở lên.</p>
        <div class="list">${alerts.map((a) => html`<a class="list-item clickable" href="#/hoc-sinh/${a.student.id}">${avatar(a.student.name, 'sm')}<div class="li-main"><div class="li-title">${a.student.name}</div><div class="li-sub">${a.streak} ngày liền${a.last?.note ? ` · “${a.last.note}”` : ''}</div></div></a>`)}</div>
        <p class="small" style="margin-bottom:0">Gợi ý: trò chuyện riêng nhẹ nhàng, ghi lại trong Nhật ký chủ nhiệm.</p></div>` : ''}
      ${rankCard(board, null)}
      <div class="card pv-hide"><div class="card-head">${head('/tam-li', 'Nhiệt kế cảm xúc tuần này')}<a class="small" href="#/tam-li">Chi tiết</a></div>
        <p class="small muted" style="margin-top:0">Hôm nay ${todayMoods.length}/${students.length} em đã chia sẻ cảm xúc.</p>
        ${moodWeekChart(moods.filter((m) => m.date >= currentWeek()), currentWeek(), { height: 180, table: false })}</div>
      ${dutyCard(duty, null)}
      ${bdayCard(bdays)}
      ${eventsCard(evs)}
      <div class="card"><div class="card-head">${head('dong-ho', 'Đếm ngược thi vào 10')}<a class="small" href="#/cai-dat">Sửa ngày thi</a></div>${countdownBox(s)}</div>
      ${letters.length ? html`<div class="card pv-hide"><div class="card-head">${head('/khi-em-can', 'Thư mới')}<a class="small" href="#/khi-em-can">Mở hộp thư</a></div>
        <div class="list">${letters.sort((a, b) => (b.flagged === true) - (a.flagged === true)).slice(0, 4).map((l) => html`<a class="list-item clickable ${l.flagged ? 'urgent' : ''}" href="#/khi-em-can/${l.id}">${l.flagged ? '🚩' : '✉️'}<div class="li-main"><div class="li-title">${l.mode === 'anon' ? 'Ẩn danh' : l.name || 'Học sinh'} · ${LETTER_TOPICS[l.topic] || ''}</div><div class="li-sub">${timeAgo(l.lastAt)}</div></div></a>`)}</div></div>` : ''}
    </div></div>`);
  bindYard(el); bindCover(ctx);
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
  const soon = evs.find((e) => e.date <= addDays(todayKey(), 1)); const unread = anns.filter((a) => isUnread(a, user)).length;
  greetInfo({ birthday: myBday, items: [duty.ids.includes(user.studentId) && ['truc-nhat', 'Hôm nay cậu trực nhật'], soon && ['/lich', `${soon.date === todayKey() ? 'Hôm nay' : 'Ngày mai'}: ${soon.title}`],
    leading && ['/thi-dua', `${groupName(me.group)} đang dẫn đầu tuần này`], unread && ['/bang-tin', `${unread} tin mới trên bảng tin`]].filter(Boolean) });
  const kites = kitesOf(board); const mine = me ? groupList().indexOf(Number(me.group)) : -1;
  const [look, line] = chinFor(mood?.mood) || ['chao', firstTime(`chin:${user.uid}`) ? 'Chào cậu, tớ là Chín! Hôm nay cậu thấy thế nào?' : 'Hôm nay cậu thấy thế nào?'];
  const say = myBday ? 'Chúc mừng sinh nhật! Hôm nay cậu thấy thế nào?' : !mood && duty.ids.includes(user.studentId) ? 'Hôm nay cậu trực nhật đó. Mà cậu thấy thế nào?' : line;
  setHTML(el, html`${cover(s)}${yard({ kites, mine, days: countdown(s.examDate), className: s.className, look: myBday ? 5 : look, hat: myBday, say,
    head: html`<h2>${myBday ? 'Chúc mừng sinh nhật' : greeting()}, ${firstName(user.displayName)}!</h2><p>${todayText()}</p>${leading ? html`<span class="ys-pill">${groupName(me.group)} đang bay cao nhất tuần này!</span>` : ''}`,
    ground: html`<div id="moodBox">${moodPicker(mood)}</div>` })}<div class="page"><div id="moodCare">${careStrip(mood?.mood)}</div>
    ${isOfficer ? html`<a class="btn btn-accent btn-block btn-lg" style="margin-bottom:16px" href="#/thi-dua?tab=nhap">${user.officer === 'to_truong' && me ? `Nhập điểm ${groupName(me.group)}` : 'Nhập điểm thi đua'}</a>` : ''}
    <div class="grid colorful" style="align-items:start">
      ${annCard(anns, user)}
      ${rankCard(board, me?.group)}
      <div class="card pv-hide"><div class="card-head">${head('/thi-dua', 'Điểm của em tuần này')}<a class="small" href="#/thi-dua?tab=cua-em">Chi tiết</a></div>
        <div class="stats"><div class="stat"><div class="stat-label">Cộng</div><div class="stat-value pts-plus">${fmtPoints(sum(weekScores.filter((e) => e.points > 0), (e) => e.points))}</div></div>
        <div class="stat"><div class="stat-label">Trừ</div><div class="stat-value pts-minus">${fmtPoints(sum(weekScores.filter((e) => e.points < 0), (e) => e.points))}</div></div></div></div>
      ${todayCard()}
      ${dutyCard(duty, user.studentId)}
      <div class="card"><div class="card-head">${head('dong-ho', 'Đếm ngược thi vào 10')}<a class="small" href="#/huong-nghiep?tab=ke-hoach">Kế hoạch ôn tập</a></div>${countdownBox(s)}</div>
      ${eventsCard(evs)}
      ${bdayCard(birthdaysSoon(students))}
      <div class="card warm"><div class="card-head">${head('/khi-em-can', 'Góc của em')}</div><div class="quick-links">
        ${[['/khi-em-can', 'Khi em cần'], ['/tam-li', 'Trạm sạc', '#/tam-li?tab=tram-sac'], ['/huong-nghiep', 'Hướng nghiệp'], ['/guong-tot', 'Gương tốt'], ['/gop-y', 'Góp ý'], ['/anh', 'Ảnh & video']].map(([id, t, h]) => html`<a class="quick" href="${h || `#${id}`}">${sticker(id, { size: 52 })}${t}</a>`)}</div></div>
    </div></div>`);
  bindYard(el); bindCover(ctx);
  bindMoodPicker($('#moodBox', el), user, (v) => { setHTML($('#moodCare', el), careStrip(v)); setChin(el, v); });
  // Ăn mừng một lần mỗi ngày sinh nhật / mỗi tuần dẫn đầu; hôm nào em đang buồn thì thôi.
  const reason = myBday ? `bday:${user.uid}:${todayKey()}` : leading ? `lead:${user.uid}:${wk}` : '';
  if (reason && !(mood?.mood <= 2)) afterGreeting().then(() => { if (ctx.alive() && firstTime(reason)) ctx.cleanup(celebrate()); });
}

export { EVENT_TYPES, weekOf };

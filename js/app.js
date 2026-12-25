// Điểm khởi động ứng dụng: xác thực, khung giao diện theo vai trò, điều hướng bằng hash (#/...).
import { forgetCover } from './modules/bia.js';
import { greetStudent, dropGreeting } from './modules/chao.js';
import { auth, ready, onAuthStateChanged, signOut, getDoc, getCountFromServer, query, where } from './firebase.js';
import { ADMIN_EMAIL, APP_TITLE } from './config.js';
import { html, setHTML, $, $$, on, icons, loadingBlock, errorBlock, toast, avatar, art, friendlyError, closeAllModals } from './modules/ui.js';
import { countUp } from './modules/fx.js';
import { openMusic, stopMusic, syncButton as syncMusicButton } from './modules/nhac.js';
import { applyUserMau, resetMau, syncThemeColor, openMauPicker, mauLabel } from './modules/mau.js';
import { state, ref, col, getSettings, ROLE_LABEL, OFFICER_LABEL } from './modules/store.js';
import { sticker, stickerUrl } from './modules/nhan-dan.js';
import { chin, skyNow } from './modules/san-truong.js';
import { headFigure, use3d } from './modules/ba-chieu.js';

art.chin = () => chin();
use3d();

const ALL = ['admin', 'student'];
/** Danh mục chức năng. roles: ai được vào; private: ẩn khi trình chiếu. */
export const NAV = [
  { section: 'Tổng quan', sec: 'tongquan', items: [
    { path: '/', label: 'Trang chủ', emoji: '🏠', roles: ALL, mod: 'home' }
  ] },
  { section: 'Thi đua', sec: 'thidua', items: [
    { path: '/thi-dua', label: 'Thi đua nề nếp', short: 'Thi đua', emoji: '🏆', roles: ALL, mod: 'competition' },
    { path: '/vinh-danh', label: 'Vinh danh', emoji: '🌟', roles: ALL, mod: 'honors' }
  ] },
  { section: 'Học sinh', sec: 'hocsinh', items: [
    { path: '/hoc-sinh', label: 'Hồ sơ học sinh', emoji: '🧑‍🎓', roles: ['admin'], mod: 'students' },
    { path: '/ho-so', label: 'Hồ sơ của em', emoji: '🧑‍🎓', roles: ['student'], mod: 'students' },
    { path: '/nhat-ky', label: 'Nhật ký chủ nhiệm', emoji: '📓', roles: ['admin'], mod: 'journal', private: true }
  ] },
  { section: 'Kết nối', sec: 'ketnoi', items: [
    { path: '/bang-tin', label: 'Bảng tin', emoji: '📢', roles: ALL, mod: 'announcements' },
    { path: '/lich', label: 'Lịch lớp', emoji: '🗓️', roles: ALL, mod: 'calendar' }
  ] },
  { section: 'Góc học sinh', sec: 'goc', items: [
    { path: '/lop-minh', label: 'Lớp mình', emoji: '🏫', roles: ALL, mod: 'classinfo' },
    { path: '/gop-y', label: 'Hộp thư góp ý', emoji: '💡', roles: ALL, mod: 'suggestions', private: true },
    { path: '/guong-tot', label: 'Gương tốt việc tốt', emoji: '🌻', roles: ALL, mod: 'gooddeeds' },
    { path: '/binh-chon', label: 'Bình chọn', emoji: '🗳️', roles: ['admin', 'student'], mod: 'polls' }
  ] },
  { section: 'Chăm sóc', sec: 'chamsoc', items: [
    { path: '/khi-em-can', label: 'Khi em cần', emoji: '💌', roles: ['admin', 'student'], mod: 'letters', private: true },
    { path: '/tam-li', label: 'Tư vấn tâm lí', emoji: '🌈', roles: ALL, mod: 'wellbeing' }
  ] },
  { section: 'Hướng nghiệp', sec: 'huongnghiep', items: [
    { path: '/huong-nghiep', label: 'Hướng nghiệp', emoji: '🧭', roles: ALL, mod: 'career' }
  ] },
  { section: 'Kỉ niệm', sec: 'kiniem', items: [
    { path: '/anh', label: 'Góc ảnh & video', emoji: '📸', roles: ALL, mod: 'gallery' }
  ] },
  { section: 'Quản trị', sec: 'quantri', items: [
    { path: '/thong-ke', label: 'Thống kê & minh chứng', emoji: '📊', roles: ['admin'], mod: 'stats' },
    { path: '/sang-kien', label: 'Giới thiệu sáng kiến', emoji: '🎓', roles: ['admin'], mod: 'skkn' },
    { path: '/tai-khoan', label: 'Tài khoản', emoji: '🔑', roles: ['admin'], mod: 'accounts', private: true },
    { path: '/du-lieu', label: 'Dữ liệu', emoji: '💾', roles: ['admin'], mod: 'data' },
    { path: '/cai-dat', label: 'Cài đặt lớp', emoji: '⚙️', roles: ['admin'], mod: 'settings' }
  ] }
];
const PRIMARY = {
  admin: ['/', '/thi-dua', '/bang-tin', '/khi-em-can'],
  student: ['/', '/thi-dua', '/khi-em-can', '/bang-tin']
};
const allItems = () => NAV.flatMap((s) => s.items);
const secOf = (it) => NAV.find((s) => s.items.includes(it))?.sec || 'tongquan';
const itemLabel = (it) => it.label;
const allowed = (it) => it.roles.includes(state.user?.role);

// ---------- Giao diện sáng/tối & trình chiếu ----------
const root = document.documentElement;
function applyTheme(t) {
  root.dataset.theme = t;
  const w = $('.main-wrap[data-sky]'); if (w) w.dataset.sky = skyNow();
  syncThemeColor();
}
applyTheme(localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
export const isPresenting = () => document.body.classList.contains('present');
function setPresent(onOff) {
  document.body.classList.toggle('present', onOff);
  sessionStorage.setItem('present', onOff ? '1' : '');
  if (onOff) toast('Đã bật chế độ trình chiếu: chữ to, thông tin riêng tư được ẩn.', 'info');
  route();
}

// ---------- Khung ứng dụng ----------
const appEl = $('#app');
let cleanups = [];
let navToken = 0;
let offShellActions = null;

function navLink(it, cls = 'nav-link') {
  return html`<a class="${cls}" href="#${it.path}" data-path="${it.path}" data-sec="${secOf(it)}"><span class="nav-emoji" aria-hidden="true">${sticker(it.path)}</span><span class="nav-text">${(cls === 'bn-link' && it.short) || itemLabel(it)}</span><span class="nav-badge" data-badge="${it.path}" hidden></span></a>`;
}
function renderShell() {
  const u = state.user;
  const s = state.settings;
  const sections = NAV.map((sec) => ({ ...sec, items: sec.items.filter(allowed) })).filter((sec) => sec.items.length);
  const primary = PRIMARY[u.role].map((p) => allItems().find((i) => i.path === p)).filter(Boolean);
  setHTML(appEl, html`
    <a class="skip" href="#view" onclick="event.preventDefault();document.getElementById('view').focus()">Bỏ qua tới nội dung</a>
    <aside class="sidebar" aria-label="Điều hướng chính">
      <div class="brand">${chin()}<div><b data-classname>Lớp ${s.className}</b><small>Góc chủ nhiệm</small></div></div>
      <nav class="side-nav">${sections.map((sec) => html`<div class="nav-sec"><div class="nav-sec-title">${sec.section}</div>${sec.items.map((it) => navLink(it))}</div>`)}</nav>
      <div class="side-foot">${userChip()}<button class="btn btn-sm btn-danger-ghost" data-act="logout">${icons.logout} Đăng xuất</button></div>
    </aside>
    <div class="main-wrap" data-sec="tongquan">
      <header class="topbar">
        <div class="topbar-title"><a class="top-brand" href="#/" aria-label="Trang chủ">${chin()}</a><h1 id="pageTitle">${APP_TITLE}</h1></div>
        <div class="topbar-actions">
          <button class="icon-btn" id="btnNhac">${icons.music}</button>
          <button class="icon-btn" id="btnPresent" title="Chế độ trình chiếu" aria-label="Chế độ trình chiếu">${icons.present}</button>
          <button class="icon-btn" id="btnMau" title="${mauLabel(u.role)}" aria-label="${mauLabel(u.role)}">${icons.palette}</button>
          <button class="icon-btn" id="btnTheme" title="Đổi giao diện sáng/tối" aria-label="Đổi giao diện sáng/tối">${root.dataset.theme === 'dark' ? icons.sun : icons.moon}</button>
          <button class="icon-btn user-btn" id="btnUser" aria-label="Tài khoản">${avatar(u.displayName, 'sm')}</button>
        </div>
      </header>
      <main id="view" tabindex="-1"></main>
    </div>
    <nav class="bottom-nav" aria-label="Điều hướng nhanh">
      ${primary.map((it) => navLink(it, 'bn-link'))}
      <button class="bn-link" id="btnMore" aria-haspopup="dialog"><span class="nav-emoji" aria-hidden="true">${sticker('more')}</span><span class="nav-text">Thêm</span><span class="nav-badge" data-badge="more" hidden></span></button>
    </nav>
    <div class="more-sheet" id="moreSheet" hidden>
      <div class="more-panel" role="dialog" aria-label="Tất cả chức năng">
        <div class="more-head">${userChip()}<button class="icon-btn" data-close-more aria-label="Đóng">${icons.close}</button></div>
        ${sections.map((sec) => html`<div class="more-sec"><div class="nav-sec-title">${sec.section}</div><div class="more-grid">${sec.items.map((it) => navLink(it, 'more-link'))}</div></div>`)}
        <div class="more-actions">
          <button class="btn" data-act="present">${icons.present} Trình chiếu</button>
          <button class="btn" data-act="nhac">${icons.music} Nhạc</button>
          <button class="btn" data-act="mau">${icons.palette} ${mauLabel(u.role)}</button>
          <button class="btn" data-act="theme">${icons.moon} Sáng/tối</button>
          <button class="btn btn-danger-ghost" data-act="logout">${icons.logout} Đăng xuất</button>
        </div>
      </div>
    </div>
    <button class="present-exit" id="presentExit">✕ Thoát trình chiếu</button>
  `);
  const sheet = $('#moreSheet');
  const toggleTheme = () => {
    const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', t); applyTheme(t);
    $('#btnTheme').innerHTML = String(t === 'dark' ? icons.sun : icons.moon);
    window.dispatchEvent(new CustomEvent('app:theme'));
  };
  $('#btnTheme').onclick = toggleTheme;
  syncMusicButton(); $('#btnNhac').onclick = openMusic;
  $('#btnMau').onclick = () => openMauPicker(state.user);
  $('#btnPresent').onclick = () => setPresent(!isPresenting());
  $('#presentExit').onclick = () => setPresent(false);
  $('#btnMore').onclick = () => { sheet.hidden = false; };
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet || e.target.closest('[data-close-more]') || e.target.closest('a')) sheet.hidden = true;
  });
  // appEl tồn tại qua nhiều lần đăng nhập: gỡ trình nghe cũ, nếu không mỗi nút sẽ chạy nhiều lần.
  offShellActions?.();
  offShellActions = on(appEl, 'click', '[data-act]', (e, t) => {
    if (!t.closest('#moreSheet') && !t.closest('.user-menu') && !t.closest('.side-foot')) return;
    const act = t.dataset.act;
    if (act === 'logout') logout();
    if (act === 'present') { sheet.hidden = true; setPresent(!isPresenting()); }
    if (act === 'theme') toggleTheme();
    if (act === 'nhac') { sheet.hidden = true; openMusic(); }
    if (act === 'mau') { sheet.hidden = true; openMauPicker(state.user); }
  });
  $('#btnUser').onclick = (e) => {
    e.stopPropagation();
    const ex = $('.user-menu'); if (ex) { ex.remove(); return; }
    const m = document.createElement('div');
    m.className = 'user-menu';
    setHTML(m, html`${userChip()}<button class="btn btn-danger-ghost" data-act="logout">${icons.logout} Đăng xuất</button>`);
    $('.topbar').append(m);
    m.querySelector('[data-act="logout"]').onclick = logout;
    setTimeout(() => document.addEventListener('click', function off(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('click', off); } }), 0);
  };
}
function userChip() {
  const u = state.user;
  const extra = u.officer ? ` · ${OFFICER_LABEL[u.officer]}` : '';
  return html`<div class="user-chip">${avatar(u.displayName)}<div><b>${u.displayName}</b><small>${ROLE_LABEL[u.role]}${extra}</small></div></div>`;
}
async function logout() {
  forgetCover();
  cleanups.forEach((f) => { try { f(); } catch { /* bỏ qua */ } });
  cleanups = [];
  await signOut(auth);
  location.hash = '#/';
}

// Cuộn xuống khỏi đầu trang thì tên trang hiện ở thanh trên.
const onScroll = () => $('.main-wrap')?.classList.toggle('scrolled', scrollY > 72);
window.addEventListener('scroll', onScroll, { passive: true });

// ---------- Điều hướng ----------
export function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
async function route() {
  if (!state.user) return;
  const token = ++navToken;
  cleanups.forEach((f) => { try { f(); } catch { /* bỏ qua */ } });
  cleanups = [];
  const hash = decodeURI(location.hash.replace(/^#/, '')) || '/';
  const [pathPart, qs = ''] = hash.split('?');
  const segs = pathPart.split('/').filter(Boolean);
  const base = '/' + (segs[0] || '');
  const item = allItems().find((i) => i.path === base && allowed(i));
  const view = $('#view');
  if (!view) return;
  $$('[data-path]').forEach((a) => a.classList.toggle('active', a.dataset.path === base));
  $('#moreSheet') && ($('#moreSheet').hidden = true);
  window.scrollTo(0, 0);
  if (!item) {
    setHTML(view, html`<div class="page"><div class="empty"><div class="empty-emoji">🧭</div><p>Không tìm thấy trang này hoặc bạn không có quyền xem.</p><a class="btn btn-primary" href="#/">Về trang chủ</a></div></div>`);
    return;
  }
  $('#pageTitle').textContent = itemLabel(item);
  document.title = `${itemLabel(item)} · ${APP_TITLE}`;
  const wrap = $('.main-wrap'); wrap.dataset.sec = secOf(item);
  if (base === '/') wrap.dataset.sky = skyNow(); else delete wrap.dataset.sky;
  onScroll(); syncThemeColor();
  if (isPresenting() && item.private) {
    setHTML(view, html`<div class="page"><div class="empty"><div class="empty-emoji">🔒</div><p>Trang này chứa thông tin riêng tư nên được ẩn khi trình chiếu.</p><button class="btn" id="exitP">Thoát chế độ trình chiếu</button></div></div>`);
    $('#exitP').onclick = () => setPresent(false);
    return;
  }
  // Mỗi lần chuyển trang dùng một khung riêng: trang cũ tải xong muộn sẽ ghi vào khung đã tháo ra, không đè lên trang mới.
  const host = document.createElement('div');
  host.className = 'route-host enter';
  view.replaceChildren(host);
  setHTML(host, loadingBlock());
  if (base !== '/') cleanups.push(headFigure(host, item.path, stickerUrl(item.path)));
  try {
    const mod = await import(`./modules/${item.mod}.js`);
    if (token !== navToken) return;
    host.innerHTML = '';
    const ctx = {
      el: host, path: base, params: segs.slice(1), query: new URLSearchParams(qs), user: state.user,
      role: state.user.role, isAdmin: state.user.role === 'admin', settings: state.settings,
      item, cleanup: (fn) => cleanups.push(fn), rerender: () => route(), go,
      alive: () => token === navToken
    };
    await mod.render(ctx);
    host.dataset.ready = '1';
    // Thanh tab dài: cuộn ngang tới tab đang mở; menu bên cũng cuộn tới mục đang mở.
    host.querySelectorAll('.tabs').forEach((t) => { const a = t.querySelector('.active'); if (a && t.scrollWidth > t.clientWidth) t.scrollLeft += a.getBoundingClientRect().left - t.getBoundingClientRect().left - (t.clientWidth - a.offsetWidth) / 2; });
    document.querySelector('.side-nav .nav-link.active')?.scrollIntoView({ block: 'nearest' });
    if (token === navToken) countUp(host);
    // Hiệu ứng xuất hiện chỉ chạy lúc mới mở trang, không lặp lại mỗi lần bấm nút trong trang.
    setTimeout(() => host.classList.remove('enter'), 1300);
  } catch (err) {
    console.error(err);
    if (token === navToken) setHTML(host, html`<div class="page">${errorBlock(err)}</div>`);
  }
  if (state.user.role === 'admin') refreshBadges();
}
window.addEventListener('hashchange', () => { closeAllModals(); route(); });
window.addEventListener('app:settings', () => { $$('[data-classname]').forEach((b) => { b.textContent = `Lớp ${state.settings.className}`; }); document.title = `Lớp ${state.settings.className} – Góc chủ nhiệm`; });
window.addEventListener('app:badges', () => state.user?.role === 'admin' && refreshBadges());

/** Số việc cần xử lý của GVCN hiển thị trên menu. */
async function refreshBadges() {
  const counts = {};
  const tasks = [
    ['/khi-em-can', query(col('letters'), where('teacherUnread', '==', true))],
    ['/thi-dua', query(col('scores'), where('status', '==', 'pending'))],
    ['/gop-y', query(col('suggestions'), where('status', '==', 'new'))],
    ['/guong-tot', query(col('goodDeeds'), where('status', '==', 'pending'))],
    ['/anh', query(col('photos'), where('status', '==', 'pending'))]
  ];
  await Promise.all(tasks.map(async ([p, q]) => {
    try { counts[p] = (await getCountFromServer(q)).data().count; } catch { counts[p] = 0; }
  }));
  let moreTotal = 0;
  const primary = PRIMARY.admin;
  for (const [p, n] of Object.entries(counts)) {
    $$(`[data-badge="${p}"]`).forEach((b) => { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; });
    if (!primary.includes(p)) moreTotal += n;
  }
  $$('[data-badge="more"]').forEach((b) => { b.hidden = !moreTotal; b.textContent = moreTotal > 99 ? '99+' : moreTotal; });
}

// ---------- Xác thực ----------
async function resolveProfile(fbUser) {
  const email = (fbUser.email || '').toLowerCase();
  if (email && email === ADMIN_EMAIL.toLowerCase()) {
    if (!fbUser.emailVerified) throw new Error('Email Google của cô chưa được xác minh.');
    return { uid: fbUser.uid, role: 'admin', displayName: fbUser.displayName || 'GVCN', email };
  }
  if (fbUser.providerData.some((p) => p.providerId === 'google.com')) {
    throw new Error(`Tài khoản Google ${fbUser.email} không phải tài khoản GVCN của lớp. Học sinh hãy đăng nhập bằng mã và mật khẩu được cô cấp.`);
  }
  let snap;
  try { snap = await getDoc(ref('users', fbUser.uid)); } catch (e) {
    if (e.code === 'permission-denied') throw new Error('Tài khoản này đã bị khóa hoặc không còn hiệu lực. Hãy liên hệ GVCN.');
    throw e;
  }
  if (!snap.exists()) throw new Error('Tài khoản chưa được kích hoạt. Hãy liên hệ GVCN.');
  const d = snap.data();
  if (d.status !== 'active') throw new Error('Tài khoản này đã bị khóa. Hãy liên hệ GVCN.');
  if (d.role !== 'student') throw new Error('Web hiện chỉ dành cho học sinh và cô chủ nhiệm. Tài khoản phụ huynh không còn dùng nữa.');
  return { uid: fbUser.uid, role: d.role, displayName: d.displayName || d.loginCode, studentId: d.studentId, officer: d.officer || '', loginCode: d.loginCode };
}

async function boot() {
  const bootEl = $('#boot');
  if (!ready) {
    bootEl?.remove();
    const { renderSetup } = await import('./modules/auth.js');
    renderSetup(appEl);
    return;
  }
  if (sessionStorage.getItem('present')) document.body.classList.add('present');
  onAuthStateChanged(auth, async (fbUser) => {
    bootEl?.remove();
    if (!fbUser) {
      state.user = null; dropGreeting();
      resetMau(); stopMusic();
      document.body.classList.remove('present');
      const { renderLogin } = await import('./modules/auth.js');
      renderLogin(appEl);
      return;
    }
    setHTML(appEl, html`<div class="boot-inline">${loadingBlock('Đang mở lớp học…')}</div>`);
    try {
      state.user = await resolveProfile(fbUser);
      applyUserMau(state.user.uid);
      await getSettings(true);
      greetStudent(state.user);
      renderShell();
      route();
    } catch (err) {
      console.warn(err);
      const msg = err.message && !err.code ? err.message : friendlyError(err);
      await signOut(auth);
      sessionStorage.setItem('loginError', msg);
    }
  });
}
boot();

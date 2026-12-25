// Tiện ích giao diện dùng chung: tạo HTML an toàn, hộp thoại, thông báo, ngày tháng…

// ---------- HTML an toàn ----------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
/** Đánh dấu chuỗi HTML đáng tin (không escape). */
export const raw = (s) => new Raw(String(s ?? ''));
const renderVal = (v) => {
  if (v == null || v === false) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(renderVal).join('');
  return esc(v);
};
/** Template tag: mọi giá trị chèn vào đều được escape, trừ raw()/html``. */
export function html(strings, ...vals) {
  let out = strings[0];
  for (let i = 0; i < vals.length; i++) out += renderVal(vals[i]) + strings[i + 1];
  return new Raw(out);
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
/** Gắn sự kiện theo kiểu ủy quyền: on(el,'click','[data-act]', (e, target) => …) */
export function on(root, type, selector, fn) {
  const h = (e) => {
    const t = e.target.closest(selector);
    if (t && root.contains(t)) fn(e, t);
  };
  root.addEventListener(type, h);
  return () => root.removeEventListener(type, h);
}
export function setHTML(el, content) { el.innerHTML = renderVal(content); return el; }

// ---------- Biểu tượng SVG ----------
const svg = (p, extra = '') => raw(`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${extra}>${p}</svg>`);
export const icons = {
  close: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  menu: svg('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon: svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
  music: svg('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
  palette: svg('<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.9-.8 1.9-1.9 0-.5-.2-.9-.5-1.2-.3-.4-.5-.8-.5-1.2 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><path d="M7.5 12.5h.01M9.5 8h.01M14.5 7.5h.01M17.5 11h.01" stroke-width="2.6"/>'),
  present: svg('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
  logout: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  edit: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  trash: svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
  print: svg('<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>'),
  download: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>'),
  upload: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>'),
  heart: svg('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>'),
  heartFill: svg('<path fill="currentColor" d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>'),
  send: svg('<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>'),
  left: svg('<path d="m15 18-6-6 6-6"/>'),
  right: svg('<path d="m9 18 6-6-6-6"/>'),
  pin: svg('<path d="M12 17v5M9 10.8V4h6v6.8l3 3.2H6z"/>'),
  eye: svg('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/>'),
  lock: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  unlock: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.8-1"/>'),
  key: svg('<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.3-9.3M17 6l3 3M14 9l2 2"/>'),
  play: svg('<path d="m6 4 14 8-14 8Z"/>'),
  pause: svg('<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>'),
  table: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>'),
  google: raw('<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.6 15.1 18.9 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>')
};

// ---------- Thông báo nhỏ (toast) ----------
let toastWrap;
export function toast(message, type = 'ok', opts = {}) {
  if (!toastWrap) {
    toastWrap = document.createElement('div');
    toastWrap.className = 'toasts';
    toastWrap.setAttribute('role', 'status');
    toastWrap.setAttribute('aria-live', 'polite');
    document.body.append(toastWrap);
  }
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  const emoji = { ok: '✅', err: '⚠️', info: 'ℹ️' }[type] || '';
  t.innerHTML = renderVal(html`<span>${emoji}</span><span class="grow">${message}</span>`);
  if (opts.action) {
    const b = document.createElement('button');
    b.className = 'btn btn-sm btn-ghost';
    b.textContent = opts.action.label;
    b.onclick = () => { opts.action.run(); t.remove(); };
    t.append(b);
  }
  while (toastWrap.children.length > 1) toastWrap.firstElementChild.remove(); // tối đa 2 thông báo, để không che màn hình khi thao tác nhanh
  toastWrap.append(t);
  setTimeout(() => t.classList.add('out'), opts.duration || (type === 'err' ? 6000 : 3200));
  setTimeout(() => t.remove(), (opts.duration || (type === 'err' ? 6000 : 3200)) + 400);
}

// ---------- Lỗi dễ hiểu ----------
const ERR = {
  DB_TIMEOUT: 'Máy đang bận nên chưa đăng nhập được. Em đợi vài giây rồi bấm lại nhé.',
  'permission-denied': 'Bạn không có quyền thực hiện thao tác này (hoặc tài khoản đã bị khóa).',
  'unavailable': 'Mất kết nối mạng. Hãy kiểm tra Internet rồi thử lại.',
  'not-found': 'Không tìm thấy dữ liệu.',
  'resource-exhausted': 'Đã vượt hạn mức miễn phí của Firebase trong hôm nay. Hãy thử lại vào ngày mai.',
  'failed-precondition': 'Cần tạo chỉ mục (index) trong Firestore. Xem hướng dẫn trong README.',
  'invalid-argument': 'Dữ liệu chưa hợp lệ (có thể quá dài hoặc ảnh quá lớn).',
  'deadline-exceeded': 'Máy chủ phản hồi quá lâu. Hãy thử lại.',
  'auth/invalid-credential': 'Mã đăng nhập hoặc mật khẩu chưa đúng.',
  'auth/wrong-password': 'Mã đăng nhập hoặc mật khẩu chưa đúng.',
  'auth/user-not-found': 'Mã đăng nhập hoặc mật khẩu chưa đúng.',
  'auth/invalid-email': 'Mã đăng nhập chưa đúng định dạng.',
  'auth/too-many-requests': 'Thử sai quá nhiều lần. Hãy đợi vài phút rồi thử lại.',
  'auth/network-request-failed': 'Mất kết nối mạng. Hãy kiểm tra Internet rồi thử lại.',
  'auth/popup-closed-by-user': 'Cửa sổ đăng nhập Google đã bị đóng.',
  'auth/cancelled-popup-request': 'Cửa sổ đăng nhập Google đã bị đóng.',
  'auth/popup-blocked': 'Trình duyệt chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên rồi thử lại.',
  'auth/unauthorized-domain': 'Tên miền này chưa được thêm vào Authorized domains trong Firebase (xem README, bước 5).',
  'auth/operation-not-allowed': 'Phương thức đăng nhập chưa được bật trong Firebase Authentication (xem README, bước 2).',
  'auth/email-already-in-use': 'Mã đăng nhập này đã được dùng.',
  'auth/weak-password': 'Mật khẩu quá ngắn (cần ít nhất 6 ký tự).',
  'auth/user-disabled': 'Tài khoản đã bị vô hiệu hóa.'
};
export function friendlyError(err) {
  if (!err) return 'Đã có lỗi xảy ra.';
  if (typeof err === 'string') return err;
  const code = err.code || '';
  return ERR[code] || ERR[code.replace(/^firestore\//, '')] || ERR[err.message] || err.message || 'Đã có lỗi xảy ra. Hãy thử lại.';
}
export function showError(err, prefix = '') {
  console.warn(err);
  toast((prefix ? prefix + ': ' : '') + friendlyError(err), 'err');
}
export const loadingBlock = (text = 'Đang tải…') => html`<div class="loading" role="status"><span class="spinner"></span><span>${text}</span></div>`;
export const errorBlock = (err) => html`<div class="error-box" role="alert"><b>😕 Chưa tải được dữ liệu.</b><p>${friendlyError(err)}</p><button class="btn btn-sm" onclick="location.reload()">Tải lại trang</button></div>`;
/** Hình Chín cho trang trống. Do app.js gán để tránh vòng nạp (san-truong.js cần ui.js). */
export const art = { chin: null };
export const emptyState = (emoji, text, sub = '') => html`<div class="empty"><div class="empty-emoji"><span>${emoji}</span>${art.chin?.() || ''}</div><p>${text}</p>${sub ? html`<small>${sub}</small>` : ''}</div>`;

// ---------- Hộp thoại ----------
let modalDepth = 0;
const openModals = new Set();
/** Đóng mọi hộp thoại đang mở (dùng khi chuyển trang). */
export function closeAllModals() { [...openModals].forEach((c) => c()); }
export function modal({ title = '', body = '', wide = false, actions = null, onClose = null, className = '' } = {}) {
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = renderVal(html`
    <div class="modal ${wide ? 'modal-wide' : ''} ${className}" role="dialog" aria-modal="true" aria-label="${title}">
      <div class="modal-head"><h3>${title}</h3><button class="icon-btn" data-close aria-label="Đóng">${icons.close}</button></div>
      <div class="modal-body">${body}</div>
      ${actions ? html`<div class="modal-foot">${actions}</div>` : ''}
    </div>`);
  const prevFocus = document.activeElement;
  document.body.append(back);
  modalDepth++;
  document.body.classList.add('modal-open');
  const close = () => {
    openModals.delete(close);
    if (!back.isConnected) return;
    back.remove();
    modalDepth--;
    if (!modalDepth) document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', onKey);
    prevFocus?.focus?.();
    onClose?.();
  };
  const onKey = (e) => { if (e.key === 'Escape' && back === $$('.modal-back').pop()) close(); };
  openModals.add(close);
  document.addEventListener('keydown', onKey);
  back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-close]')) close(); });
  // Đặt con trỏ sẵn cho tiện, trừ khi người dùng đã kịp bấm vào một ô trong khung.
  setTimeout(() => !back.contains(document.activeElement) && (back.querySelector('[autofocus]') || back.querySelector('.modal-body input, .modal-body textarea, .modal-body select, .modal-foot .btn-primary'))?.focus(), 30);
  return { el: back, body: back.querySelector('.modal-body'), close };
}

export function confirmDialog({ title = 'Xác nhận', message = 'Bạn chắc chắn chứ?', okText = 'Đồng ý', cancelText = 'Hủy', danger = false } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const m = modal({
      title,
      body: html`<p class="confirm-msg">${message}</p>`,
      actions: html`<button class="btn" data-close>${cancelText}</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${okText}</button>`,
      onClose: () => { if (!done) resolve(false); }
    });
    m.el.querySelector('[data-ok]').onclick = () => { done = true; m.close(); resolve(true); };
  });
}
export const confirmDelete = (what = 'mục này') => confirmDialog({ title: 'Xóa?', message: `Bạn chắc chắn muốn xóa ${what}? Thao tác này không hoàn tác được.`, okText: 'Xóa', danger: true });

/**
 * Hộp thoại biểu mẫu. fields: [{name,label,type,value,options:[[v,label]],required,max,placeholder,help,rows,min,step}]
 * Trả về Promise<object|null>. validate(values) có thể trả về chuỗi lỗi.
 */
export function formDialog({ title, fields, submitText = 'Lưu', wide = false, validate = null, intro = '' }) {
  return new Promise((resolve) => {
    let done = false;
    const fieldHtml = (f) => {
      const id = 'f_' + f.name;
      const req = f.required ? raw(' required') : '';
      const max = f.max ? raw(` maxlength="${f.max}"`) : '';
      let input;
      if (f.type === 'textarea') input = html`<textarea id="${id}" name="${f.name}" rows="${f.rows || 4}"${req}${max} placeholder="${f.placeholder || ''}">${f.value ?? ''}</textarea>`;
      else if (f.type === 'select') input = html`<select id="${id}" name="${f.name}"${req}>${(f.options || []).map(([v, l]) => html`<option value="${v}" ${String(v) === String(f.value ?? '') ? raw('selected') : ''}>${l}</option>`)}</select>`;
      else if (f.type === 'checkbox') input = html`<label class="check"><input type="checkbox" id="${id}" name="${f.name}" ${f.value ? raw('checked') : ''}> <span>${f.checkLabel || f.label}</span></label>`;
      else input = html`<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${f.value ?? ''}"${req}${max} placeholder="${f.placeholder || ''}" ${f.min != null ? raw(`min="${esc(f.min)}"`) : ''} ${f.maxv != null ? raw(`max="${esc(f.maxv)}"`) : ''} ${f.step != null ? raw(`step="${esc(f.step)}"`) : ''}>`;
      return html`<div class="field ${f.half ? 'half' : ''}">${f.type === 'checkbox' ? '' : html`<label for="${id}">${f.label}${f.required ? html` <span class="req">*</span>` : ''}</label>`}${input}${f.help ? html`<small class="help">${f.help}</small>` : ''}</div>`;
    };
    const m = modal({
      title, wide,
      body: html`${intro ? html`<div class="form-intro">${intro}</div>` : ''}<form class="form-grid" novalidate>${fields.map(fieldHtml)}<p class="form-err" hidden></p><button type="submit" hidden></button></form>`,
      actions: html`<button class="btn" data-close>Hủy</button><button class="btn btn-primary" data-ok>${submitText}</button>`,
      onClose: () => { if (!done) resolve(null); }
    });
    const form = m.el.querySelector('form');
    const submit = () => {
      const values = {};
      for (const f of fields) {
        const inp = form.elements[f.name];
        if (f.type === 'checkbox') values[f.name] = inp.checked;
        else if (f.type === 'number') values[f.name] = inp.value === '' ? null : Number(inp.value);
        else values[f.name] = inp.value.trim();
      }
      const missing = fields.find((f) => f.required && (values[f.name] === '' || values[f.name] == null));
      const err = missing ? `Hãy nhập "${missing.label}".` : validate?.(values);
      const errEl = form.querySelector('.form-err');
      if (err) { errEl.textContent = err; errEl.hidden = false; return; }
      done = true; m.close(); resolve(values);
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    m.el.querySelector('[data-ok]').onclick = submit;
  });
}

// ---------- Ngày tháng (theo giờ máy, định dạng khóa YYYY-MM-DD) ----------
export const pad = (n, l = 2) => String(n).padStart(l, '0');
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => dateKey(new Date());
export function parseKey(k) { const [y, m, d] = String(k).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); }
export const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); };
/** Thứ Hai của tuần chứa ngày k (khóa tuần). */
export function weekOf(k = todayKey()) { const d = parseKey(k); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return dateKey(d); }
export const monthOf = (k = todayKey()) => String(k).slice(0, 7);
export const fmtDate = (k) => { if (!k) return ''; const [y, m, d] = String(k).split('-'); return `${d}/${m}/${y}`; };
export const fmtDM = (k) => { if (!k) return ''; const [, m, d] = String(k).split('-'); return `${d}/${m}`; };
export const fmtMonth = (mk) => { const [y, m] = String(mk).split('-'); return `Tháng ${Number(m)}/${y}`; };
export const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const WD_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const weekdayName = (k) => WEEKDAYS[parseKey(k).getDay()];
export function toDate(ts) {
  if (!ts) return null;
  if (ts instanceof Date) return ts;
  if (typeof ts.toDate === 'function') return ts.toDate();
  if (typeof ts === 'number') return new Date(ts);
  if (ts.seconds != null) return new Date(ts.seconds * 1000);
  const d = new Date(ts); return isNaN(d) ? null : d;
}
export function fmtDateTime(ts) {
  const d = toDate(ts); if (!d) return '';
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}
export function timeAgo(ts) {
  const d = toDate(ts); if (!d) return 'vừa xong';
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return 'vừa xong';
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} ngày trước`;
  return fmtDate(dateKey(d));
}
export const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);
export function monthRange(mk) { const [y, m] = mk.split('-').map(Number); const last = new Date(y, m, 0).getDate(); return [`${mk}-01`, `${mk}-${pad(last)}`]; }
export function addMonths(mk, n) { const [y, m] = mk.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; }

// ---------- Khác ----------
export function debounce(fn, ms = 400) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function randomCode(len = 8, alphabet = ALPHA) {
  const arr = new Uint32Array(len); crypto.getRandomValues(arr);
  return [...arr].map((x) => alphabet[x % alphabet.length]).join('');
}
export const randomId = () => randomCode(20, 'abcdefghijkmnpqrstuvwxyz23456789');
/** Bỏ dấu tiếng Việt, viết thường. */
export const normalizeVN = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
export const firstName = (full) => String(full || '').trim().split(/\s+/).pop() || '';
const AV_COLORS = ['#0b63d1', '#c2410c', '#0b7a75', '#6a3be6', '#c2187a', '#14783d', '#0b7480', '#9a5a00'];
export function avatar(name, size = '') {
  const parts = String(name || '?').replace(/\([^)]*\)/g, '').replace(/[^\p{L}\p{N}\s]/gu, '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) parts.push('?');
  const ini = (parts.length > 1 ? parts[parts.length - 2][0] : '') + (parts[parts.length - 1]?.[0] || '?');
  let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return html`<span class="avatar ${size}" style="background:${AV_COLORS[h % AV_COLORS.length]}" aria-hidden="true">${ini.toUpperCase()}</span>`;
}
export function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function pickFile(accept = '*/*') {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept;
    inp.onchange = () => resolve(inp.files[0] || null);
    inp.click();
  });
}
/** Thanh tab dùng ?tab= trên địa chỉ để giữ trạng thái khi tải lại. */
export function tabBar(tabs, active) {
  return html`<nav class="tabs" role="tablist">${tabs.filter(Boolean).map((t) => html`<a role="tab" class="tab ${t.id === active ? 'active' : ''}" aria-selected="${t.id === active}" href="${t.href}">${t.label}${t.badge ? html` <span class="badge">${t.badge}</span>` : ''}</a>`)}</nav>`;
}
export const plural = (n, word) => `${n} ${word}`;
export const fmtPoints = (p) => (p > 0 ? `+${p}` : `${p}`.replace('-', '−'));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function groupBy(arr, fn) { const m = new Map(); for (const x of arr) { const k = fn(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; }
export const sum = (arr, fn = (x) => x) => arr.reduce((s, x) => s + (Number(fn(x)) || 0), 0);

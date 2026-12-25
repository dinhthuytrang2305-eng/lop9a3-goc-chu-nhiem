// Trang đăng nhập và trang hướng dẫn cấu hình lần đầu.
import { arriving } from './chao.js';
import {
  auth, USE_EMULATOR, signInWithPopup, signInWithRedirect, GoogleAuthProvider, signInWithEmailAndPassword,
  signInWithCredential, setPersistence, browserLocalPersistence, browserSessionPersistence, getDoc, getRedirectResult
} from '../firebase.js';
import { ADMIN_EMAIL, ACCOUNT_DOMAIN, APP_TITLE, CLASS_NAME } from '../config.js';
import { html, setHTML, icons, friendlyError, $, normalizeVN } from './ui.js';
import { ref } from './store.js';
import { yard, bindYard, chin, skyNow, groupColor } from './san-truong.js';
import { syncThemeColor } from './mau.js';

/** Chuẩn hóa mã đăng nhập: "HS 01" → "hs01". */
export const normalizeCode = (s) => normalizeVN(s).replace(/\s+/g, '');

/** Đổi mã đăng nhập thành email ảo (tra bảng loginCodes để hỗ trợ tài khoản cấp lại). */
export async function codeToEmail(code) {
  if (code.includes('@')) return code;
  try {
    const s = await getDoc(ref('loginCodes', code));
    if (s.exists() && s.data().email) return s.data().email;
  } catch (e) { console.warn('loginCodes', e.code); }
  return `${code}@${ACCOUNT_DOMAIN}`;
}

export function renderLogin(el) {
  const pendingError = sessionStorage.getItem('loginError');
  sessionStorage.removeItem('loginError');
  setHTML(el, html`
  <div class="login-page" data-sky="${skyNow()}">
    ${yard({ head: html`<h1>${APP_TITLE.split('–')[0].trim()}</h1><p>Góc chủ nhiệm, nơi cô và các em cùng lớn lên</p>`, sign: false, look: 'chao', className: CLASS_NAME,
      kites: [...String(CLASS_NAME)].map((c, i) => ({ label: c, points: null, color: groupColor(i + 1) })) })}
    <div class="login-wrap"><div class="login-card">
      <div class="seg" role="tablist">
        <button class="seg-btn active" data-tab="code" role="tab">Học sinh</button>
        <button class="seg-btn" data-tab="teacher" role="tab">Giáo viên</button>
      </div>
      <form id="codeForm" class="login-form" autocomplete="on">
        <div class="field"><label for="code">Mã đăng nhập</label>
          <input id="code" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="VD: hs01" required></div>
        <div class="field"><label for="pw">Mật khẩu</label>
          <div class="pw-wrap"><input id="pw" type="password" autocomplete="current-password" required placeholder="Mật khẩu trên phiếu cô phát">
          <button type="button" class="icon-btn" id="pwToggle" aria-label="Hiện mật khẩu">${icons.eye}</button></div></div>
        <label class="check"><input type="checkbox" id="remember"> <span>Ghi nhớ đăng nhập <small>(chỉ chọn nếu đây là máy riêng của em)</small></span></label>
        <p class="form-err" id="loginErr" role="alert" ${pendingError ? '' : 'hidden'}>${pendingError || ''}</p>
        <button class="btn btn-primary btn-block btn-lg" id="btnLogin" type="submit">Đăng nhập</button>
        <p class="muted small center">Quên mật khẩu? Hãy báo cô chủ nhiệm để được cấp lại phiếu đăng nhập mới.</p>
      </form>
      <div id="teacherBox" class="login-form" hidden>
        <p class="muted">Giáo viên chủ nhiệm đăng nhập bằng tài khoản Google đã đăng ký làm quản trị.</p>
        <button class="btn btn-google btn-block btn-lg" id="btnGoogle">${icons.google} Đăng nhập bằng Google</button>
        ${USE_EMULATOR ? html`<button class="btn btn-block" id="btnEmuAdmin">🧪 Đăng nhập GVCN (giả lập – chỉ khi chạy thử)</button>` : ''}
        <p class="form-err" id="gErr" role="alert" hidden></p>
      </div>
      <p class="login-foot">🔒 Thông tin của lớp chỉ dành cho thành viên đã đăng nhập.</p>
    </div></div>
  </div>`);
  bindYard(el); syncThemeColor();

  const showErr = (id, msg) => { const e = $(id); e.textContent = msg; e.hidden = !msg; };
  el.querySelectorAll('.seg-btn').forEach((b) => b.addEventListener('click', () => {
    el.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('active', x === b));
    $('#codeForm').hidden = b.dataset.tab !== 'code';
    $('#teacherBox').hidden = b.dataset.tab !== 'teacher';
  }));
  $('#pwToggle').onclick = () => { const p = $('#pw'); p.type = p.type === 'password' ? 'text' : 'password'; };

  $('#codeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = normalizeCode($('#code').value);
    const pw = $('#pw').value;
    if (!code || !pw) return showErr('#loginErr', 'Hãy nhập đủ mã đăng nhập và mật khẩu.');
    const btn = $('#btnLogin');
    btn.disabled = true; btn.textContent = 'Đang đăng nhập…';
    showErr('#loginErr', '');
    try {
      await setPersistence(auth, $('#remember').checked ? browserLocalPersistence : browserSessionPersistence);
      const email = await codeToEmail(code);
      arriving(); await signInWithEmailAndPassword(auth, email, pw);
    } catch (err) {
      arriving(false);
      showErr('#loginErr', friendlyError(err));
      btn.disabled = false; btn.textContent = 'Đăng nhập';
    }
  });

  $('#btnGoogle').onclick = async () => {
    showErr('#gErr', '');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account', login_hint: ADMIN_EMAIL });
    try {
      await setPersistence(auth, browserLocalPersistence);
      await signInWithPopup(auth, provider);
    } catch (err) {
      if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, provider);
      } else showErr('#gErr', friendlyError(err));
    }
  };
  getRedirectResult(auth).catch((err) => showErr('#gErr', friendlyError(err)));
  $('#btnEmuAdmin')?.addEventListener('click', () =>
    signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: 'gvcn-gia-lap', email: ADMIN_EMAIL, email_verified: true, name: 'Cô chủ nhiệm (giả lập)' })))
      .catch((err) => showErr('#gErr', friendlyError(err))));
}

/** Hiện khi chưa dán firebaseConfig vào js/config.js. */
export function renderSetup(el) {
  setHTML(el, html`
  <div class="login-page" data-sky="${skyNow()}">
    <div class="login-card setup-card">
      <div class="login-brand"><span style="width:60px;flex:none">${chin()}</span><div><h1>Chưa cấu hình Firebase</h1><p>Web đã được tải lên thành công. Chỉ còn vài bước để lớp ${CLASS_NAME} dùng được.</p></div></div>
      <ol class="setup-steps">
        <li>Tạo dự án ở <b>console.firebase.google.com</b> (gói Spark miễn phí).</li>
        <li>Bật <b>Authentication</b> → Sign-in method: <b>Google</b> và <b>Email/Password</b>.</li>
        <li>Tạo <b>Cloud Firestore</b>, dán nội dung file <code>firestore.rules</code> (nhớ sửa email GVCN) rồi bấm Publish.</li>
        <li>Thêm tên miền GitHub Pages của cô vào <b>Authentication → Settings → Authorized domains</b>.</li>
        <li>Mở file <code>js/config.js</code>, dán <code>firebaseConfig</code> và điền <code>ADMIN_EMAIL</code>, rồi lưu (commit) lại.</li>
      </ol>
      <p class="muted">Chi tiết từng bước có trong file <b>README.md</b> của kho mã.</p>
    </div>
  </div>`);
}

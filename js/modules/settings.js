// Cài đặt lớp (chỉ GVCN): thông tin lớp, năm học, ngày thi vào 10, tổ, buổi học, ngưỡng cảnh báo.
import { html, setHTML, $, $$, on, toast, showError, weekOf } from './ui.js';
import { state, saveSettings, defaultSettings, SESSIONS } from './store.js';
import { ADMIN_EMAIL, firebaseConfig } from '../config.js';
import { USE_EMULATOR } from '../firebase.js';

export async function render(ctx) {
  const { el } = ctx;
  const s = { ...defaultSettings(), ...state.settings };
  const groupInputs = (n) => Array.from({ length: n }, (_, i) => html`<div class="field half"><label for="gn${i}">Tên tổ ${i + 1}</label><input id="gn${i}" data-gname="${i}" maxlength="40" value="${s.groupNames?.[i] || `Tổ ${i + 1}`}"></div>`);
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>⚙️ Cài đặt lớp</h2><p>Các thông tin này dùng chung cho toàn bộ trang web.</p></div></div>
    <form id="setForm" class="stack" novalidate>
      <div class="card"><h3>🏫 Thông tin lớp</h3><div class="form-grid">
        <div class="field half"><label for="className">Tên lớp</label><input id="className" maxlength="20" value="${s.className}" required></div>
        <div class="field half"><label for="schoolYear">Năm học</label><input id="schoolYear" maxlength="20" value="${s.schoolYear}"></div>
        <div class="field half"><label for="schoolName">Tên trường</label><input id="schoolName" maxlength="120" value="${s.schoolName}"></div>
        <div class="field half"><label for="teacherName">Tên GVCN (hiện trên web, phiếu đăng nhập)</label><input id="teacherName" maxlength="80" value="${s.teacherName}"></div>
        <div class="field"><label for="webUrl">Địa chỉ trang web (in trên phiếu đăng nhập)</label><input id="webUrl" type="url" maxlength="200" value="${s.webUrl}" placeholder="https://ten-cua-co.github.io/lop9a3/"><small class="help">Để trống: tự lấy địa chỉ đang mở.</small></div>
      </div></div>
      <div class="card"><h3>📅 Năm học & thi vào 10</h3><div class="form-grid">
        <div class="field half"><label for="yearStart">Ngày bắt đầu năm học (tuần 1)</label><input id="yearStart" type="date" value="${s.yearStart}"></div>
        <div class="field half"><label for="hk1End">Kết thúc học kì I</label><input id="hk1End" type="date" value="${s.hk1End}"></div>
        <div class="field half"><label for="hk2End">Kết thúc học kì II</label><input id="hk2End" type="date" value="${s.hk2End}"></div>
        <div class="field half"><label for="examDate">Ngày thi vào lớp 10 (để đếm ngược)</label><input id="examDate" type="date" value="${s.examDate}"><small class="help">Lấy theo kế hoạch chính thức của Sở GD&ĐT.</small></div>
        <div class="field"><label for="examName">Tên kỳ thi</label><input id="examName" maxlength="120" value="${s.examName}"></div>
      </div></div>
      <div class="card"><h3>👥 Tổ</h3><div class="form-grid">
        <div class="field half"><label for="groupCount">Số tổ</label><select id="groupCount">${[2, 3, 4, 5, 6, 7, 8].map((n) => html`<option value="${n}" ${n === Number(s.groupCount) ? 'selected' : ''}>${n} tổ</option>`)}</select></div>
        <div class="field half"></div>
        <div id="groupNames" class="form-grid" style="grid-column:1/-1">${groupInputs(Number(s.groupCount))}</div>
      </div></div>
      <div class="card"><h3>✅ Điểm danh & cảnh báo</h3><div class="form-grid">
        <div class="field"><span class="label">Các buổi học cần điểm danh</span><div class="row">${Object.entries(SESSIONS).map(([k, l]) => html`<label class="check"><input type="checkbox" data-sess="${k}" ${s.sessions?.includes(k) ? 'checked' : ''}> ${l}</label>`)}</div></div>
        <div class="field half"><label for="absenceWarn">Cảnh báo khi vắng từ (buổi/tháng)</label><input id="absenceWarn" type="number" min="1" max="20" value="${s.absenceWarn}"></div>
        <div class="field half"><label for="moodAlertDays">Cảnh báo khi buồn/lo lắng liên tiếp (ngày)</label><input id="moodAlertDays" type="number" min="2" max="14" value="${s.moodAlertDays}"></div>
      </div></div>
      <p class="form-err" id="setErr" hidden></p>
      <div class="sticky-actions"><button class="btn btn-primary btn-lg" type="submit">💾 Lưu cài đặt</button></div>
    </form>
    <div class="card" style="margin-top:14px"><h3>🔧 Thông tin kĩ thuật</h3>
      <p class="small">Dự án Firebase: <b>${USE_EMULATOR ? 'Giả lập trên máy (emulator)' : firebaseConfig.projectId}</b><br>Gmail quản trị (GVCN): <b class="pv">${ADMIN_EMAIL}</b></p>
      <p class="small muted">Muốn đổi Gmail quản trị: sửa <code>js/config.js</code> và dòng tương ứng trong <code>firestore.rules</code>, rồi dán lại quy tắc vào Firebase Console (xem README).</p></div>
  </div>`);
  const f = $('#setForm', el);
  $('#groupCount', el).addEventListener('change', (e) => {
    const cur = $$('[data-gname]', el).map((i) => i.value);
    s.groupNames = Array.from({ length: Number(e.target.value) }, (_, i) => cur[i] || `Tổ ${i + 1}`);
    setHTML($('#groupNames', el), groupInputs(Number(e.target.value)));
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = (id) => $(`#${id}`, el).value.trim();
    const err = $('#setErr', el); err.hidden = true;
    const sessions = $$('[data-sess]', el).filter((c) => c.checked).map((c) => c.dataset.sess);
    const fail = (m) => { err.textContent = m; err.hidden = false; };
    if (!v('className')) return fail('Hãy nhập tên lớp.');
    if (!sessions.length) return fail('Chọn ít nhất một buổi học.');
    if (v('hk1End') && v('yearStart') && v('hk1End') <= v('yearStart')) return fail('Ngày kết thúc học kì I phải sau ngày bắt đầu năm học.');
    if (v('hk2End') && v('hk1End') && v('hk2End') <= v('hk1End')) return fail('Ngày kết thúc học kì II phải sau học kì I.');
    if (v('webUrl') && !/^https?:\/\//.test(v('webUrl'))) return fail('Địa chỉ trang web phải bắt đầu bằng https://');
    const patch = {
      className: v('className'), schoolYear: v('schoolYear'), schoolName: v('schoolName'), teacherName: v('teacherName'), webUrl: v('webUrl'),
      yearStart: v('yearStart') ? weekOf(v('yearStart')) : s.yearStart, hk1End: v('hk1End'), hk2End: v('hk2End'), examDate: v('examDate'), examName: v('examName'),
      groupCount: Number(v('groupCount')), groupNames: $$('[data-gname]', el).map((i, n) => i.value.trim() || `Tổ ${n + 1}`),
      sessions, absenceWarn: Number(v('absenceWarn')) || 3, moodAlertDays: Number(v('moodAlertDays')) || 3
    };
    try { await saveSettings(patch); toast('Đã lưu cài đặt.'); window.dispatchEvent(new Event('app:settings')); } catch (er) { showError(er); }
  });
}
export { on };

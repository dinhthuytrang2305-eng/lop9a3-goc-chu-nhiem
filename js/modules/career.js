// 4.8 Hướng nghiệp lớp 9: hộ chiếu, trắc nghiệm Holland, thẻ nghề, thử một ngày, la bàn, con đường sau lớp 9, chọn môn lớp 10, tuyển sinh 10, kế hoạch, ước mơ.
import { serverTimestamp } from '../firebase.js';
import { html, setHTML, $, on, toast, showError, formDialog, emptyState, tabBar, todayKey, daysBetween, fmtDate, fmtDateTime, normalizeVN } from './ui.js';
import { state, list, getStudents, getContent, saveContent } from './store.js';
import { QUESTIONS, LIKERT, TYPES, ORDER, MAX, score, topCode } from './riasec.js';
import { radarChart, barChart } from './charts.js';
import { burst, originOf, celebrate, calmMode } from './fx.js';
import { CAREERS, fitOf, fitLabel, PATHS } from './careers-data.js';
import { getCareer, saveCareer } from './mybox.js';
import { viewSubjects } from './subject-pick.js';
import { viewPassport, viewCards, viewDays, compassCard, interviewCard, futureCard } from './career-play.js';

const THN_PATH = { emoji: '🧰', name: 'Trung học nghề (mới)', desc: 'Bậc học mới theo Luật Giáo dục nghề nghiệp 2025, có hiệu lực từ 01/01/2026, dành cho học sinh tốt nghiệp THCS: vừa học văn hóa, vừa học một nghề, cùng trình độ với THPT.',
  pros: ['Học văn hóa và học nghề trong cùng một chương trình', 'Được đăng kí dự thi tốt nghiệp THPT', 'Có thể học tiếp lên cao đẳng, đại học theo quy định liên thông'],
  cons: ['Còn mới, chưa phải nơi nào cũng có trường dạy', 'Phải chọn nghề sớm', 'Cần hỏi kĩ trường và Sở GD&ĐT về nghề đào tạo, thời gian học, học phí'] };
export const DEFAULT_PATHS = [
  { emoji: '🏫', name: 'Học lên THPT', desc: 'Thi tuyển vào lớp 10 trường THPT công lập (theo kế hoạch của Sở GD&ĐT) hoặc học trường THPT tư thục.',
    pros: ['Nền tảng kiến thức phổ thông rộng', 'Con đường phổ biến để học lên cao đẳng, đại học', 'Có thêm 3 năm để khám phá bản thân và chọn ngành'],
    cons: ['Trường công lập có chỉ tiêu, cần cạnh tranh', 'Áp lực học tập và thi cử khá lớn', 'Tốt nghiệp THPT chưa có nghề nếu không học tiếp'] },
  THN_PATH,
  { emoji: '📘', name: 'Giáo dục thường xuyên (GDTX)', desc: 'Học chương trình THPT tại trung tâm GDNN–GDTX; nhiều nơi kết hợp học văn hóa với học nghề.',
    pros: ['Áp lực đầu vào thấp hơn', 'Có thể vừa học văn hóa vừa học nghề', 'Vẫn được thi tốt nghiệp THPT và học lên cao'],
    cons: ['Cần tính tự giác cao', 'Ít hoạt động ngoại khóa hơn', 'Cần tìm hiểu kĩ chất lượng từng trung tâm'] },
  { emoji: '🛠️', name: 'Trung cấp / học nghề', desc: 'Học tại trường trung cấp, cao đẳng (hệ 9+), học nghề kết hợp văn hóa; có thể liên thông lên cao đẳng, đại học.',
    pros: ['Sớm có nghề, sớm đi làm và tự lập', 'Học thực hành nhiều, gắn với doanh nghiệp', 'Nhiều ngành kỹ thuật, dịch vụ đang cần người', 'Có thể học liên thông lên cao hơn'],
    cons: ['Cần chọn đúng ngành hợp với sở thích, năng lực', 'Muốn học đại học cần học bổ sung văn hóa hoặc liên thông', 'Cần tìm hiểu kĩ chất lượng trường và đầu ra'] }
];

export function countdown(examDate) {
  if (!examDate) return null;
  const d = daysBetween(todayKey(), examDate);
  return d;
}
export const countdownBox = (s) => {
  const d = countdown(s.examDate);
  if (d == null) return html`<p class="muted">Cô chưa nhập ngày thi vào 10.</p>`;
  if (d < 0) return html`<p>🎓 Kỳ thi đã diễn ra ngày ${fmtDate(s.examDate)}. Chúc các em thành công!</p>`;
  return html`<div class="countdown"><div class="cd-box"><b>${d}</b><small>ngày</small></div><div class="cd-box"><b>${Math.floor(d / 7)}</b><small>tuần</small></div><div class="cd-box"><b>${fmtDate(s.examDate).slice(0, 5)}</b><small>ngày thi</small></div></div>
    <p class="small muted" style="margin:6px 0 0">${s.examName || 'Kỳ thi vào lớp 10'}</p>`;
};

export async function render(ctx) {
  const { el, query } = ctx;
  const tabs = [['ho-chieu', '🛂 Hộ chiếu'], ['trac-nghiem', '🧩 Hiểu mình'], ['the-nghe', '🃏 Thẻ nghề'], ['mot-ngay', '🎬 Thử một ngày'], ['con-duong', '🧭 Sau lớp 9'], ['chon-mon', '🎒 Chọn môn lớp 10'], ['ke-hoach', '🎯 Kế hoạch'], ['uoc-mo', '💭 Ước mơ'], ['tuyen-sinh', '📣 Tuyển sinh 10']];
  const tab = tabs.some((t) => t[0] === query.get('tab')) ? query.get('tab') : 'ho-chieu';
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>🧭 Hướng nghiệp lớp 9</h2><p>Hiểu mình – biết nghề – chọn đường phù hợp.</p></div>
      ${['ho-chieu', 'ke-hoach', 'tuyen-sinh'].includes(tab) ? html`<div class="card soft" style="padding:10px 14px;min-width:260px"><b class="small">⏳ Đếm ngược thi vào 10</b>${countdownBox(state.settings)}</div>` : ''}</div>
    ${tabBar(tabs.map(([id, label]) => ({ id, label, href: `#/huong-nghiep?tab=${id}` })), tab)}
    <div id="tabBody"></div></div>`);
  const body = $('#tabBody', el);
  if (tab === 'ho-chieu') return viewPassport(ctx, body);
  if (tab === 'the-nghe') return viewCards(ctx, body);
  if (tab === 'mot-ngay') return viewDays(ctx, body);
  if (tab === 'con-duong') return viewPaths(ctx, body);
  if (tab === 'chon-mon') return viewSubjects(ctx, body);
  if (tab === 'tuyen-sinh') return viewAdmissions(ctx, body);
  if (tab === 'ke-hoach') return viewPlan(ctx, body);
  if (tab === 'uoc-mo') return viewDream(ctx, body);
  return viewTest(ctx, body);
}

// ---------- Trắc nghiệm ----------
function resultView(c) {
  const s = c.riasec || {};
  const top = (c.riasecTop || topCode(s)).split('');
  return html`<div class="grid">
    <div class="card"><h3>🧩 Nhóm nổi bật của em: <span style="color:var(--primary)">${top.join(' – ')}</span></h3>
      ${radarChart({ axes: ORDER.map((t) => ({ label: `${TYPES[t].emoji} ${TYPES[t].name}`, value: s[t] || 0 })), max: MAX, size: 320 })}
      <p class="small muted">Làm lúc ${fmtDateTime(c.riasecAt)} · Điểm tối đa mỗi nhóm: ${MAX}</p></div>
    <div class="stack">${top.map((t, i) => html`<div class="card ${i === 0 ? 'warm' : ''}"><h3>${i + 1}. ${TYPES[t].emoji} ${TYPES[t].name} (${t}) · ${s[t] || 0}/${MAX}</h3><p>${TYPES[t].desc}</p>
      <p class="small"><b>Gợi ý ngành nghề:</b> ${TYPES[t].jobs.join(' · ')}</p></div>`)}
      <p class="note">💡 Kết quả chỉ mang tính tham khảo, giúp em hiểu sở thích của mình. Hãy trao đổi thêm với bố mẹ, thầy cô và tìm hiểu thực tế các nghề nhé.</p></div>
    <div class="card span-2"><div class="card-head"><h3>🔥 Nghề hợp với sở thích của em</h3><a class="small" href="#/huong-nghiep?tab=the-nghe">Lật cả bộ thẻ</a></div>
      <div class="job-grid">${[...CAREERS].sort((a, b) => fitOf(b, s) - fitOf(a, s)).slice(0, 6).map((j) => html`<a class="job-tile" href="#/huong-nghiep?tab=the-nghe&nghe=${j.id}"><span class="job-emoji">${j.emoji}</span><b>${j.name}</b><small>${fitLabel(fitOf(j, s)).emoji} ${fitLabel(fitOf(j, s)).text}</small></a>`)}</div></div>
  </div>`;
}
async function viewTest(ctx, body) {
  const { user, isAdmin } = ctx;
  if (isAdmin) return testSummary(ctx, body);
  const c = await getCareer(user.studentId);
  if (c.riasec && ctx.query.get('lam') !== '1') {
    setHTML(body, html`${resultView(c)}<div class="center" style="margin-top:14px"><a class="btn" href="#/huong-nghiep?tab=trac-nghiem&lam=1">🔁 Làm lại trắc nghiệm</a></div>`);
    return;
  }
  // Mỗi lần một câu, bấm là sang câu sau. Bài làm dở được giữ trong phiên này để em quay lại làm tiếp.
  const KEY = `holland:${user.studentId}`; const N = QUESTIONS.length; let answers = [];
  try { answers = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter((x) => [0, 1, 2].includes(x)).slice(0, N); } catch { answers = []; }
  let i = Math.min(answers.length, N - 1); let busy = false;
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(answers)); } catch { /* máy không cho lưu */ } };
  const draw = () => {
    const full = answers.length === N;
    setHTML(body, html`<div class="card quiz" id="quiz"><div class="row-between"><b>🧩 Em có thích việc này không?</b><span class="small muted" id="qCount">${Math.min(i + 1, N)}/${N}</span></div>
      <div class="progress" style="margin:10px 0 18px"><span id="qProg" style="width:${(answers.length / N) * 100}%"></span></div>
      <p class="quiz-q" aria-live="polite">${QUESTIONS[i].text}</p>
      <div class="quiz-opts">${[...LIKERT].reverse().map(([v, l]) => html`<button class="quiz-opt ${answers[i] === v ? 'picked' : ''}" data-ans="${v}"><span aria-hidden="true">${l.split(' ')[0]}</span>${l.split(' ').slice(1).join(' ')}</button>`)}</div>
      <div class="row-between" style="margin-top:14px"><button class="btn btn-sm" data-prev ${i === 0 ? 'disabled' : ''}>← Câu trước</button>${full ? html`<button class="btn btn-primary" data-finish>✨ Xem kết quả</button>` : html`<span class="small muted">${answers.length ? 'Không có đáp án đúng hay sai.' : 'Chọn theo cảm nhận thật, khoảng 4 phút.'}</span>`}</div></div>`);
  };
  const finish = async () => {
    const r = score(answers); const top = topCode(r);
    try { await saveCareer(user, { riasec: r, riasecTop: top, riasecAt: serverTimestamp() }); sessionStorage.removeItem(KEY); toast('Đã lưu kết quả!'); ctx.go('#/huong-nghiep?tab=trac-nghiem'); } catch (err) { showError(err); }
  };
  draw();
  on(body, 'click', '[data-ans]', (e, t) => {
    if (busy) return; answers[i] = Number(t.dataset.ans); keep(); t.classList.add('picked'); busy = true;
    setTimeout(() => { busy = false; if (!t.isConnected) return; if (answers.length === N) { if (i === N - 1) return finish(); i++; } else i = answers.length; draw(); }, calmMode() ? 0 : 160);
  });
  on(body, 'click', '[data-prev]', () => { if (i > 0) { i--; draw(); } });
  on(body, 'click', '[data-finish]', finish);
}
async function testSummary(ctx, body) {
  const [students, careers] = await Promise.all([getStudents(), list('career')]);
  const done = careers.filter((c) => c.riasec);
  const firsts = ORDER.map((t) => done.filter((c) => (c.riasecTop || '')[0] === t).length);
  setHTML(body, html`<div class="stats" style="margin-bottom:12px">
      <div class="stat"><div class="stat-label">Đã làm trắc nghiệm</div><div class="stat-value">${done.length}/${students.length}</div><div class="stat-sub">${students.length ? Math.round((done.length / students.length) * 100) : 0}% học sinh</div></div></div>
    <div class="grid"><div class="card"><h3>📊 Nhóm nổi bật nhất của lớp</h3>
      ${barChart({ labels: ORDER.map((t) => `${TYPES[t].name}`), series: [{ name: 'Số em', values: firsts, color: 'var(--series-1)' }], height: 220 })}</div>
    <div class="card"><h3>🧑‍🎓 Kết quả từng em</h3><div class="table-wrap"><table class="table"><thead><tr><th>Học sinh</th><th>Mã Holland</th><th>Ước mơ</th></tr></thead><tbody>
      ${students.map((s) => { const c = careers.find((x) => x.studentId === s.id); return html`<tr><td>${s.name}</td><td>${c?.riasecTop ? html`<b>${c.riasecTop}</b>` : html`<span class="muted">chưa làm</span>`}</td><td>${c?.dreamJob || ''}</td></tr>`; })}
    </tbody></table></div></div></div>`);
}

// ---------- Con đường sau lớp 9 ----------
async function viewPaths(ctx, body) {
  const { isAdmin } = ctx;
  let data = await getContent('careerPaths', { paths: DEFAULT_PATHS });
  setHTML(body, html`<div id="cps"></div><h3 style="margin:18px 0 10px">🛤️ Các con đường sau lớp 9</h3><div id="ways"></div>`);
  compassCard(ctx, $('#cps', body));
  const hasThn = () => data.paths.some((p) => /trung học nghề/i.test(p.name));
  const draw = () => setHTML($('#ways', body), html`${isAdmin && !hasThn() ? html`<p class="note">Bản cô đã sửa chưa có đường học mới “${PATHS.thn.name}”. <button class="btn btn-sm" data-thn>＋ Thêm vào</button></p>` : ''}<div class="grid">${data.paths.map((p, i) => html`<div class="card path-card"><div style="font-size:34px">${p.emoji}</div><h3>${p.name}</h3><p>${p.desc}</p>
      <b class="pts-plus">👍 Ưu điểm</b><ul>${p.pros.map((x) => html`<li>${x}</li>`)}</ul><b class="pts-minus">⚠️ Cần cân nhắc</b><ul>${p.cons.map((x) => html`<li>${x}</li>`)}</ul>
      ${isAdmin ? html`<button class="btn btn-sm" data-edit="${i}">✏️ Sửa</button>` : ''}</div>`)}</div>
    <p class="note" style="margin-top:12px">💡 Không có con đường nào “tốt nhất” cho tất cả. Con đường phù hợp là con đường hợp với sở thích, năng lực và hoàn cảnh của em.</p>`);
  draw();
  on(body, 'click', '[data-thn]', async () => { const paths = [...data.paths.slice(0, 1), THN_PATH, ...data.paths.slice(1)]; try { await saveContent('careerPaths', { paths }); data.paths = paths; draw(); toast('Đã thêm Trung học nghề.'); } catch (err) { showError(err); } });
  on(body, 'click', '[data-edit]', async (e, t) => {
    const i = Number(t.dataset.edit); const p = data.paths[i];
    const v = await formDialog({ title: `Sửa: ${p.name}`, wide: true, fields: [
      { name: 'emoji', label: 'Biểu tượng', value: p.emoji, half: true, max: 4 }, { name: 'name', label: 'Tên', value: p.name, required: true, half: true, max: 100 },
      { name: 'desc', label: 'Mô tả', type: 'textarea', rows: 3, value: p.desc, max: 1000 },
      { name: 'pros', label: 'Ưu điểm (mỗi dòng một ý)', type: 'textarea', rows: 4, value: p.pros.join('\n'), max: 2000 },
      { name: 'cons', label: 'Cần cân nhắc (mỗi dòng một ý)', type: 'textarea', rows: 4, value: p.cons.join('\n'), max: 2000 }] });
    if (!v) return;
    const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
    data.paths[i] = { emoji: v.emoji, name: v.name, desc: v.desc, pros: lines(v.pros), cons: lines(v.cons) };
    try { await saveContent('careerPaths', { paths: data.paths }); draw(); toast('Đã lưu.'); } catch (err) { showError(err); }
  });
}

// ---------- Tuyển sinh lớp 10 ----------
async function viewAdmissions(ctx, body) {
  const { isAdmin } = ctx;
  let data = await getContent('admissions', { links: [], note: '' });
  const draw = () => setHTML(body, html`<div class="grid">
    <div class="card"><h3>📣 Thông tin tuyển sinh chính thức</h3>
      <p class="muted small">Lịch thi, môn thi, chỉ tiêu… thay đổi theo từng năm. Luôn xem tại nguồn chính thức của Sở GD&ĐT.</p>
      ${data.links.length ? html`<div class="list">${data.links.map((l, i) => html`<div class="list-item"><span style="font-size:20px">🔗</span><div class="li-main"><a class="li-title" href="${l.url}" target="_blank" rel="noopener noreferrer">${l.title}</a><div class="li-sub">${l.url}</div></div>${isAdmin ? html`<button class="icon-btn" data-del="${i}" aria-label="Xóa">🗑️</button>` : ''}</div>`)}</div>` : html`<p class="muted">Cô chưa thêm đường link nào.</p>`}
      ${isAdmin ? html`<button class="btn btn-primary btn-sm" style="margin-top:10px" data-act="add">＋ Thêm link nguồn chính thức</button>` : ''}</div>
    <div class="card warm"><h3>📝 Cô lưu ý</h3>${data.note ? html`<p style="white-space:pre-wrap">${data.note}</p>` : html`<p class="muted">Chưa có ghi chú.</p>`}${isAdmin ? html`<button class="btn btn-sm" data-act="note">✏️ Sửa ghi chú</button>` : ''}</div>
  </div>`);
  draw();
  if (!isAdmin) return;
  on(body, 'click', '[data-act="add"]', async () => {
    const v = await formDialog({ title: 'Thêm link nguồn chính thức', fields: [{ name: 'title', label: 'Tên', required: true, max: 150, placeholder: 'VD: Kế hoạch tuyển sinh lớp 10 năm học … – Sở GD&ĐT …' }, { name: 'url', label: 'Đường link', type: 'url', required: true, max: 500, placeholder: 'https://…' }],
      validate: (x) => (/^https?:\/\//i.test(x.url) ? null : 'Đường link phải bắt đầu bằng http:// hoặc https://') });
    if (!v) return;
    data.links.push(v);
    try { await saveContent('admissions', { links: data.links }); draw(); toast('Đã thêm.'); } catch (err) { showError(err); }
  });
  on(body, 'click', '[data-del]', async (e, t) => { data.links.splice(Number(t.dataset.del), 1); try { await saveContent('admissions', { links: data.links }); draw(); } catch (err) { showError(err); } });
  on(body, 'click', '[data-act="note"]', async () => {
    const v = await formDialog({ title: 'Ghi chú tuyển sinh', fields: [{ name: 'note', label: 'Nội dung', type: 'textarea', rows: 6, value: data.note, max: 3000 }] });
    if (!v) return; data.note = v.note;
    try { await saveContent('admissions', { note: v.note }); draw(); } catch (err) { showError(err); }
  });
}

// ---------- Kế hoạch ôn tập ----------
async function viewPlan(ctx, body) {
  const { user, isAdmin } = ctx;
  if (isAdmin) {
    const [students, careers] = await Promise.all([getStudents(), list('career')]);
    setHTML(body, html`<div class="card"><h3>🎯 Kế hoạch ôn tập của lớp</h3><div class="table-wrap"><table class="table"><thead><tr><th>Học sinh</th><th class="num">Điểm mục tiêu</th><th>Trường mơ ước</th><th class="num">Việc đã xong</th></tr></thead><tbody>
      ${students.map((s) => { const c = careers.find((x) => x.studentId === s.id) || {}; const tk = c.tasks || []; return html`<tr><td>${s.name}</td><td class="num">${c.targetScore ?? ''}</td><td>${c.dreamSchool || ''}</td><td class="num">${tk.length ? `${tk.filter((x) => x.done).length}/${tk.length}` : ''}</td></tr>`; })}
    </tbody></table></div></div>`);
    return;
  }
  let c = await getCareer(user.studentId);
  let tasks = c.tasks || [];
  const draw = () => setHTML(body, html`<div class="grid">
    <div class="card warm"><h3>🎯 Mục tiêu</h3>
      <div class="field"><label for="pTarget">Điểm mục tiêu (tổng điểm xét tuyển)</label><input id="pTarget" type="number" step="0.25" min="0" max="100" value="${c.targetScore ?? ''}"></div>
      <div class="field"><label for="pSchool">Trường mơ ước</label><input id="pSchool" maxlength="150" value="${c.dreamSchool || ''}" placeholder="VD: THPT …"></div>
      <button class="btn btn-primary" id="pSave">Lưu mục tiêu</button></div>
    <div class="card"><h3>✅ Việc cần làm (${tasks.filter((x) => x.done).length}/${tasks.length})</h3>
      <div class="progress" style="margin-bottom:10px"><span style="width:${tasks.length ? (tasks.filter((x) => x.done).length / tasks.length) * 100 : 0}%;background:var(--ok)"></span></div>
      <div class="stack" style="gap:6px">${tasks.map((t, i) => html`<div class="task-row ${t.done ? 'done' : ''}"><input type="checkbox" data-done="${i}" ${t.done ? 'checked' : ''} aria-label="Đánh dấu xong" style="width:22px;height:22px"><span class="task-text grow">${t.text}</span><button class="icon-btn" data-rm="${i}" aria-label="Xóa">✕</button></div>`)}</div>
      <form class="chat-box" id="tf"><input id="tText" maxlength="150" placeholder="VD: Ôn chuyên đề hàm số – thứ 3"><button class="btn btn-primary" type="submit">Thêm</button></form>
      ${!tasks.length ? html`<p class="muted small">Gợi ý: chia nhỏ từng chủ đề cần ôn, mỗi việc làm trong 1–2 buổi.</p>` : ''}</div>
  </div>`);
  draw();
  const persist = async (patch) => { try { await saveCareer(user, patch); c = { ...c, ...patch }; } catch (err) { showError(err); } };
  on(body, 'click', '#pSave', async () => {
    const v = $('#pTarget', body).value;
    await persist({ targetScore: v === '' ? null : Number(v), dreamSchool: $('#pSchool', body).value.trim() }); toast('Đã lưu mục tiêu. Cố lên em nhé! 💪');
  });
  on(body, 'submit', '#tf', async (e) => {
    e.preventDefault(); const text = $('#tText', body).value.trim(); if (!text) return;
    if (tasks.length >= 40) return toast('Tối đa 40 việc. Hãy xóa bớt việc đã xong.', 'err');
    tasks = [...tasks, { text, done: false }]; await persist({ tasks }); draw();
  });
  on(body, 'change', '[data-done]', async (e, t) => {
    const at = originOf(t); const checked = t.checked;
    tasks = tasks.map((x, i) => (i === Number(t.dataset.done) ? { ...x, done: checked } : x)); await persist({ tasks }); draw();
    if (checked && tasks.every((x) => x.done)) celebrate(); else if (checked) burst(at, ['⭐', '✅', '💪'], { count: 6 });
  });
  on(body, 'click', '[data-rm]', async (e, t) => { tasks = tasks.filter((_, i) => i !== Number(t.dataset.rm)); await persist({ tasks }); draw(); });
}

// ---------- Ước mơ của em ----------
async function viewDream(ctx, body) {
  const { user, isAdmin } = ctx;
  if (isAdmin) {
    const careers = (await list('career')).filter((c) => c.dreamJob);
    const groups = new Map();
    careers.forEach((c) => { const k = normalizeVN(c.dreamJob).trim(); if (!groups.has(k)) groups.set(k, { label: c.dreamJob, items: [] }); groups.get(k).items.push(c); });
    const sorted = [...groups.values()].sort((a, b) => b.items.length - a.items.length);
    setHTML(body, html`<div class="card"><div class="card-head"><h3>💭 Ước mơ nghề nghiệp của lớp (${careers.length} em đã chia sẻ)</h3><button class="btn btn-sm" id="btnPrint">🖨️ In</button></div>
      <p class="muted small">Dùng để lên kế hoạch chuyên đề hướng nghiệp, mời khách mời phù hợp.</p>
      ${sorted.length ? html`<div class="list">${sorted.map((g) => html`<div class="list-item"><div class="li-main"><div class="li-title">${g.label} <span class="chip chip-blue">${g.items.length} em</span></div>
        <div class="li-sub">${g.items.map((c) => `${c.name}${c.dreamReason ? ` – “${c.dreamReason}”` : ''}`).join(' · ')}</div></div></div>`)}</div>` : emptyState('💭', 'Chưa có em nào chia sẻ ước mơ.')}</div>`);
    $('#btnPrint', body).onclick = () => window.print();
    return;
  }
  const c = await getCareer(user.studentId);
  setHTML(body, html`<div class="grid"><div class="stack"><div class="card warm"><h3>💭 Ước mơ của em</h3><p class="muted">Em mơ ước làm nghề gì? Vì sao? Cô sẽ dựa vào đây để tổ chức các buổi hướng nghiệp phù hợp.</p>
    <div class="field"><label for="dJob">Nghề em mơ ước</label><input id="dJob" list="jobNames" maxlength="100" value="${c.dreamJob || ''}" placeholder="VD: Bác sĩ nhi khoa"><datalist id="jobNames">${CAREERS.map((j) => html`<option value="${j.name}"></option>`)}</datalist></div>
    <div class="field"><label for="dWhy">Vì sao em thích nghề này?</label><textarea id="dWhy" rows="4" maxlength="500">${c.dreamReason || ''}</textarea></div>
    <button class="btn btn-primary" id="dSave">💾 Lưu ước mơ</button></div><div id="ivBox"></div></div><div id="ftBox"></div></div>`);
  interviewCard(ctx, $('#ivBox', body), c);
  futureCard(ctx, $('#ftBox', body)).then(() => { const at = { 'phong-van': '#ivBox', thu: '#ftBox' }[ctx.query.get('o')]; if (at) $(at, body)?.scrollIntoView({ block: 'start' }); }).catch(showError);
  $('#dSave', body).onclick = async () => {
    try { await saveCareer(user, { dreamJob: $('#dJob', body).value.trim(), dreamReason: $('#dWhy', body).value.trim() }); toast('Đã lưu. Hãy nuôi dưỡng ước mơ của em nhé! 🌟'); } catch (err) { showError(err); }
  };
}

// Hướng nghiệp → Chọn môn lớp 10: trắc nghiệm 3 bước, gợi ý bộ môn, thử ghép tổ hợp; GVCN xem cả lớp, nhập tổ hợp của trường, đổi quy định.
import { html, setHTML, $, on, toast, showError, emptyState, modal, formDialog, confirmDelete } from './ui.js';
import { list, getStudents, getContent, saveContent } from './store.js';
import { barChart } from './charts.js';
import { burst, originOf, calmMode } from './fx.js';
import { getCareer, saveCareer } from './mybox.js';
import { SUBJECTS, RULES, DEFAULT_SETUP, ruleOf, poolOf, subjectOf, COMMON, LIKES, LIKE_OPTS, ABLE_OPTS, DOORS, doorById, LEVELS, doorLevel, scoreSubjects, suggest, fitPct, guessDirs, readPick, writePick, ASK_SCHOOL } from './subjects-data.js';

const URL = '#/huong-nghiep?tab=chon-mon';
export const getSetup = () => getContent('chonMon', DEFAULT_SETUP);
/** Dùng ở trang khác: lỗi mạng hay chưa có cài đặt thì lấy quy định đang áp dụng. */
export const getSetupSafe = () => getSetup().catch(() => DEFAULT_SETUP);
export { pickedNames, readPick } from './subjects-data.js';
const nameList = (ids, rule) => ids.map((id) => subjectOf(id, rule).name).join(', ');
const chips = (ids, rule) => ids.map((id) => { const s = subjectOf(id, rule); return html`<span class="chip">${s.emoji} ${s.short}</span>`; });

export async function viewSubjects(ctx, body) {
  const setup = await getSetup(); const again = ctx.query.get('lam') === '1';
  if (ctx.isAdmin && !again) return adminView(ctx, body, setup);
  const c = ctx.isAdmin ? {} : await getCareer(ctx.user.studentId); const mine = readPick(c);
  if (again) return quiz(ctx, body, setup, c);
  if (mine.ans) return result(ctx, body, setup, c, mine);
  return intro(body, setup);
}

function intro(body, setup) {
  const rule = ruleOf(setup);
  setHTML(body, html`<div class="card warm sp-intro"><h3>🎒 Lên lớp 10, em chọn môn nào?</h3>
      <p>Vào THPT, ai cũng học chung ${COMMON.slice(0, 4).join(', ')} và vài môn, hoạt động bắt buộc khác${rule.forced.length ? html`, thêm <b>${nameList(rule.forced, rule)}</b>` : ''}. Ngoài ra em được <b>tự chọn ${rule.n} trong ${poolOf(rule).length} môn</b>:</p>
      <div class="word-row">${poolOf(rule).map((s) => html`<span class="chip big">${s.emoji} ${subjectOf(s.id, rule).name}</span>`)}</div>
      <p>Bộ môn đã chọn thường theo em tới hết lớp 12, nên nghĩ kĩ từ bây giờ là vừa.</p>
      <ol class="sp-steps"><li><b>Em thích gì?</b> 18 câu, bấm là qua câu</li><li><b>Em học môn nào vững?</b> tự chấm thật lòng</li><li><b>Em nghĩ tới ngành nào?</b> chưa biết cũng không sao</li></ol>
      <a class="btn btn-primary btn-lg" href="${URL}&lam=1">🎒 Bắt đầu, khoảng 4 phút</a></div>
    ${setup.note ? html`<p class="note" style="margin-top:14px">📢 ${setup.note}</p>` : ''}`);
}

// ---------- Bài trắc nghiệm ----------
function quiz(ctx, body, setup, c) {
  const KEY = `chon-mon:${ctx.user.studentId || 'gv'}`; const N = LIKES.length; let st = {};
  try { st = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch { st = {}; }
  const ok = (v) => [0, 1, 2].includes(v);
  const like = (Array.isArray(st.like) ? st.like : []).filter(ok).slice(0, N); const able = SUBJECTS.map((_, k) => (ok(st.able?.[k]) ? st.able[k] : null));
  let dirs = Array.isArray(st.dirs) ? st.dirs.filter(doorById).slice(0, 2) : guessDirs(c); const guessed = !Array.isArray(st.dirs) && dirs.length > 0;
  let i = Math.min(like.length, N - 1); let step = like.length < N ? 1 : able.includes(null) ? 2 : 3; let busy = false;
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ like, able, dirs })); } catch { /* máy không cho lưu */ } };
  const head = (t, right, pct) => html`<div class="row-between"><b>${t}</b><span class="small muted" id="spCount">${right}</span></div><div class="progress" style="margin:10px 0 18px"><span style="width:${pct}%"></span></div>`;
  const draw = () => {
    if (step === 1) {
      setHTML(body, html`<div class="card quiz">${head('Bước 1/3 · Em có thích việc này không?', `${i + 1}/${N}`, (like.length / N) * 60)}<p class="quiz-q" aria-live="polite">${LIKES[i][1]}</p>
        <div class="quiz-opts">${LIKE_OPTS.map(([v, e, l]) => html`<button class="quiz-opt ${like[i] === v ? 'picked' : ''}" data-like="${v}"><span aria-hidden="true">${e}</span>${l}</button>`)}</div>
        <div class="row-between" style="margin-top:14px"><button class="btn btn-sm" data-prev ${i ? '' : 'disabled'}>← Câu trước</button>${like.length === N ? html`<button class="btn btn-primary btn-sm" data-step="2">Sang bước 2 →</button>` : html`<span class="small muted">Chọn theo việc em thích, đừng nghĩ tới điểm.</span>`}</div></div>`);
    } else if (step === 2) {
      const n = able.filter((x) => x != null).length;
      setHTML(body, html`<div class="card quiz">${head('Bước 2/3 · Hiện em học thế nào?', `${n}/${able.length}`, 60 + (n / able.length) * 25)}<p class="muted small">So với chính em, không so với bạn. Chỉ em và cô xem được.</p>
        ${SUBJECTS.map((s, k) => html`<div class="rate" role="group" aria-label="${s.name}"><div><b>${s.emoji} ${s.name}</b><small>${s.now}</small></div><div class="rate-row">${ABLE_OPTS.map(([v, e, l]) => html`<button class="opt ${able[k] === v ? 'picked' : ''}" data-able="${k}" data-v="${v}" aria-pressed="${able[k] === v}"><span aria-hidden="true">${e}</span> ${l}</button>`)}</div></div>`)}
        <div class="row-between"><button class="btn btn-sm" data-step="1">← Bước 1</button><button class="btn btn-primary" data-step="3" ${n < able.length ? 'disabled' : ''}>${n < able.length ? `Còn ${able.length - n} môn` : 'Sang bước 3 →'}</button></div></div>`);
    } else {
      setHTML(body, html`<div class="card quiz">${head('Bước 3/3 · Sau này em nghĩ tới hướng nào?', `${dirs.length}/2`, 90)}<p class="muted small">Chọn 1 hoặc 2 hướng.${guessed ? ' Web đã chọn sẵn theo ước mơ và thẻ nghề của em, em cứ đổi nếu chưa đúng.' : ''}</p>
        <div class="dir-grid">${DOORS.map((d) => html`<button class="signal" data-dir="${d.id}" aria-pressed="${dirs.includes(d.id)}"><span>${d.emoji}</span>${d.name}</button>`)}<button class="signal" data-dir="" aria-pressed="${!dirs.length}"><span>🤔</span>Em chưa biết</button></div>
        <div class="row-between"><button class="btn btn-sm" data-step="2">← Bước 2</button><button class="btn btn-primary btn-lg" data-finish>✨ Xem kết quả</button></div></div>`);
    }
  };
  const stay = () => { const y = scrollY; draw(); scrollTo(0, y); };
  draw();
  on(body, 'click', '[data-like]', (e, t) => {
    if (busy || step !== 1) return; like[i] = Number(t.dataset.like); keep(); t.classList.add('picked'); busy = true;
    setTimeout(() => { busy = false; if (!t.isConnected) return; if (like.length === N) { if (i === N - 1) { step = 2; draw(); body.scrollIntoView({ block: 'start' }); return; } i++; } else i = like.length; draw(); }, calmMode() ? 0 : 160);
  });
  on(body, 'click', '[data-prev]', () => { if (i) { i--; draw(); } });
  on(body, 'click', '[data-able]', (e, t) => { able[Number(t.dataset.able)] = Number(t.dataset.v); keep(); stay(); });
  on(body, 'click', '[data-step]', (e, t) => { step = Number(t.dataset.step); if (step === 1) i = 0; draw(); body.scrollIntoView({ block: 'start' }); });
  on(body, 'click', '[data-dir]', (e, t) => { const d = t.dataset.dir; if (!d) dirs = []; else if (dirs.includes(d)) dirs = dirs.filter((x) => x !== d); else dirs = [...dirs, d].slice(-2); keep(); stay(); });
  on(body, 'click', '[data-finish]', async (e, t) => {
    const ans = { like: [...like], able: [...able], dirs: [...dirs] };
    if (ctx.isAdmin) { try { sessionStorage.removeItem(KEY); } catch { /* bỏ qua */ } return result(ctx, body, setup, {}, { ans, picked: [] }); }
    t.disabled = true;
    try {
      const now = await getCareer(ctx.user.studentId); const w = await saveCareer(ctx.user, { done: writePick(now.done, { ans, picked: readPick(now).picked }) });
      try { sessionStorage.removeItem(KEY); } catch { /* bỏ qua */ }
      toast(w === 'may' ? 'Đã lưu trên máy này.' : 'Đã lưu kết quả!'); ctx.go(URL);
    } catch (err) { t.disabled = false; showError(err); }
  });
}

// ---------- Kết quả & thử ghép tổ hợp ----------
function result(ctx, body, setup, c, { ans, picked }) {
  const rule = ruleOf(setup); const ranked = scoreSubjects(ans, rule); const best = suggest(ranked, rule); const S = (id) => subjectOf(id, rule);
  const dirs = ans.dirs.map(doorById); let saved = picked.filter((id) => !rule.forced.includes(id)); const outdated = picked.length > 0 && (saved.length !== picked.length || saved.length !== rule.n);
  let cur = saved.length ? saved.slice(0, rule.n) : [...best];
  const weak = best.filter((_, k) => ranked[k].pct < 40); const near = ranked.slice(rule.n).filter((s) => ranked[rule.n - 1].pct - s.pct <= 3);
  const lack = dirs.map((d) => ({ d, ...doorLevel(d, best, rule) })).filter((x) => x.missing.length);
  const combos = (setup.combos || []).map((k) => ({ ...k, subjects: (k.subjects || []).filter((id) => ranked.some((s) => s.id === id)) })).filter((k) => k.subjects.length).map((k) => ({ ...k, pct: fitPct(ranked, k.subjects) })).sort((a, b) => b.pct - a.pct);
  setHTML(body, html`${ctx.isAdmin ? html`<p class="note">👀 Cô đang làm thử, kết quả này không được lưu. <a href="${URL}">Về bảng của cô</a></p>` : ''}
    <div class="card warm"><h3>🎒 ${rule.n} môn hợp với em nhất lúc này</h3><div class="sp-best">${best.map((id, k) => { const s = ranked[k]; return html`<div class="sp-tile"><span aria-hidden="true">${s.emoji}</span><b>${S(id).name}</b><small>${s.pct < 40 ? '🤔 Chưa rõ, cân nhắc thêm' : s.tags.slice(0, 2).join(' · ') || '🙂 Khá đều'}</small></div>`; })}</div>
      ${dirs.length ? html`<p style="margin-bottom:0">🎯 Hướng em chọn: ${dirs.map((d) => `${d.emoji} ${d.name}`).join(' và ')}.</p>` : html`<p style="margin-bottom:0">🤔 Em chưa chọn hướng ngành, nên web chỉ tính theo sở thích và sức học. Lật vài <a href="#/huong-nghiep?tab=the-nghe">thẻ nghề</a> rồi quay lại nhé.</p>`}
      ${weak.length ? html`<p class="sp-hint">🔎 Web khá chắc về ${rule.n - weak.length ? `${rule.n - weak.length} môn đầu` : 'rất ít môn'}. ${weak.length} môn còn lại chưa nổi bật, em nên chọn theo tổ hợp của trường và hướng ngành.</p>` : ''}${near.length > 2 ? html`<p class="sp-hint">⚖️ Nhiều môn của em đang <b>ngang điểm nhau</b>, nên kết quả này chưa phân định rõ. Em dựa thêm vào hướng ngành, tổ hợp của trường và ý kiến thầy cô bộ môn.</p>` : near.length ? html`<p class="sp-hint">🤏 Sát nút: <b>${near.map((s) => S(s.id).name).join(', ')}</b> cũng gần bằng môn cuối.</p>` : ''}
      ${lack.map(({ d, missing }) => html`<p class="note" style="margin:12px 0 0">⚠️ Hướng <b>${d.name}</b> hay cần <b>${missing.map((g) => g.map((x) => S(x).name).join(' hoặc ')).join(' và ')}</b>, nhưng môn này chưa nằm trong nhóm đầu của em. Em thử ghép ở dưới rồi hỏi cô trước khi chốt.</p>`)}</div>
    <div class="grid" style="margin-top:14px"><div class="card" id="build"></div>
      <div class="stack"><div class="card"><h3>📊 Mức hợp của từng môn</h3><div class="stack" style="gap:10px">${ranked.map((s) => html`<div class="sp-row"><div class="way"><span>${s.emoji} ${S(s.id).short}</span><div class="progress"><span style="width:${s.pct}%"></span></div><small>${s.pct}%</small></div>${s.tags.length ? html`<small class="muted">${s.tags.join(' · ')}</small>` : ''}</div>`)}</div>
        <details class="vd-help" style="margin-top:12px"><summary>Lên THPT, mỗi môn học gì?</summary><ul class="ask-list">${ranked.map((s) => html`<li><b>${S(s.id).name}:</b> ${s.learn}</li>`)}</ul></details></div></div></div>
    <div class="card" style="margin-top:14px"><h3>🏫 Tổ hợp của các trường</h3>${combos.length ? html`<p class="muted small">Cô đã nhập các tổ hợp này. Web xếp từ hợp với em nhất.</p><div class="stack" style="gap:10px">${combos.map((k, i) => html`<div class="sp-combo"><div class="grow"><b>${k.school}</b>${k.name ? html` · ${k.name}` : ''}<div class="word-row" style="margin-top:6px">${chips(k.subjects, rule)}${k.subjects.length < rule.n ? html`<span class="chip chip-yellow">＋ ${rule.n - k.subjects.length} môn tự chọn</span>` : ''}</div>${k.note ? html`<small class="muted">${k.note}</small>` : ''}</div><div class="sp-fit"><b>${k.pct}%</b><small>hợp</small></div><button class="btn btn-sm" data-try="${i}">Thử ghép</button></div>`)}</div>` : html`<p class="muted">Mỗi trường THPT mở vài tổ hợp riêng, không phải trường nào cũng đủ các môn. Khi biết tổ hợp của trường gần mình, cô sẽ nhập vào đây để web so giúp em.</p>`}</div>
    <div class="grid" style="margin-top:14px"><div class="card"><h3>❓ Hỏi trường trước khi đăng kí</h3><ol class="ask-list">${ASK_SCHOOL.map((q) => html`<li>${q}</li>`)}</ol><button class="btn btn-sm" data-copy>📋 Chép kết quả và câu hỏi</button></div>
      <div class="card"><h3>📌 Em cần biết</h3><ul class="ask-list"><li><b>Ai cũng học:</b> ${COMMON.join(', ')}${rule.forced.length ? `, ${nameList(rule.forced, rule)}` : ''}.</li><li><b>Thi tốt nghiệp THPT hiện nay:</b> Toán, Văn và 2 môn em tự chọn trong các môn đã học.</li><li><b>Đổi môn:</b> chỉ xét vào cuối năm học, em phải tự học bù phần còn thiếu và được hiệu trưởng đồng ý.</li><li><b>Tổ hợp xét tuyển đại học</b> do từng trường công bố mỗi năm. Tới lúc em thi có thể đã khác.</li><li><b>Học GDTX hoặc học nghề:</b> cách chọn môn khác THPT, em hỏi trung tâm hoặc trường.</li></ul></div></div>
    ${setup.note ? html`<p class="note" style="margin-top:14px">📢 ${setup.note}</p>` : ''}
    <p class="note" style="margin-top:14px">💡 Bài này chỉ gợi ý, không quyết định thay em. Hãy nói chuyện với bố mẹ, thầy cô bộ môn và cô chủ nhiệm.</p>
    <div class="center" style="margin-top:14px"><a class="btn" href="${URL}&lam=1">🔁 Làm lại</a></div>`);
  const box = $('#build', body);
  const draw = () => {
    const full = cur.length === rule.n; const lv = DOORS.map((d) => ({ d, ...doorLevel(d, cur, rule) })); const same = saved.length === cur.length && cur.every((x) => saved.includes(x));
    const exam = cur.filter((id) => S(id).exam).map((id) => S(id).name);
    setHTML(box, html`<div class="card-head"><h3>🧩 Thử ghép tổ hợp</h3><span class="chip ${full ? 'chip-green' : ''}" id="spN">${cur.length}/${rule.n} môn</span></div>
      <p class="muted small">Bấm để thêm, bớt môn và xem cánh cửa nào mở ra.</p>
      ${outdated ? html`<p class="note">Quy định chọn môn đã đổi từ lần em lưu. Em ghép lại cho đủ ${rule.n} môn nhé.</p>` : ''}
      <div class="word-row">${poolOf(rule).map((s) => html`<button class="word" data-s="${s.id}" aria-pressed="${cur.includes(s.id)}">${s.emoji} ${S(s.id).short}</button>`)}</div>
      ${!full ? html`<p class="muted">Chọn thêm ${rule.n - cur.length} môn để xem.</p>` : html`<p class="sp-sum"><b>${fitPct(ranked, cur)}%</b> hợp với em · thi tốt nghiệp chọn 2 trong: Ngoại ngữ, Lịch sử${exam.length ? `, ${exam.join(', ')}` : ''}${rule.forced.length ? `, ${nameList(rule.forced, rule)}` : ''}</p>
        ${[3, 2, 1].map((n) => { const g = lv.filter((x) => x.level === n); return g.length ? html`<div class="door-group"><b>${LEVELS[n].emoji} ${LEVELS[n].name}</b><div class="word-row">${g.map((x) => html`<button class="word ${dirs.includes(x.d) ? 'mine' : ''}" data-door="${x.d.id}">${dirs.includes(x.d) ? '⭐ ' : ''}${x.d.emoji} ${x.d.name}</button>`)}</div></div>` : ''; })}
        <p class="small muted">Bấm vào từng ngành để xem vì sao.${dirs.length ? ' ⭐ là hướng em chọn.' : ''}</p>`}
      ${ctx.isAdmin ? '' : html`<button class="btn btn-primary btn-block" data-save ${full && !same ? '' : 'disabled'}>${same && full ? '✔ Đây là bộ môn em đã chọn' : '💾 Lưu bộ môn này'}</button>`}`);
  };
  draw();
  const toggle = (id) => { if (cur.includes(id)) cur = cur.filter((x) => x !== id); else if (cur.length >= rule.n) { toast(`Đủ ${rule.n} môn rồi. Em bỏ bớt một môn trước nhé.`, 'err'); return; } else cur = [...cur, id]; draw(); };
  on(body, 'click', '[data-s]', (e, t) => toggle(t.dataset.s));
  on(body, 'click', '[data-try]', (e, t) => { cur = combos[Number(t.dataset.try)].subjects.slice(0, rule.n); draw(); box.scrollIntoView({ block: 'start', behavior: calmMode() ? 'auto' : 'smooth' }); });
  on(body, 'click', '[data-door]', (e, t) => { const d = doorById(t.dataset.door); const x = doorLevel(d, cur, rule); modal({ title: `${d.emoji} ${d.name}`, body: html`<p><b>${LEVELS[x.level].emoji} ${LEVELS[x.level].name}.</b> ${LEVELS[x.level].text}</p>${x.missing.length ? html`<p>Môn hay cần mà bộ này chưa có: <b>${x.missing.map((g) => g.map((y) => S(y).name).join(' hoặc ')).join('; ')}</b>.</p>` : ''}${d.note ? html`<p>${d.note}</p>` : ''}<p><b>Một số tổ hợp xét tuyển thường gặp:</b></p><ul>${d.sets.map((y) => html`<li>${y}</li>`)}</ul><p class="small muted">Mỗi trường đại học tự công bố tổ hợp từng năm. Em xem đề án tuyển sinh của trường mình thích.</p>` }); });
  on(body, 'click', '[data-save]', async (e, t) => {
    const at = originOf(t); t.disabled = true;
    try { const now = await getCareer(ctx.user.studentId); await saveCareer(ctx.user, { done: writePick(now.done, { ans: readPick(now).ans || ans, picked: cur }) }); saved = [...cur]; draw(); burst(at, ['🎒', '✨', '📚']); toast('Đã lưu bộ môn em chọn. Cô chủ nhiệm cũng thấy để tư vấn thêm cho em.'); } catch (err) { draw(); showError(err); }
  });
  on(body, 'click', '[data-copy]', async () => {
    const text = [`CHỌN MÔN LỚP 10 – ${ctx.user.displayName}`, `${rule.n} môn hợp nhất: ${nameList(best, rule)}`, `Bộ môn em đang chọn: ${nameList(cur, rule)}`, dirs.length ? `Hướng ngành: ${dirs.map((d) => d.name).join('; ')}` : 'Hướng ngành: chưa rõ', '', 'Câu hỏi khi đến trường THPT:', ...ASK_SCHOOL.map((q, i) => `${i + 1}. ${q}`)].join('\n');
    try { await navigator.clipboard.writeText(text); toast('Đã chép. Em dán vào tin nhắn gửi bố mẹ được nhé.'); } catch { toast('Máy không cho chép. Em chụp màn hình nhé.', 'err'); }
  });
}

// ---------- GVCN ----------
async function adminView(ctx, body, setup0) {
  const [students, careers] = await Promise.all([getStudents(), list('career')]); let setup = setup0; const by = new Map(careers.map((c) => [c.studentId, c]));
  const save = async (patch) => { try { await saveContent('chonMon', patch); setup = { ...setup, ...patch }; draw(); toast('Đã lưu.'); } catch (err) { showError(err); } };
  const draw = () => {
    const rule = ruleOf(setup); const pool = poolOf(rule);
    const rows = students.map((s) => { const p = readPick(by.get(s.id)); const best = p.ans ? suggest(scoreSubjects(p.ans, rule), rule) : []; return { s, p, best, picked: p.picked.filter((id) => !rule.forced.includes(id)) }; });
    const done = rows.filter((r) => r.p.ans); const chosen = rows.filter((r) => r.picked.length); const use = (r) => (r.picked.length ? r.picked : r.best);
    setHTML(body, html`<div class="stats stats-4" style="margin-bottom:12px"><div class="stat"><div class="stat-label">Đã làm trắc nghiệm</div><div class="stat-value">${done.length}/${students.length}</div></div><div class="stat"><div class="stat-label">Đã chốt bộ môn</div><div class="stat-value">${chosen.length}/${students.length}</div></div></div>
      <div class="grid"><div class="card"><h3>📊 Môn các em nghiêng về</h3><p class="muted small">Đếm theo bộ môn em đã chốt; em chưa chốt thì tính theo gợi ý của web.</p>${done.length ? barChart({ labels: pool.map((s) => ({ cn: 'CN', mt: 'MT', ktpl: 'KTPL' }[s.id] || s.short)), series: [{ name: 'Số em', values: pool.map((s) => done.filter((r) => use(r).includes(s.id)).length), color: 'var(--series-1)' }], height: 230 }) : emptyState('🎒', 'Chưa có em nào làm bài.')}</div>
        <div class="card" id="setup"><h3>⚙️ Quy định chọn môn</h3><div class="field"><label for="spRule">Web đang tính theo</label><select id="spRule">${Object.entries(RULES).map(([k, r]) => html`<option value="${k}" ${k === (RULES[setup.rule] ? setup.rule : 'nay') ? 'selected' : ''}>${r.label}</option>`)}</select></div>
          <p class="small muted">Khi Bộ có quyết định chính thức, cô chỉ cần chọn lại ở đây. Bài các em đã làm được tính lại ngay, không phải làm lại.</p>
          <p class="note">📢 ${setup.note || 'Chưa có lời nhắn.'}</p><div class="row" style="flex-wrap:wrap"><button class="btn btn-sm" data-note>✏️ Sửa lời nhắn cho học sinh</button><a class="btn btn-sm" href="${URL}&lam=1">👀 Làm thử như học sinh</a></div></div></div>
      <div class="card" style="margin-top:14px"><div class="card-head"><h3>🏫 Tổ hợp môn của các trường THPT</h3><button class="btn btn-primary btn-sm" data-add>＋ Thêm tổ hợp</button></div><p class="muted small">Cô nhập theo thông báo của trường. Web sẽ xếp tổ hợp nào hợp nhất với từng em.</p>
        ${(setup.combos || []).length ? html`<div class="stack" style="gap:10px">${setup.combos.map((k, i) => html`<div class="sp-combo"><div class="grow"><b>${k.school}</b>${k.name ? html` · ${k.name}` : ''}<div class="word-row" style="margin-top:6px">${chips(k.subjects, rule)}</div>${k.note ? html`<small class="muted">${k.note}</small>` : ''}</div><button class="icon-btn" data-edit="${i}" aria-label="Sửa ${k.school} ${k.name || ''}">✏️</button><button class="icon-btn" data-del="${i}" aria-label="Xóa ${k.school} ${k.name || ''}">🗑️</button></div>`)}</div>` : html`<p class="muted" style="margin-bottom:0">Chưa có tổ hợp nào.</p>`}</div>
      <div class="card" style="margin-top:14px"><h3>🧑‍🎓 Từng em</h3><div class="table-wrap"><table class="table"><thead><tr><th>Học sinh</th><th>Hướng ngành</th><th>Web gợi ý</th><th>Em đã chốt</th></tr></thead><tbody>
        ${rows.map((r) => html`<tr><td>${r.s.name}</td><td>${r.p.ans ? r.p.ans.dirs.map((d) => doorById(d).name).join('; ') || html`<span class="muted">chưa rõ</span>` : ''}</td><td>${r.p.ans ? r.best.map((id) => subjectOf(id, rule).short).join(', ') : html`<span class="muted">chưa làm</span>`}</td><td>${r.picked.length ? html`<b>${r.picked.map((id) => subjectOf(id, rule).short).join(', ')}</b>${r.picked.length !== rule.n ? ' ⚠️ cần ghép lại' : ''}` : ''}</td></tr>`)}</tbody></table></div></div>`);
  };
  const editCombo = async (k) => {
    const rule = ruleOf(setup); const pool = poolOf(rule);
    const v = await formDialog({ title: k ? 'Sửa tổ hợp' : 'Thêm tổ hợp của trường', wide: true, intro: `Đánh dấu các môn trong tổ hợp (tối đa ${rule.n}). Nếu trường cho em tự chọn thêm một môn thì đánh dấu ít hơn.`, fields: [
      { name: 'school', label: 'Trường', required: true, half: true, max: 100, value: k?.school, placeholder: 'VD: THPT …' }, { name: 'name', label: 'Tên tổ hợp', half: true, max: 60, value: k?.name, placeholder: 'VD: Tổ hợp 1' },
      ...pool.map((s) => ({ name: `m_${s.id}`, type: 'checkbox', half: true, label: s.name, checkLabel: `${s.emoji} ${subjectOf(s.id, rule).name}`, value: k?.subjects?.includes(s.id) })), { name: 'note', label: 'Ghi chú', max: 200, value: k?.note, placeholder: 'VD: chuyên đề Toán, Lí, Hóa' }],
    validate: (x) => { const n = pool.filter((s) => x[`m_${s.id}`]).length; return n < 2 ? 'Hãy đánh dấu ít nhất 2 môn.' : n > rule.n ? `Chỉ chọn tối đa ${rule.n} môn.` : null; } });
    return v && { school: v.school, name: v.name, note: v.note, subjects: pool.filter((s) => v[`m_${s.id}`]).map((s) => s.id) };
  };
  draw();
  on(body, 'change', '#spRule', (e, t) => save({ rule: t.value }));
  on(body, 'click', '[data-note]', async () => { const v = await formDialog({ title: 'Lời nhắn cho học sinh', fields: [{ name: 'note', label: 'Nội dung (để trống nếu không cần)', type: 'textarea', rows: 6, max: 1000, value: setup.note }] }); if (v) save({ note: v.note }); });
  on(body, 'click', '[data-add]', async () => { if ((setup.combos || []).length >= 60) return toast('Tối đa 60 tổ hợp.', 'err'); const k = await editCombo(); if (k) save({ combos: [...(setup.combos || []), k] }); });
  on(body, 'click', '[data-edit]', async (e, t) => { const i = Number(t.dataset.edit); const k = await editCombo(setup.combos[i]); if (k) save({ combos: setup.combos.map((x, j) => (j === i ? k : x)) }); });
  on(body, 'click', '[data-del]', async (e, t) => { const i = Number(t.dataset.del); if (await confirmDelete(`tổ hợp “${setup.combos[i].school} ${setup.combos[i].name || ''}”`)) save({ combos: setup.combos.filter((_, j) => j !== i) }); });
}

// Mục Tư vấn tâm lí: vườn cảm xúc, trạm sạc tinh thần (các công cụ 1–5 phút) và tình huống "Nếu là em…".
// Những gì em viết ở Thả thuyền giấy, Đổi góc nhìn, Gỡ rối 5 phút không được lưu. Hũ điều vui và Thẻ bình an nằm trong sổ tay riêng.
import { html, setHTML, $, on, toast, showError, modal, fmtDate, weekdayName, clamp, confirmDelete } from './ui.js';
import { moodOf } from './store.js';
import { burst, originOf, calmMode } from './fx.js';
import { riskCheck, safetyBox } from './risk.js';
import { loadBox, updateBox, boxNote } from './mybox.js';
import { TOOLS, FEELINGS, GROUND, STRETCH, THOUGHTS, SAFE_CARD, JOY_HINTS, SCENES, LEVELS } from './care-data.js';

const url = (extra = '') => `#/tam-li?tab=tram-sac${extra}`;
const toolHref = (id) => TOOLS[id].href || url(`&ct=${id}`);
export const toolCard = (id) => { const t = TOOLS[id]; return html`<a class="tool-card" href="${toolHref(id)}"><span class="tool-emoji" aria-hidden="true">${t.emoji}</span><b>${t.name}</b><small>${t.desc}</small><span class="chip">⏱ ${t.time}</span></a>`; };
const safety = (intro) => modal({ title: '💛 Cô ở đây', body: safetyBox(intro), actions: html`<button class="btn" data-close>Đóng</button><a class="btn btn-primary" href="#/khi-em-can">💌 Viết cho cô</a>` });

// ---------- Vườn cảm xúc ----------
const PLANT = { 5: ['🌻', 'Hoa hướng dương mọc từ một ngày rất vui'], 4: ['🌷', 'Hoa tulip mọc từ một ngày vui'], 3: ['🌿', 'Khóm lá xanh của một ngày bình thường'], 2: ['🌵', 'Cây xương rồng: lo lắng mà vẫn đứng vững'], 1: ['🍄', 'Cây nấm: chỉ mọc sau những ngày mưa'] };
const STAGE = [[60, '🌳 Khu rừng nhỏ'], [30, '🏡 Khu vườn xanh'], [12, '🌼 Luống hoa'], [4, '🌱 Mảnh vườn mới'], [0, '🪴 Chậu cây đầu tiên']];
export function gardenCard(moods) {
  const n = moods.length; const last = [...moods].sort((a, b) => a.date.localeCompare(b.date)).slice(-28); const [need, stage] = STAGE.find(([k]) => n >= k);
  const next = [...STAGE].reverse().find(([k]) => k > need);
  return html`<div class="card garden-card"><div class="card-head"><h3>🌱 Vườn cảm xúc của em</h3>${n ? html`<span class="chip chip-green">${stage}</span>` : ''}</div>
    <div class="garden"><span class="g-sun" aria-hidden="true">☀️</span><span class="g-cloud" aria-hidden="true">☁️</span><div class="g-soil">${last.length ? last.map((m, i) => html`<button class="plant" data-plant="${m.date}" style="--i:${i}" title="${weekdayName(m.date)} ${fmtDate(m.date)}: ${moodOf(m.mood).label}" aria-label="${weekdayName(m.date)} ${fmtDate(m.date)}: ${moodOf(m.mood).label}">${PLANT[m.mood][0]}</button>`) : html`<p>Chọn cảm xúc hôm nay để gieo hạt đầu tiên.</p>`}</div></div>
    <p class="small" id="plantInfo" role="status">${n ? 'Chạm vào từng cây để xem lại ngày hôm đó.' : ''}</p>
    <p class="small muted" style="margin:0">Cảm xúc nào cũng làm vườn lớn lên, kể cả ngày buồn.${n ? ` Em đã gieo ${n} cây${next ? `, thêm ${next[0] - n} cây nữa là thành ${next[1]}` : ''}.` : ''}</p></div>`;
}
export function bindGarden(root, moods) {
  on(root, 'click', '[data-plant]', (e, t) => {
    const m = moods.find((x) => x.date === t.dataset.plant); if (!m) return;
    root.querySelectorAll('.plant.on').forEach((x) => x.classList.remove('on')); t.classList.add('on');
    setHTML($('#plantInfo', root), html`<b>${weekdayName(m.date)}, ${fmtDate(m.date)}</b>: ${moodOf(m.mood).emoji} ${moodOf(m.mood).label}${m.note ? html` · “${m.note}”` : ''}<br><span class="muted">${PLANT[m.mood][1]}.</span>`);
  });
}
/** Gợi ý ngay sau khi em chọn "buồn" hoặc "lo lắng". */
export const careStrip = (mood) => (mood && mood <= 2 ? html`<div class="care-strip"><b>💛 Mình làm gì đó nhẹ nhàng cho em lúc này nhé?</b><div class="tool-row">${(mood === 1 ? ['hu', 'tho', 'the'] : ['tho', 'neo', 'thuyen']).map((id) => html`<a class="btn btn-sm" href="${toolHref(id)}">${TOOLS[id].emoji} ${TOOLS[id].name}</a>`)}<a class="btn btn-sm btn-primary" href="#/khi-em-can?mo=tin-hieu">📡 Báo cho cô biết</a></div></div>` : '');

// ---------- Trạm sạc ----------
export async function viewStation(ctx, body) {
  const tool = ctx.query.get('ct'); if (VIEWS[tool]) return openTool(ctx, body, tool);
  const f = FEELINGS.find((x) => x.id === ctx.query.get('cx'));
  setHTML(body, html`${f ? html`<div class="card warm feel-card"><div class="row-between"><h3>${f.emoji} Em đang thấy ${f.name.toLowerCase()}</h3><a class="btn btn-sm" href="${url()}">Chọn lại</a></div>
      <p>${f.say}</p><p class="small" style="margin-bottom:6px"><b>Gọi tên kĩ hơn một chút:</b> từ nào gần với em nhất?</p>
      <div class="word-row">${f.words.map((w) => html`<button class="word" data-word aria-pressed="false">${w}</button>`)}</div><p class="small muted" id="wordSay" role="status">Gọi đúng tên cảm xúc thường làm nó dịu bớt.</p>
      <p style="margin:14px 0 8px"><b>Ba cách em có thể thử ngay:</b></p><div class="tool-grid">${f.tools.map(toolCard)}</div></div>`
    : html`<div class="card"><h3>🔋 Pin tinh thần của em đang thế nào?</h3><p class="muted">Chọn điều gần nhất với cảm giác của em lúc này.</p>
      <div class="feel-grid">${FEELINGS.map((x) => html`<a class="feel" href="${url(`&cx=${x.id}`)}"><span aria-hidden="true">${x.emoji}</span>${x.name}</a>`)}</div></div>`}
    <h3 style="margin:18px 0 10px">🧰 Tất cả công cụ</h3><div class="tool-grid">${Object.keys(TOOLS).filter((id) => !f?.tools.includes(id)).map(toolCard)}</div>
    <p class="note" style="margin-top:14px">Nếu cảm giác nặng nề kéo dài nhiều ngày, em đừng chịu một mình: <a href="#/khi-em-can">viết cho cô</a> hoặc gọi <a href="tel:111"><b>111</b></a> (miễn phí, 24/7).</p>`);
  on(body, 'click', '[data-word]', (e, t) => {
    const onNow = t.getAttribute('aria-pressed') !== 'true'; t.setAttribute('aria-pressed', onNow);
    const ws = [...body.querySelectorAll('[data-word][aria-pressed="true"]')].map((x) => x.textContent.toLowerCase());
    $('#wordSay', body).textContent = ws.length ? `Mình đang thấy ${ws.join(', ')}. Cảm giác đó có lí do, và nó sẽ thay đổi.` : 'Gọi đúng tên cảm xúc thường làm nó dịu bớt.';
  });
}
function openTool(ctx, body, id) {
  if (ctx.isAdmin && (id === 'hu' || id === 'the')) {
    setHTML(body, html`<div class="card center"><h3>${TOOLS[id].emoji} ${TOOLS[id].name}</h3><p>${TOOLS[id].desc}</p><p class="muted">Đây là sổ tay riêng của từng học sinh, trên web chỉ em đó mở được.</p><a class="btn" href="${url()}">← Trạm sạc</a></div>`); return;
  }
  setHTML(body, html`<a class="btn btn-sm" href="${url()}" style="margin-bottom:10px">← Trạm sạc</a><div class="card tool-box" id="tool"></div><div id="after"></div>`);
  const box = $('#tool', body); const after = $('#after', body);
  /** Hỏi lại sau khi dùng công cụ; câu trả lời không được lưu. */
  const done = () => {
    if (after.childElementCount) return; const others = Object.keys(TOOLS).filter((x) => x !== id && !(ctx.isAdmin && ['hu', 'the'].includes(x)));
    setHTML(after, html`<div class="card" style="margin-top:12px"><b>Giờ em thấy thế nào?</b><div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn" data-f="1">🙂 Nhẹ hơn</button><button class="btn" data-f="0">😐 Vẫn vậy</button><button class="btn" data-f="-1">😟 Nặng hơn</button></div><div id="fb" role="status"></div></div>`);
    on(after, 'click', '[data-f]', (e, t) => {
      const v = t.dataset.f; if (v === '1') burst(originOf(t), ['🌿', '✨', '💚'], { count: 7 });
      setHTML($('#fb', after), v === '1' ? html`<p>Em vừa tự chăm sóc mình rất tốt. Lần sau thấy nặng nề, em nhớ mình có cách này nhé.</p>`
        : v === '0' ? html`<p>Không sao, mỗi người hợp một cách khác nhau. Em thử cách này xem:</p><div class="tool-grid">${others.sort(() => Math.random() - 0.5).slice(0, 2).map(toolCard)}</div>`
          : html`<p>Cảm ơn em đã nói thật. Lúc này em cần một người thật ở bên hơn là một trang web.</p><div class="row" style="flex-wrap:wrap"><a class="btn btn-primary" href="#/khi-em-can?mo=tin-hieu">📡 Báo cho cô biết</a><a class="btn" href="#/tam-li?tab=dat-lich">📅 Hẹn gặp</a><a class="btn" href="tel:111">☎️ Gọi 111</a></div>`);
    });
  };
  return VIEWS[id](ctx, box, done);
}
const head = (id) => html`<h3>${TOOLS[id].emoji} ${TOOLS[id].name}</h3><p class="muted">${TOOLS[id].desc}</p>`;
const VIEWS = {
  // Dùng 5 giác quan: chạm đủ số chấm thì sang bước sau.
  neo(ctx, box, done) {
    let i = 0; let n = 0;
    const draw = () => {
      if (i >= GROUND.length) { setHTML(box, html`<div class="center"><div class="big-emoji">⚓</div><h3>Em đang ở đây, ngay lúc này.</h3><p class="muted">Chân chạm đất, lưng tựa ghế, hơi thở vẫn đều.</p><button class="btn" data-again>Làm lại</button></div>`); return done(); }
      const [k, e, what, ex] = GROUND[i];
      setHTML(box, html`${head('neo')}<div class="center"><div class="big-emoji">${e}</div><p class="quiz-q">Tìm ${k} ${what}</p><p class="muted small">${ex}</p><div class="tap-row">${Array.from({ length: k }, (_, j) => html`<button class="tap ${j < n ? 'on' : ''}" data-tap aria-label="Thứ ${j + 1}">${j < n ? '✓' : j + 1}</button>`)}</div><p class="small muted">Thấy một thứ thì chạm một chấm. Cứ chậm rãi.</p></div>`);
    };
    draw();
    on(box, 'click', '[data-tap]', () => { n++; if (n >= GROUND[i][0]) { draw(); setTimeout(() => { if (box.isConnected) { i++; n = 0; draw(); } }, 350); n = 0; box.querySelectorAll('.tap').forEach((x) => { x.classList.add('on'); x.disabled = true; }); } else draw(); });
    on(box, 'click', '[data-again]', () => { i = 0; n = 0; draw(); });
  },
  // Viết nỗi lo, gấp thuyền thả trôi. Không lưu chữ nào.
  thuyen(ctx, box, done) {
    const form = () => setHTML(box, html`${head('thuyen')}<textarea id="woe" rows="4" maxlength="600" placeholder="Điều đang làm em lo là…"></textarea><p class="small muted">Chữ em viết không được lưu, cũng không gửi cho ai.</p><button class="btn btn-primary btn-lg btn-block" data-fold>⛵ Gấp thuyền và thả đi</button>`);
    form();
    on(box, 'click', '[data-fold]', () => {
      const v = $('#woe', box).value.trim(); if (!v) return toast('Em viết vài chữ trước nhé.', 'err');
      if (riskCheck(v).length) return safety('Chuyện này nặng quá để một mình em thả trôi. Chữ em viết chưa được gửi cho ai, nên cô chưa biết chuyện của em.');
      setHTML(box, html`<div class="river ${calmMode() ? 'still' : ''}" aria-hidden="true"><span class="moon">🌙</span><span class="boat">⛵</span><i></i><i></i><i></i></div><div class="center" role="status"><p class="quiz-q">Nỗi lo đang trôi xa dần…</p><p class="muted">Nó có thể quay lại, và khi đó em lại thả tiếp. Việc nào em làm được, ngày mai mình làm.</p><button class="btn" data-again>Thả thêm một chiếc</button></div>`);
      done();
    });
    on(box, 'click', '[data-again]', form);
  },
  goc(ctx, box, done) {
    let k = null;
    const draw = () => setHTML(box, html`${head('goc')}${k == null ? html`<p><b>Câu nào giống điều em đang nghĩ?</b></p><div class="stack" style="gap:8px">${THOUGHTS.map((t, i) => html`<button class="opt" data-th="${i}">“${t[0]}”</button>`)}</div>`
      : html`<div class="thought"><small>Điều đang quay trong đầu</small><p class="quiz-q">“${THOUGHTS[k][0]}”</p></div><div class="try-box"><b>🔎 Thử hỏi lại</b><p>${THOUGHTS[k][1]}</p></div><div id="flip"><button class="btn btn-primary btn-block" data-flip>🔄 Lật sang góc nhìn khác</button></div><button class="btn btn-sm btn-ghost" data-list style="margin-top:10px">← Chọn câu khác</button>`}`);
    draw();
    on(box, 'click', '[data-th]', (e, t) => { k = Number(t.dataset.th); draw(); box.scrollIntoView({ block: 'nearest' }); });
    on(box, 'click', '[data-list]', () => { k = null; draw(); });
    on(box, 'click', '[data-flip]', () => { setHTML($('#flip', box), html`<div class="thought new" role="status"><small>Góc nhìn khác</small><p class="quiz-q">“${THOUGHTS[k][2]}”</p></div><p class="small muted">Đọc chậm một lần, xem câu này đúng với em được mấy phần.</p>`); done(); });
  },
  async hu(ctx, box, done) {
    let b = await loadBox(ctx.user); let out = null; let all = false; b.jar = b.jar || [];
    const draw = () => setHTML(box, html`${head('hu')}<div class="jar-wrap"><div class="jar ${out ? 'shake' : ''}" aria-hidden="true"><div class="jar-in">${b.jar.slice(-24).map((_, i) => html`<i style="--h:${(i * 47) % 360}"></i>`)}</div></div>
        <div class="grow"><p><b>${b.jar.length}</b> điều vui trong hũ</p><button class="btn btn-accent" data-shake ${b.jar.length ? '' : 'disabled'}>🫙 Lắc hũ, lấy một điều</button>${out ? html`<div class="joy" role="status">${out}</div>` : ''}</div></div>
      <form class="chat-box" id="jf"><input id="jt" maxlength="120" placeholder="${JOY_HINTS[b.jar.length % JOY_HINTS.length]}…"><button class="btn btn-primary" type="submit">Bỏ vào hũ</button></form>
      ${b.jar.length ? html`<button class="btn btn-sm btn-ghost" data-all style="margin-top:8px">${all ? 'Ẩn danh sách' : 'Xem tất cả'}</button>${all ? html`<div class="list">${b.jar.map((x, i) => html`<div class="list-item"><div class="li-main">${x}</div><button class="icon-btn" data-rm="${i}" aria-label="Xóa">✕</button></div>`)}</div>` : ''}` : ''}<p class="small muted" style="margin-bottom:0">${boxNote(b.where)}</p>`);
    const save = async (f) => { try { b = await updateBox(ctx.user, (x) => ({ ...x, jar: f(x.jar || []) })); return true; } catch (err) { showError(err); return false; } };
    draw();
    on(box, 'submit', '#jf', async (e) => {
      e.preventDefault(); const v = $('#jt', box).value.trim(); if (!v) return; if (b.jar.length >= 60) return toast('Hũ đã đầy 60 điều vui. Em xóa bớt để thêm mới nhé.', 'err');
      const at = originOf($('.jar', box)); out = null; if (await save((jar) => [...jar, v].slice(0, 60))) { draw(); burst(at, ['✨', '💛', '⭐'], { count: 6 }); $('#jt', box).focus(); if (riskCheck(v).length) safety('Chỉ mình em thấy điều vừa viết, nên cô chưa biết chuyện của em.'); else done(); }
    });
    on(box, 'click', '[data-shake]', () => { let x; do { x = b.jar[Math.floor(Math.random() * b.jar.length)]; } while (x === out && b.jar.length > 1); out = x; draw(); done(); });
    on(box, 'click', '[data-all]', () => { all = !all; draw(); });
    on(box, 'click', '[data-rm]', async (e, t) => { out = null; const x = b.jar[Number(t.dataset.rm)]; if (await save((jar) => jar.filter((y) => y !== x))) draw(); });
  },
  // Danh sách việc chỉ nằm trên màn hình; đồng hồ tính theo giờ thật nên khóa máy vẫn đúng.
  phut5(ctx, box, done) {
    let jobs = []; let cur = null; let end = 0; let timer = null; const LEN = 5 * 60 * 1000;
    const stop = () => { clearInterval(timer); timer = null; }; ctx.cleanup(stop);
    const list = () => setHTML(box, html`${head('phut5')}<p><b>1. Trút hết ra đây:</b> những việc nào đang chất đống?</p><form class="chat-box" id="pf"><input id="pt" maxlength="100" placeholder="VD: Bài 3 Hình học"><button class="btn" type="submit">Thêm</button></form>
      <div class="stack" style="gap:6px;margin-top:10px">${jobs.map((j, i) => html`<button class="opt" data-pick="${i}">${j}</button>`)}</div>${jobs.length ? html`<p style="margin-top:12px"><b>2. Chạm vào một việc</b> để làm trước, chỉ 5 phút thôi.</p>${jobs.length > 1 ? html`<button class="btn" data-dice>🎲 Chọn giúp em</button>` : ''}` : html`<p class="small muted">Danh sách này không được lưu lại.</p>`}`);
    const run = () => {
      const left = Math.max(0, end - Date.now()); const s = Math.ceil(left / 1000); const p = 1 - left / LEN;
      const c = $('#clk', box); if (!c) return stop(); c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('#ring', box).style.setProperty('--p', clamp(p, 0, 1));
      if (left <= 0) { stop(); setHTML(box, html`<div class="center"><div class="big-emoji">🎉</div><h3>Xong 5 phút với “${cur}”!</h3><p>Bắt đầu là phần khó nhất, và em đã làm được.</p><div class="row" style="justify-content:center;flex-wrap:wrap"><button class="btn btn-primary" data-more>Làm tiếp 5 phút</button><button class="btn" data-list>Chọn việc khác</button></div></div>`); burst(originOf(box), ['🎉', '⭐', '💪'], { count: 9 }); done(); }
    };
    const start = () => {
      end = Date.now() + LEN; stop();
      setHTML(box, html`<div class="center"><p class="muted">Đang làm</p><p class="quiz-q">${cur}</p><div class="ring" id="ring"><b id="clk">5:00</b></div><p class="small muted">Úp điện thoại xuống, chỉ một việc này thôi.</p><button class="btn btn-sm" data-list>Dừng lại</button></div>`); run(); timer = setInterval(run, 500);
    };
    list();
    on(box, 'submit', '#pf', (e) => { e.preventDefault(); const v = $('#pt', box).value.trim(); if (!v) return; if (jobs.length >= 10) return toast('Mười việc là đủ rồi. Chọn một việc để bắt đầu nhé.', 'err'); jobs.push(v); list(); $('#pt', box).focus(); });
    on(box, 'click', '[data-pick]', (e, t) => { cur = jobs[Number(t.dataset.pick)]; start(); });
    on(box, 'click', '[data-dice]', () => { cur = jobs[Math.floor(Math.random() * jobs.length)]; start(); });
    on(box, 'click', '[data-more]', start);
    on(box, 'click', '[data-list]', () => { stop(); list(); });
  },
  gian(ctx, box, done) {
    let i = -1; let s = 0; let timer = null; const stop = () => { clearInterval(timer); timer = null; }; ctx.cleanup(stop);
    const draw = () => {
      if (i < 0) return setHTML(box, html`${head('gian')}<div class="center"><div class="big-emoji">🙆</div><button class="btn btn-primary btn-lg" data-go>▶ Bắt đầu</button></div>`);
      if (i >= STRETCH.length) { stop(); setHTML(box, html`<div class="center"><div class="big-emoji">🌿</div><h3>Xong rồi! Vai em nhẹ hơn chưa?</h3><button class="btn" data-go>Làm lại</button></div>`); return done(); }
      setHTML(box, html`<div class="center"><p class="small muted">Động tác ${i + 1}/${STRETCH.length}</p><div class="big-emoji sway">${STRETCH[i][0]}</div><p class="quiz-q" aria-live="polite">${STRETCH[i][1]}</p><div class="progress" style="max-width:260px;margin:0 auto"><span style="width:${(s / 10) * 100}%"></span></div></div>`);
    };
    draw();
    on(box, 'click', '[data-go]', () => { i = 0; s = 0; stop(); draw(); timer = setInterval(() => { s++; if (s >= 10) { s = 0; i++; draw(); } else { const p = $('.progress span', box); if (p) p.style.width = `${(s / 10) * 100}%`; } }, 1000); });
  },
  async the(ctx, box, done) {
    let b = await loadBox(ctx.user); let edit = !b.safe;
    // Số điện thoại trong thẻ bấm gọi được ngay.
    const phone = (v) => String(v || '').split(/(\b0\d[\d .]{7,12}\d\b)/).map((x) => (/^0\d[\d .]{7,12}\d$/.test(x) ? html`<a href="tel:${x.replace(/\D/g, '')}">${x}</a>` : x));
    const draw = () => setHTML(box, edit ? html`${head('the')}<p class="small">Hãy điền lúc em đang bình tĩnh, để dành cho lúc khó khăn.</p><form id="cf">${SAFE_CARD.map(([k, l, ph]) => html`<div class="field"><label for="c_${k}">${l}</label><textarea id="c_${k}" name="${k}" rows="2" maxlength="400" placeholder="${ph}">${b.safe?.[k] || ''}</textarea></div>`)}<button class="btn btn-primary" type="submit">🪪 Lưu thẻ</button></form><p class="small muted">${boxNote(b.where)}</p>`
      : html`<div class="id-card"><small>THẺ BÌNH AN CỦA</small><b>${ctx.user.displayName}</b>${SAFE_CARD.map(([k, l]) => (b.safe?.[k] ? html`<div><span>${l}</span><p>${phone(b.safe[k])}</p></div>` : ''))}<div><span>☎️ Luôn có người nghe em</span><p><a href="tel:111">111</a> – miễn phí, 24/7</p></div></div><div class="row" style="margin-top:12px"><button class="btn" data-edit>✏️ Sửa thẻ</button><button class="btn btn-danger-ghost" data-del>Xóa</button></div><p class="small muted" style="margin-bottom:0">${boxNote(b.where)}</p>`);
    draw();
    on(box, 'submit', '#cf', async (e) => {
      e.preventDefault(); const safe = Object.fromEntries(SAFE_CARD.map(([k]) => [k, e.target.elements[k].value.trim()])); if (!Object.values(safe).some(Boolean)) return toast('Em điền ít nhất một ô nhé.', 'err');
      try { b = await updateBox(ctx.user, (x) => ({ ...x, safe })); edit = false; draw(); if (riskCheck(Object.values(safe).join('\n')).length) safety('Chỉ mình em thấy tấm thẻ này, nên cô chưa biết chuyện của em.'); else { toast('Đã lưu thẻ bình an.'); done(); } } catch (err) { showError(err); }
    });
    on(box, 'click', '[data-edit]', () => { edit = true; draw(); });
    on(box, 'click', '[data-del]', async () => { if (!(await confirmDelete('thẻ bình an'))) return; try { b = await updateBox(ctx.user, (x) => { delete x.safe; return x; }); edit = true; draw(); } catch (err) { showError(err); } });
  }
};

// ---------- Nếu là em… ----------
export function viewScenes(ctx, body) {
  const sc = SCENES.find((x) => x.id === ctx.query.get('th')); const back = '#/tam-li?tab=neu-la-em';
  if (!sc) {
    setHTML(body, html`<p class="muted">Tám chuyện có thật ở tuổi lớp 9. Em thử chọn cách xử lí, xem chuyện gì có thể xảy ra, rồi mượn câu nói mẫu nếu cần.</p>
      <div class="job-grid">${SCENES.map((s) => html`<a class="job-tile" href="${back}&th=${s.id}"><span class="job-emoji">${s.emoji}</span><b>${s.title}</b><small>${s.text.slice(0, 80)}…</small></a>`)}</div>`); return;
  }
  const seen = new Set(); const order = sc.opts.map((_, i) => i).sort((a, b) => ((a * 7 + sc.id.length) % 3) - ((b * 7 + sc.id.length) % 3));
  const i = SCENES.indexOf(sc); const next = SCENES[(i + 1) % SCENES.length];
  const draw = () => setHTML(body, html`<a class="btn btn-sm" href="${back}" style="margin-bottom:10px">← Tất cả tình huống</a>
    <div class="card story-card"><div class="big-emoji center">${sc.emoji}</div><h3 class="center">${sc.title}</h3><p>${sc.text}</p><p><b>Nếu là em, em sẽ…</b></p>
      <div class="stack" style="gap:8px">${order.map((k) => { const [lv, act, res] = sc.opts[k]; return html`<div><button class="opt ${seen.has(k) ? `lv-${LEVELS[lv][2]}` : ''}" data-k="${k}" aria-expanded="${seen.has(k)}">${act}</button>${seen.has(k) ? html`<div class="outcome lv-${LEVELS[lv][2]}" role="status"><b>${LEVELS[lv][0]} ${LEVELS[lv][1]}</b><p>${res}</p></div>` : ''}</div>`; })}</div>
      ${seen.size ? html`${seen.size < sc.opts.length ? html`<p class="small muted" style="margin-top:10px">Bấm vào cách khác để so sánh.</p>` : ''}<div class="try-box"><b>🗣️ Câu nói mẫu</b><p>${sc.say}</p><button class="btn btn-sm" data-copy>📋 Chép câu này</button></div><p class="note">💛 ${sc.tip}</p>
        <div class="row" style="flex-wrap:wrap"><a class="btn btn-primary" href="#/khi-em-can?mo=thu">💌 Chuyện này đang xảy ra với em</a>${sc.urgent ? html`<a class="btn" href="tel:111">☎️ Gọi 111</a>` : ''}<a class="btn btn-ghost" href="${back}&th=${next.id}">Tình huống tiếp →</a></div>` : ''}</div>`);
  draw();
  on(body, 'click', '[data-k]', (e, t) => { const y = scrollY; seen.add(Number(t.dataset.k)); draw(); scrollTo(0, y); });
  on(body, 'click', '[data-copy]', async () => { try { await navigator.clipboard.writeText(sc.say.replace(/\s*\(.*\)$/, '')); toast('Đã chép câu nói mẫu.'); } catch { toast('Máy không cho chép.', 'err'); } });
}

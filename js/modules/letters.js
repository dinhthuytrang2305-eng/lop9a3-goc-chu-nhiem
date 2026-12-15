// 4.6 "Khi em cần" – hộp thư tâm sự bảo mật cao nhất (chỉ GVCN và người gửi đọc được).
import { db, doc, collection, setDoc, addDoc, updateDoc, getDoc, deleteDoc, where, orderBy, query, onSnapshot, serverTimestamp } from '../firebase.js';
import { html, setHTML, $, on, toast, showError, confirmDelete, emptyState, timeAgo, toDate, fmtDateTime, randomCode, modal } from './ui.js';
import { list, ref, LETTER_TOPICS, LETTER_LEVELS } from './store.js';
import { riskCheck, safetyBox } from './risk.js';

const CODE_KEY = 'kec-codes';
const savedCodes = () => { try { return JSON.parse(localStorage.getItem(CODE_KEY) || '[]'); } catch { return []; } };
const fmtCode = (c) => c.replace(/(.{4})(?=.)/g, '$1-');
const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const isUrgent = (l) => l.level === 'khan_cap' || l.flagged || riskCheck(l.preview).length > 0;

const PRIVACY = html`<div class="note blue"><b>🔒 Thư của em được giữ kín.</b> Chỉ cô chủ nhiệm đọc được – kể cả cán sự lớp, bạn bè hay bố mẹ cũng không xem được.
  Chỉ khi em có nguy cơ bị tổn hại, cô mới phối hợp với gia đình và nhà trường để bảo vệ em.</div>`;
const HOTLINE_STRIP = html`<p class="small" style="margin:10px 0 0">🆘 Đang gặp nguy hiểm? Gọi <a href="tel:111"><b>111</b></a> (Tổng đài bảo vệ trẻ em, miễn phí 24/7) hoặc <a href="tel:115"><b>115</b></a> (cấp cứu).</p>`;

export async function render(ctx) {
  if (ctx.isAdmin) return ctx.params[0] ? adminThread(ctx, ctx.params[0]) : adminList(ctx);
  return ctx.params[0] ? studentThread(ctx, { id: ctx.params[0] }) : studentHome(ctx);
}

// =============== HỌC SINH ===============
async function studentHome(ctx) {
  const { el, user } = ctx;
  const mine = (await list('letters', where('uid', '==', user.uid))).sort((a, b) => (toDate(b.lastAt)?.getTime() || 0) - (toDate(a.lastAt)?.getTime() || 0));
  const codes = savedCodes();
  setHTML(el, html`<div class="page">
    <div class="hero"><h2>💌 Khi em cần</h2><p>Có điều gì khiến em buồn, lo lắng hay khó nói? Hãy viết cho cô. Cô luôn lắng nghe em.</p></div>
    <div style="margin:14px 0">${PRIVACY}${HOTLINE_STRIP}</div>
    <div class="row" style="margin-bottom:14px"><button class="btn btn-primary btn-lg" id="btnNew">✉️ Viết thư cho cô</button><button class="btn btn-lg" id="btnCode">🔑 Mở thư ẩn danh bằng mã</button></div>
    <div id="composeBox"></div>
    <div class="grid">
      <div class="card"><div class="card-head"><h3>📨 Thư có tên của em</h3></div>
        ${mine.length ? html`<div class="list">${mine.map((l) => html`<a class="list-item clickable ${l.studentUnread ? 'unread' : ''}" href="#/khi-em-can/${l.id}">
          <span style="font-size:22px">${LETTER_LEVELS[l.level]?.emoji}</span><div class="li-main"><div class="li-title">${LETTER_TOPICS[l.topic]}${l.studentUnread ? ' · 💬 Cô đã trả lời' : ''}</div>
          <div class="li-sub">${l.preview}</div><div class="li-sub">${timeAgo(l.lastAt)}</div></div></a>`)}</div>` : html`<p class="muted">Em chưa gửi thư có tên nào.</p>`}</div>
      ${codes.length ? html`<div class="card"><div class="card-head"><h3>🕶️ Thư ẩn danh đã lưu trên máy này</h3></div>
        <div class="list">${codes.map((c) => html`<div class="list-item"><div class="li-main"><div class="li-title" style="font-family:monospace">${fmtCode(c.code)}</div><div class="li-sub">${c.label || ''}</div></div>
        <button class="btn btn-sm" data-open="${c.code}">Mở</button><button class="icon-btn" data-forget="${c.code}" aria-label="Xóa khỏi máy này">🗑️</button></div>`)}</div></div>` : ''}
    </div></div>`);
  $('#btnNew', el).onclick = () => compose(ctx);
  $('#btnCode', el).onclick = () => {
    const m = modal({
      title: '🔑 Mở thư ẩn danh',
      body: html`<p class="muted">Nhập mã thư bí mật web đã cấp cho em khi gửi thư (12 ký tự).</p><input id="codeIn" autocomplete="off" autocapitalize="characters" placeholder="VD: ABCD-EFGH-JKLM" style="font-family:monospace;text-transform:uppercase"><p class="form-err" id="codeErr" hidden></p>`,
      actions: html`<button class="btn" data-close>Hủy</button><button class="btn btn-primary" data-go>Mở thư</button>`
    });
    const go = async () => {
      const code = cleanCode($('#codeIn', m.el).value);
      if (code.length !== 12) { const e = $('#codeErr', m.el); e.textContent = 'Mã gồm 12 chữ cái/số.'; e.hidden = false; return; }
      m.close(); openAnon(ctx, code);
    };
    m.el.querySelector('[data-go]').onclick = go;
    $('#codeIn', m.el).addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  };
  on(el, 'click', '[data-open]', (e, t) => openAnon(ctx, t.dataset.open));
  on(el, 'click', '[data-forget]', (e, t) => {
    localStorage.setItem(CODE_KEY, JSON.stringify(savedCodes().filter((c) => c.code !== t.dataset.forget)));
    toast('Đã xóa mã khỏi máy này (thư vẫn còn, em vẫn mở được nếu nhớ mã).'); ctx.rerender();
  });
}

async function openAnon(ctx, code) {
  try {
    const s = await getDoc(ref('letters', code));
    if (!s.exists()) return toast('Không tìm thấy thư với mã này. Em kiểm tra lại nhé.', 'err');
    studentThread(ctx, { id: code, anon: true });
  } catch (err) { toast('Không mở được thư. Hãy kiểm tra lại mã.', 'err'); console.warn(err); }
}

function compose(ctx) {
  const { el, user } = ctx;
  const box = $('#composeBox', el);
  setHTML(box, html`<div class="card" style="margin-bottom:16px"><h3>✉️ Thư mới</h3>
    <form id="lf">
      <div class="field"><label>Em muốn nói về</label><div class="choice-grid">${Object.entries(LETTER_TOPICS).map(([k, v], i) => html`<label class="choice"><input type="radio" name="topic" value="${k}" ${i === 0 ? 'checked' : ''}><span>${v}</span></label>`)}</div></div>
      <div class="field"><label>Mức độ</label><div class="choice-grid">${Object.entries(LETTER_LEVELS).map(([k, v], i) => html`<label class="choice ${k === 'khan_cap' ? 'danger' : ''}"><input type="radio" name="level" value="${k}" ${i === 0 ? 'checked' : ''}><span>${v.emoji} ${v.label}</span></label>`)}</div></div>
      <div class="field"><label>Cách gửi</label><div class="choice-grid">
        <label class="choice"><input type="radio" name="mode" value="named" checked><span>🙋 Có tên – trò chuyện với cô</span></label>
        <label class="choice"><input type="radio" name="mode" value="anon"><span>🕶️ Ẩn danh – không ai biết em là ai</span></label></div>
        <small class="help" id="modeHelp">Cô sẽ biết thư của em và trả lời như nhắn tin.</small></div>
      <div class="field"><label for="ltext">Nội dung</label><textarea id="ltext" rows="6" maxlength="5000" placeholder="Em cứ viết những gì em nghĩ. Không có gì là sai cả."></textarea><div class="counter"><span id="lcount">0</span>/5000</div></div>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn" id="lcancel">Hủy</button><button class="btn btn-primary btn-lg" type="submit">💌 Gửi cô</button></div>
    </form></div>`);
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const f = $('#lf', box);
  f.addEventListener('change', () => {
    $('#modeHelp', box).textContent = f.mode.value === 'anon'
      ? 'Web không lưu tên hay tài khoản của em. Em sẽ nhận một mã thư bí mật để quay lại xem cô trả lời.'
      : 'Cô sẽ biết thư của em và trả lời như nhắn tin.';
  });
  $('#ltext', box).addEventListener('input', (e) => { $('#lcount', box).textContent = e.target.value.length; });
  $('#lcancel', box).onclick = () => { box.innerHTML = ''; };
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = $('#ltext', box).value.trim();
    if (!text) return toast('Em hãy viết vài dòng cho cô nhé.', 'err');
    const btn = f.querySelector('[type=submit]'); btn.disabled = true;
    const topic = f.topic.value; const level = f.level.value; const mode = f.mode.value;
    const risks = riskCheck(text);
    const flagged = level === 'khan_cap' || risks.length > 0;
    const base = {
      mode, topic, level, flagged, status: 'new', preview: text.slice(0, 120), createdAt: serverTimestamp(), lastAt: serverTimestamp(),
      lastFrom: 'student', teacherUnread: true, studentUnread: false
    };
    try {
      let id;
      if (mode === 'anon') {
        id = randomCode(12);
        await setDoc(ref('letters', id), base);
      } else {
        id = doc(collection(db, 'letters')).id;
        await setDoc(ref('letters', id), { ...base, uid: user.uid, studentId: user.studentId, name: user.displayName });
      }
      await addDoc(collection(db, 'letters', id, 'messages'), { from: 'student', text, at: serverTimestamp() });
      box.innerHTML = '';
      afterSend(ctx, { id, mode, flagged });
    } catch (err) { showError(err, 'Chưa gửi được thư'); btn.disabled = false; }
  });
}

function afterSend(ctx, { id, mode, flagged }) {
  const m = modal({
    title: '💌 Cô đã nhận được thư của em',
    body: html`${flagged ? safetyBox() : html`<p>Cảm ơn em đã tin tưởng chia sẻ với cô. Cô sẽ đọc và trả lời em sớm nhất có thể.</p>`}
      ${mode === 'anon' ? html`<div style="margin-top:14px"><p><b>🔑 Mã thư bí mật của em:</b></p><div class="secret-code">${fmtCode(id)}</div>
        <p class="small" style="margin-top:8px">Hãy <b>ghi mã này ra giấy</b> và cất kĩ. Dùng mã để quay lại đọc cô trả lời (nút “Mở thư ẩn danh bằng mã”). Ai có mã đều mở được thư, nên đừng đưa cho người khác nhé.</p>
        <label class="check"><input type="checkbox" id="saveCode"> <span>Lưu mã trên máy này <small>(chỉ chọn nếu đây là máy riêng của em)</small></span></label></div>` : ''}`,
    actions: html`<button class="btn btn-primary" data-close>Em đã hiểu</button>`,
    onClose: () => {
      const keep = m?.el?.querySelector('#saveCode')?.checked;
      if (mode === 'anon' && keep) {
        localStorage.setItem(CODE_KEY, JSON.stringify([{ code: id, label: `Gửi ${new Date().toLocaleDateString('vi-VN')}` }, ...savedCodes()].slice(0, 10)));
      }
      if (mode === 'named') ctx.go(`#/khi-em-can/${id}`); else ctx.rerender();
    }
  });
}

/** Cuộc trò chuyện (học sinh). Thư ẩn danh không đưa mã lên địa chỉ trang để tránh lưu vào lịch sử trình duyệt. */
async function studentThread(ctx, { id, anon = false }) {
  const { el } = ctx;
  const letterRef = ref('letters', id);
  let letter;
  try { const s = await getDoc(letterRef); if (!s.exists()) throw new Error('not-found'); letter = s.data(); } catch {
    setHTML(el, html`<div class="page">${emptyState('🔒', 'Không mở được thư này.')}<div class="center"><a class="btn" href="#/khi-em-can">← Quay lại</a></div></div>`); return;
  }
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>${LETTER_LEVELS[letter.level]?.emoji} ${LETTER_TOPICS[letter.topic]}</h2><p>${anon ? `🕶️ Thư ẩn danh · mã ${fmtCode(id)}` : '🙋 Thư có tên'} · gửi ${fmtDateTime(letter.createdAt)}</p></div>
      <button class="btn" id="back">← Hộp thư</button></div>
    ${PRIVACY}
    <div class="card" style="margin-top:12px"><div class="chat" id="chat" aria-live="polite">${''}</div>
      <form class="chat-box" id="rf"><textarea id="rtext" rows="2" maxlength="5000" placeholder="Viết tiếp cho cô…"></textarea><button class="btn btn-primary" type="submit">Gửi</button></form>
      ${HOTLINE_STRIP}</div></div>`);
  $('#back', el).onclick = () => (anon ? ctx.rerender() : ctx.go('#/khi-em-can'));
  const chat = $('#chat', el);
  const unsub = onSnapshot(query(collection(db, 'letters', id, 'messages'), orderBy('at')), (snap) => {
    setHTML(chat, snap.docs.map((d) => { const m = d.data(); return html`<div class="bubble ${m.from === 'student' ? 'me' : 'them'}">${m.text}<small>${m.from === 'student' ? 'Em' : 'Cô chủ nhiệm'} · ${fmtDateTime(m.at) || 'vừa xong'}</small></div>`; }));
    chat.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }, (err) => showError(err));
  ctx.cleanup(unsub);
  if (letter.studentUnread) updateDoc(letterRef, { studentUnread: false }).catch(() => {});
  $('#rf', el).addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = $('#rtext', el).value.trim(); if (!text) return;
    const btn = e.target.querySelector('button'); btn.disabled = true;
    const risky = riskCheck(text).length > 0;
    try {
      await addDoc(collection(db, 'letters', id, 'messages'), { from: 'student', text, at: serverTimestamp() });
      await updateDoc(letterRef, { lastAt: serverTimestamp(), lastFrom: 'student', teacherUnread: true, studentUnread: false, preview: text.slice(0, 120), flagged: letter.flagged || risky });
      letter.flagged = letter.flagged || risky;
      $('#rtext', el).value = '';
      if (risky) modal({ title: '💛 Cô ở đây', body: safetyBox('Cô đã nhận được tin nhắn của em.'), actions: html`<button class="btn btn-primary" data-close>Em đã hiểu</button>` });
    } catch (err) { showError(err); } finally { btn.disabled = false; }
  });
}

// =============== GVCN ===============
async function adminList(ctx) {
  const { el } = ctx;
  let letters = await list('letters');
  let filter = 'all';
  const score = (l) => (isUrgent(l) && l.status !== 'closed' ? 2 : 0) + (l.teacherUnread ? 1 : 0);
  letters.sort((a, b) => score(b) - score(a) || (toDate(b.lastAt)?.getTime() || 0) - (toDate(a.lastAt)?.getTime() || 0));
  const draw = () => {
    const shown = letters.filter((l) => filter === 'all' || (filter === 'urgent' ? isUrgent(l) && l.status !== 'closed' : filter === 'unread' ? l.teacherUnread : l.status === 'closed'));
    setHTML($('#lList', el), shown.length ? html`<div class="list">${shown.map((l) => html`<a class="list-item clickable ${l.teacherUnread ? 'unread' : ''}" href="#/khi-em-can/${l.id}" style="${isUrgent(l) && l.status !== 'closed' ? 'border-left:5px solid var(--danger)' : ''}">
      <span style="font-size:24px">${isUrgent(l) ? '🚩' : LETTER_LEVELS[l.level]?.emoji}</span>
      <div class="li-main"><div class="li-title">${l.mode === 'anon' ? '🕶️ Ẩn danh' : l.name} · ${LETTER_TOPICS[l.topic]} ${isUrgent(l) ? html`<span class="flag">Ưu tiên</span>` : ''}</div>
      <div class="li-sub">${LETTER_LEVELS[l.level]?.label} · ${l.lastFrom === 'teacher' ? 'Cô: ' : ''}${l.preview}</div><div class="li-sub">${timeAgo(l.lastAt)}${l.status === 'closed' ? ' · đã đóng' : ''}</div></div>
      ${l.teacherUnread ? html`<span class="badge">Mới</span>` : ''}</a>`)}</div>` : emptyState('💌', 'Không có thư nào trong mục này.'));
  };
  const nUrgent = letters.filter((l) => isUrgent(l) && l.status !== 'closed').length;
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>💌 Khi em cần</h2><p>🔒 Chỉ cô và người gửi đọc được. Trang tự ẩn khi trình chiếu.</p></div></div>
    ${nUrgent ? html`<div class="card alert" style="margin-bottom:12px"><b>🚩 Có ${nUrgent} thư cần ưu tiên.</b> Hãy đọc và gặp em sớm nhất có thể. Nếu có dấu hiệu nguy hiểm: bảo đảm an toàn cho em, báo Ban giám hiệu/phòng tư vấn, liên hệ gia đình khi cần và gọi 111 để được hướng dẫn.</div>` : ''}
    <div class="tabs">${[['all', 'Tất cả'], ['urgent', `🚩 Ưu tiên (${nUrgent})`], ['unread', 'Chưa đọc'], ['closed', 'Đã đóng']].map(([k, l]) => html`<button class="tab ${k === filter ? 'active' : ''}" data-f="${k}">${l}</button>`)}</div>
    <div id="lList"></div>
    <p class="muted small" style="margin-top:14px">Web không thay thế chuyên gia. Trường hợp nghiêm trọng cần chuyển cho chuyên gia tâm lí hoặc cơ quan chức năng.</p></div>`);
  draw();
  on(el, 'click', '[data-f]', (e, t) => { filter = t.dataset.f; el.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('active', b === t)); draw(); });
}

async function adminThread(ctx, id) {
  const { el } = ctx;
  const letterRef = ref('letters', id);
  const s = await getDoc(letterRef);
  if (!s.exists()) { setHTML(el, html`<div class="page">${emptyState('🔎', 'Không tìm thấy thư.')}</div>`); return; }
  let letter = s.data();
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>${letter.mode === 'anon' ? '🕶️ Thư ẩn danh' : `🙋 ${letter.name}`}</h2><p>${LETTER_TOPICS[letter.topic]} · ${LETTER_LEVELS[letter.level]?.emoji} ${LETTER_LEVELS[letter.level]?.label} · ${fmtDateTime(letter.createdAt)}</p></div>
      <div class="row"><a class="btn" href="#/khi-em-can">← Hộp thư</a><button class="btn" id="btnClose">${letter.status === 'closed' ? '🔓 Mở lại' : '✔ Đóng thư'}</button><button class="btn btn-danger-ghost" id="btnDel">🗑️</button></div></div>
    <div id="riskBox"></div>
    <div class="card"><div class="chat" id="chat"></div>
      <form class="chat-box" id="rf"><textarea id="rtext" rows="3" maxlength="5000" placeholder="Cô trả lời em…"></textarea><button class="btn btn-primary" type="submit">Gửi</button></form></div>
    <p class="muted small" style="margin-top:10px">Gợi ý: lắng nghe, không phán xét; hẹn gặp trực tiếp nếu cần. Web không thay thế chuyên gia – trường hợp nghiêm trọng hãy phối hợp phòng tư vấn tâm lí, gia đình và gọi 111.</p></div>`);
  const chat = $('#chat', el);
  const unsub = onSnapshot(query(collection(db, 'letters', id, 'messages'), orderBy('at')), (snap) => {
    const msgs = snap.docs.map((d) => d.data());
    setHTML(chat, msgs.map((m) => html`<div class="bubble ${m.from === 'teacher' ? 'me' : 'them'}">${m.text}<small>${m.from === 'teacher' ? 'Cô' : 'Em'} · ${fmtDateTime(m.at) || 'vừa xong'}</small></div>`));
    const risks = [...new Set(msgs.filter((m) => m.from === 'student').flatMap((m) => riskCheck(m.text)))];
    setHTML($('#riskBox', el), risks.length || letter.level === 'khan_cap' ? html`<div class="card alert" style="margin-bottom:12px"><b>🚩 Cần ưu tiên:</b> ${letter.level === 'khan_cap' ? 'em chọn mức Khẩn cấp. ' : ''}${risks.length ? `Phát hiện nội dung đáng lo: ${risks.join(', ')}.` : ''}
      <ol style="margin:8px 0 0;padding-left:20px"><li>Gặp em sớm nhất có thể, bảo đảm em đang an toàn.</li><li>Không hứa giữ bí mật tuyệt đối nếu em có nguy cơ bị tổn hại.</li><li>Phối hợp Ban giám hiệu, phòng tư vấn tâm lí và gia đình (nếu phù hợp).</li><li>Gọi 111 (Tổng đài bảo vệ trẻ em) để được tư vấn cách hỗ trợ; 115 nếu nguy hiểm đến tính mạng.</li></ol></div>` : '');
    chat.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }, (err) => showError(err));
  ctx.cleanup(unsub);
  if (letter.teacherUnread || letter.status === 'new') {
    updateDoc(letterRef, { teacherUnread: false, ...(letter.status === 'new' ? { status: 'seen' } : {}) }).then(() => window.dispatchEvent(new CustomEvent('app:badges'))).catch(() => {});
  }
  $('#rf', el).addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = $('#rtext', el).value.trim(); if (!text) return;
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
      await addDoc(collection(db, 'letters', id, 'messages'), { from: 'teacher', text, at: serverTimestamp() });
      await updateDoc(letterRef, { lastAt: serverTimestamp(), lastFrom: 'teacher', studentUnread: true, teacherUnread: false, status: 'replied', preview: text.slice(0, 120), ...(letter.firstReplyAt ? {} : { firstReplyAt: serverTimestamp() }) });
      letter.firstReplyAt = letter.firstReplyAt || new Date();
      $('#rtext', el).value = '';
    } catch (err) { showError(err); } finally { btn.disabled = false; }
  });
  $('#btnClose', el).onclick = async () => {
    try { await updateDoc(letterRef, { status: letter.status === 'closed' ? 'replied' : 'closed' }); toast('Đã cập nhật.'); ctx.rerender(); } catch (err) { showError(err); }
  };
  $('#btnDel', el).onclick = async () => {
    if (!(await confirmDelete('thư này và toàn bộ tin nhắn'))) return;
    try {
      const msgs = await list(`letters/${id}/messages`);
      await Promise.all(msgs.map((m) => deleteDoc(doc(db, 'letters', id, 'messages', m.id))));
      await deleteDoc(letterRef); toast('Đã xóa thư.'); ctx.go('#/khi-em-can');
    } catch (err) { showError(err); }
  };
}

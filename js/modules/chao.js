// Lời chào khi học sinh vào web: đứng trước cửa lớp, Chín gọi tên, bấm "Vào lớp" thì hai cánh cửa mở ra trang chủ.
// Hiện mỗi lần đăng nhập; máy đã ghi nhớ đăng nhập thì mỗi ngày một lần. Sửa câu chào ở LOI, DIP bên dưới.
// Màn này ai ngồi cạnh cũng thấy nên không nhắc tới cảm xúc, thư riêng hay điểm trừ của em.
import { html, raw, setHTML, $, on, toast, showError, firstName, dateKey, todayKey, daysBetween, fmtDate } from './ui.js';
import { state, saveSettings } from './store.js';
import { sticker } from './nhan-dan.js';
import { calmMode, burst, originOf } from './fx.js';

export const greeting = (h = new Date().getHours()) => (h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối');
export const teacherCall = (s) => (/^(cô|thầy)(\s|$)/i.test(s.teacherName || '') ? s.teacherName : `cô ${s.teacherName || ''}`.trim());

const LOI = [
  'Ghế của cậu vẫn để dành đó, vào ngồi đi!', 'Cậu tới là lớp đủ vui thêm một chút rồi.', 'Hôm nay thử hỏi một câu mà bình thường cậu ngại hỏi nhé.',
  'Chưa làm xong hết cũng không sao, mình làm từng việc một.', 'Cậu nhớ uống nước chưa? Uống một ngụm rồi vào lớp nha.', 'Mỗi ngày một chút thôi, cuối năm nhìn lại sẽ thấy xa lắm.',
  'Có ai trong lớp cậu muốn cảm ơn không? Hôm nay nói luôn đi!', 'Bài khó cứ để tớ giữ hộ năm phút, cậu hít thở cái đã.', 'Lớp mình đang chờ cậu kể chuyện vui đó.',
  'Sai thì sửa, quên thì nhắc nhau. Vào thôi!', 'Hôm nay cậu muốn giỏi hơn hôm qua ở điều gì, nhỏ xíu cũng được?', 'Cậu cứ là cậu, vậy là đủ hay rồi.',
  'Tớ vừa lau bảng xong, mời cậu vào!', 'Đi học là đi gặp bạn nữa mà. Rủ ai đó cùng cố gắng nhé.', 'Một nụ cười đổi một ngày đẹp trời, cậu đổi không?', 'Cửa lớp mở rồi, bỏ bớt lo lắng ngoài này nha.'
];
const DIP = {
  '01-01': 'Chúc mừng năm mới! Trang đầu tiên của năm, mình viết thật đẹp nhé.', '03-08': 'Mồng 8 tháng 3 rồi! Cậu đã chúc mẹ, chúc cô và các bạn nữ chưa?', '03-26': 'Mừng ngày thành lập Đoàn! Tuổi trẻ của lớp mình rực rỡ lắm.',
  '04-30': 'Mừng ngày Thống nhất! Nghỉ lễ vui và an toàn nhé.', '05-01': 'Nghỉ lễ vui nhé! Phụ nhà một việc nhỏ cũng là lao động đó.', '06-01': 'Quốc tế Thiếu nhi! Lớp 9 rồi vẫn được vui như thiếu nhi nha.',
  '09-02': 'Mừng Quốc khánh! Nghỉ lễ vui và an toàn nhé.', '09-05': 'Khai giảng rồi! Năm cuối cấp, tụi mình cùng làm cho đáng nhớ nhé.', '10-20': 'Ngày Phụ nữ Việt Nam đó. Một lời chúc nhỏ cũng làm mẹ và cô vui cả ngày.',
  '11-20': 'Hôm nay là ngày Nhà giáo Việt Nam. Cậu muốn cảm ơn thầy cô nào nhất?', '12-22': 'Mừng ngày thành lập Quân đội nhân dân Việt Nam!', '12-24': 'Giáng sinh sắp tới rồi, chúc cậu một đêm thật ấm.', '12-25': 'Giáng sinh an lành nhé! Quà của tớ là một cái ôm bằng bột.'
};
// Mồng 1 Tết theo giờ Việt Nam. Ghi sẵn vì lịch âm trong trình duyệt tính theo giờ Trung Quốc và sai một ngày ở vài năm (2027, 2030).
const TET = ['2027-02-06', '2028-01-26', '2029-02-13', '2030-02-02', '2031-01-23', '2032-02-11', '2033-01-31', '2034-01-20', '2035-02-08', '2036-01-28', '2037-02-15', '2038-02-04', '2039-01-24', '2040-02-12'];
const isTet = (k) => TET.some((d) => d.slice(0, 4) === k.slice(0, 4) && k >= d && daysBetween(d, k) <= 2);
/** Câu chào của Chín. away: số ngày từ lần ghé trước (null nếu lần đầu trên máy này). */
export function pickLine(uid, now = new Date(), away = null) {
  const k = dateKey(now); const h = now.getHours(); const wd = now.getDay();
  if (isTet(k)) return 'Chúc mừng năm mới! Chúc cậu và cả nhà mình một năm bình an, nhiều tiếng cười.';
  if (DIP[k.slice(5)]) return DIP[k.slice(5)];
  if (h >= 22 || h < 4) return 'Khuya rồi đó. Xem nhanh rồi đi ngủ nha, mai còn có sức.';
  if (away >= 5) return 'Mấy hôm không gặp, tớ nhớ cậu ghê! Vào xem lớp có gì mới nào.';
  if (away === null) return 'Tớ là Chín, linh vật của lớp. Từ nay tớ đứng đây đón cậu nhé!';
  const me = [...uid].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const day = daysBetween('2026-01-05', k); // mỗi em bắt đầu từ một câu khác nhau, mỗi ngày sang câu kế tiếp
  if (wd === 1 && (me + day) % 3 === 0) return 'Đầu tuần rồi! Chọn một việc nhỏ để làm thật tốt trong tuần này nhé.';
  if (wd === 0 && (me + day) % 3 === 0) return 'Chủ nhật mà cậu vẫn ghé, vui ghê! Nhớ nghỉ ngơi nữa nha.';
  return LOI[(me + day) % LOI.length];
}
const note = (s) => { const g = s.greet; return g?.text && (!g.until || g.until >= todayKey()) ? g.text : ''; };

let now = null; let fresh = false;
/** Màn đăng nhập gọi trước khi gửi mã, để phân biệt vừa đăng nhập với mở lại trang. */
export const arriving = (yes = true) => { fresh = yes; };
/** Xong màn chào thì chạy tiếp (ví dụ pháo giấy ở trang chủ). */
export const afterGreeting = () => (now ? now.done : Promise.resolve());
/** Trang chủ báo tin trong ngày của em: { birthday, items: [[hình, chữ]] }. */
export const greetInfo = (info) => now?.tell(info);
export const dropGreeting = () => now?.close(true);

const door = (side) => html`<div class="ch-cua ${side}" aria-hidden="true"><i class="o"></i><i class="o"></i><i class="van"></i><i class="van"></i><i class="tay"></i></div>`;
function show({ name, line, text, from, className }) {
  dropGreeting(); const app = $('#app'); const el = document.createElement('div'); el.className = 'chao'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'chaoTen');
  setHTML(el, html`${door('l')}${door('r')}<div class="ch-giua"><b class="ch-bien">Lớp ${className}</b>
    <div class="ch-the"><span class="chin" aria-hidden="true"></span><h2 id="chaoTen">${greeting()}, ${name}!</h2><p class="ch-loi">${line}</p>
      ${text ? html`<p class="ch-nhan"><small>${from[0].toUpperCase() + from.slice(1)} nhắn</small>${text}</p>` : ''}
      <button type="button" class="btn btn-accent btn-lg">Vào lớp</button></div>
    <ul class="ch-tin" aria-live="polite"></ul></div>`);
  const btn = $('button', el); let finish; const done = new Promise((r) => { finish = r; }); let shut = false; const before = document.activeElement;
  const end = () => { el.remove(); finish(); };
  const close = (quick = false) => {
    if (shut) return; shut = true; if (now?.el === el) now = null; app.inert = false; document.body.classList.remove('modal-open'); document.removeEventListener('keydown', key, true);
    if (quick) { end(); return; }
    el.classList.add('mo'); (before?.isConnected && before !== document.body ? before : $('#view'))?.focus({ preventScroll: true }); setTimeout(end, calmMode() ? 260 : 1250);
  };
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { e.preventDefault(); btn.focus(); } };
  // Bấm đâu cũng vào lớp, trừ khi em đang bôi chọn chữ.
  el.addEventListener('click', (e) => { if (shut || (!e.target.closest('button') && String(getSelection()))) return; burst(originOf(btn), ['✨', '⭐', '💛'], { count: 8 }); close(); });
  const tell = ({ birthday = false, items = [] }) => {
    if (shut) return; if (birthday) { $('#chaoTen', el).textContent = `Chúc mừng sinh nhật, ${name}!`; $('.ch-loi', el).textContent = 'Hôm nay cậu là nhân vật chính. Chúc cậu tuổi mới thật nhiều niềm vui!'; }
    setHTML($('.ch-tin', el), items.slice(0, 3).map(([icon, t], i) => html`<li style="${raw(`--i:${i}`)}">${sticker(icon, { size: 34 })}<span>${t}</span></li>`));
  };
  now = { el, done, close, tell }; app.inert = true; document.body.classList.add('modal-open'); document.addEventListener('keydown', key, true); document.body.append(el); btn.focus({ preventScroll: true });
}
/** Gọi khi đã biết ai đăng nhập. */
export function greetStudent(user, s = state.settings) {
  const k = `chao:${user.uid}`; const t = todayKey(); let last = null; const just = fresh; fresh = false;
  try { last = localStorage.getItem(k); localStorage.setItem(k, t); } catch { /* máy chặn lưu */ }
  if (user.role !== 'student' || s.greet?.on === false || (!just && last === t)) return;
  show({ name: firstName(user.displayName), line: pickLine(user.uid, new Date(), last ? daysBetween(last, t) : null), text: note(s), from: teacherCall(s), className: s.className });
}

// ---------- GVCN chỉnh lời chào (trong Cài đặt lớp) ----------
export const greetCard = (s) => { const g = s.greet || {}; const old = g.text && g.until && g.until < todayKey(); return html`<form class="card" id="chaoCard" novalidate><h3>👋 Lời chào khi học sinh vào web</h3>
  <p class="small muted" style="margin-top:0">Chín gọi tên từng em và chào theo buổi, theo ngày lễ, sinh nhật, kèm việc trong ngày. Mỗi em mỗi ngày một câu khác nhau.</p>
  <label class="check"><input type="checkbox" id="chaoBat" ${g.on === false ? '' : 'checked'}> <span>Chào khi các em đăng nhập</span></label>
  <div class="form-grid" style="margin-top:10px"><div class="field"><label for="chaoText">Lời cô nhắn cả lớp (không bắt buộc)</label><textarea id="chaoText" rows="2" maxlength="200" placeholder="VD: Tuần này lớp mình thi giữa kì, các em ngủ sớm và ăn sáng đầy đủ nhé!">${g.text || ''}</textarea></div>
    <div class="field half"><label for="chaoDen">Hiện đến hết ngày</label><input id="chaoDen" type="date" value="${g.until || ''}"><small class="help">${old ? `Lời nhắn đã hết hạn từ ${fmtDate(g.until)}, các em không còn thấy.` : 'Để trống thì hiện đến khi cô đổi.'}</small></div></div>
  <div class="row" style="flex-wrap:wrap;gap:8px"><button type="submit" class="btn btn-primary">Lưu lời chào</button><button type="button" class="btn" id="chaoThu">Xem thử</button></div></form>`; };
export function bindGreetCard(ctx) {
  const f = $('#chaoCard', ctx.el); const read = () => ({ on: $('#chaoBat', f).checked, text: $('#chaoText', f).value.trim(), until: $('#chaoDen', f).value });
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const g = read(); if (g.text && g.until && g.until < todayKey()) { toast('Ngày hết hạn đã qua, cô chọn lại ngày giúp em nhé.', 'err'); return; }
    try { await saveSettings({ greet: g }); toast(g.on ? 'Đã lưu lời chào.' : 'Đã tắt lời chào khi đăng nhập.'); } catch (err) { showError(err); }
  });
  on(f, 'click', '#chaoThu', () => { const s = state.settings; show({ name: 'An', line: pickLine('xem-thu', new Date(), 1), text: read().text, from: teacherCall(s), className: s.className }); greetInfo({ items: [['truc-nhat', 'Hôm nay cậu trực nhật'], ['/bang-tin', '2 tin mới trên bảng tin']] }); });
  ctx.cleanup(dropGreeting);
}

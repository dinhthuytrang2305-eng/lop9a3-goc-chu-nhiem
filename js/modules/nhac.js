// Nút nhạc: thư giãn và truyền động lực. Tệp nhạc nằm trong thư mục nhac/ (bản quyền: xem nhac/NGUON.md).
// Không tự phát: chỉ có tiếng khi người dùng bấm. Nhạc phát tiếp khi chuyển trang, tắt khi đăng xuất.
import { html, setHTML, modal, on, $, toast } from './ui.js';

const LISTS = {
  thu_gian: {
    name: 'Thư giãn', emoji: '🌿', sub: 'Piano chậm, nghe khi mệt hoặc trước giờ ngủ',
    tracks: [
      { id: 'gymnopedie', name: 'Gymnopédie số 1', by: 'Erik Satie', len: '2:01' },
      { id: 'clair', name: 'Ánh trăng (Clair de lune)', by: 'Claude Debussy', len: '4:42' },
      { id: 'bach', name: 'Khúc dạo đầu cung Đô trưởng', by: 'J. S. Bach', len: '2:24' },
      { id: 'arabesque', name: 'Arabesque số 1', by: 'Claude Debussy', len: '4:39' }
    ],
    lines: [
      'Thả lỏng vai, hít vào thật chậm. Mình nghỉ một chút rồi làm tiếp nhé.',
      'Nghỉ ngơi cũng là một phần của việc học.',
      'Hôm nay chưa xong hết cũng không sao. Mai mình làm tiếp.',
      'Rời mắt khỏi màn hình, uống một ngụm nước và nghe hết bài này nhé.',
      'Có chuyện khó nói, bạn có thể kể với cô chủ nhiệm hoặc người lớn mà bạn tin.'
    ]
  },
  dong_luc: {
    name: 'Truyền động lực', emoji: '🔥', sub: 'Giai điệu vui, nghe trước khi vào việc',
    tracks: [
      { id: 'ode', name: 'Khúc hoan ca (Ode to Joy)', by: 'L. van Beethoven', len: '1:21' },
      { id: 'turca', name: 'Hành khúc Thổ Nhĩ Kỳ', by: 'W. A. Mozart', len: '2:05' },
      { id: 'entertainer', name: 'The Entertainer', by: 'Scott Joplin', len: '4:15' }
    ],
    lines: [
      'Bắt đầu bằng một bài dễ thôi. Làm xong là có đà ngay.',
      'So với chính mình hôm qua, hôm nay nhích thêm một chút là được.',
      'Sai ở đâu, mình hiểu thêm ở đó.',
      'Chọn một việc, đặt 25 phút, cất điện thoại sang bên. Bắt đầu nào!',
      'Kì thi vào 10 là một chặng đường, mình đi từng bước chắc chắn.',
      'Cả lớp 9A3 đang cùng cố gắng với bạn.'
    ]
  }
};
const MOOD_OF = Object.fromEntries(Object.entries(LISTS).flatMap(([m, l]) => l.tracks.map((t) => [t.id, m])));
const trackOf = (id) => LISTS[MOOD_OF[id]].tracks.find((t) => t.id === id);

let audio = null; let cur = null; let playing = false; let lineNo = 0;
const watchers = new Set();
const readVol = () => { try { const v = Number(localStorage.getItem('nhac:vol') ?? NaN); return v >= 0.05 && v <= 1 ? v : 0.5; } catch { return 0.5; } };
const notify = () => { syncButton(); watchers.forEach((f) => f()); };

function ensureAudio() {
  if (audio) return audio;
  audio = new Audio(); audio.preload = 'none'; audio.volume = readVol();
  audio.addEventListener('playing', () => { playing = true; notify(); });
  audio.addEventListener('pause', () => { playing = false; notify(); });
  audio.addEventListener('ended', () => step());
  audio.addEventListener('error', () => {
    if (!cur) return;
    playing = false; cur = null; notify(); toast('Không tải được bài nhạc. Kiểm tra mạng rồi thử lại nhé.', 'err');
  });
  return audio;
}
function play(id) {
  const a = ensureAudio();
  if (cur !== id) { cur = id; a.src = new URL(`../../nhac/${id}.mp3`, import.meta.url).href; }
  a.play().catch((e) => { if (e.name === 'NotAllowedError') toast('Trình duyệt chưa cho phát tiếng. Bấm lại nút phát nhé.', 'err'); });
  if ('mediaSession' in navigator && 'MediaMetadata' in window) {
    const t = trackOf(id);
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.name, artist: t.by, album: 'Góc chủ nhiệm' });
    navigator.mediaSession.setActionHandler('nexttrack', () => step());
  }
  notify();
}
function step() {
  if (!cur) return;
  const list = LISTS[MOOD_OF[cur]].tracks; const i = list.findIndex((t) => t.id === cur);
  play(list[(i + 1) % list.length].id);
}
const pause = () => audio?.pause();
/** Tạm dừng nhạc nền (khi mở video) để không lẫn tiếng. */
export const pauseMusic = pause;
/** Đăng xuất: tắt hẳn, không để nhạc của người trước phát tiếp trên máy dùng chung. */
export function stopMusic() {
  if (!audio) return;
  cur = null; playing = false; audio.pause(); audio.removeAttribute('src'); audio.load(); notify();
}
export function toggleMood(mood) {
  if (playing && MOOD_OF[cur] === mood) pause();
  else { if (cur == null || MOOD_OF[cur] !== mood) lineNo = Math.floor(Math.random() * LISTS[mood].lines.length); play(cur && MOOD_OF[cur] === mood ? cur : LISTS[mood].tracks[0].id); }
}
export const isPlaying = (mood) => playing && (!mood || MOOD_OF[cur] === mood);
/** Gọi f mỗi khi nhạc đổi trạng thái; trả về hàm gỡ. */
export function watchMusic(f) { watchers.add(f); return () => watchers.delete(f); }

/** Nút nhạc trên thanh đầu trang: chuyển động khi đang phát. */
export function syncButton() {
  const b = document.getElementById('btnNhac'); if (!b) return;
  b.classList.toggle('playing', playing);
  const label = playing && cur ? `Đang phát: ${trackOf(cur).name}. Mở bảng nhạc` : 'Nhạc thư giãn, truyền động lực';
  b.title = label; b.setAttribute('aria-label', label);
}

export function openMusic() {
  const m = modal({
    title: '🎵 Góc âm nhạc',
    body: html`<div class="nhac-moods">${Object.entries(LISTS).map(([k, l], i) => html`
        <button class="nhac-mood" data-mood="${k}" ${i ? '' : 'autofocus'}><span class="nhac-emoji" aria-hidden="true">${l.emoji}</span><b>${l.name}</b><small>${l.sub}</small><span class="nhac-state" data-state="${k}"></span></button>`)}</div>
      <p class="nhac-line" id="nhacLine" role="status"></p>
      <div class="nhac-vol" id="nhacVolBox"><label for="nhacVol">🔊 Âm lượng</label><input type="range" id="nhacVol" min="5" max="100" step="5" value="${Math.round(readVol() * 100)}"></div>
      ${Object.values(LISTS).map((l) => html`<h4 class="nhac-h">${l.emoji} ${l.name}</h4><div class="list">${l.tracks.map((t) => html`
        <button class="list-item clickable nhac-track" data-track="${t.id}"><span class="nhac-ico" aria-hidden="true">▶</span><span class="li-main"><span class="li-title">${t.name}</span><span class="li-sub">${t.by} · ${t.len}</span></span></button>`)}</div>`)}
      <p class="muted small">Nhạc phát tiếp khi chuyển trang. Mỗi bài khoảng 1–3 MB, nên dùng Wi-Fi.</p>`,
    actions: html`<button class="btn" id="nhacNext">⏭ Bài khác</button><button class="btn btn-primary" id="nhacPause"></button>`
  });
  const draw = () => {
    if (!m.el.isConnected) { off(); return; }
    m.el.querySelectorAll('[data-mood]').forEach((b) => { const o = isPlaying(b.dataset.mood); b.setAttribute('aria-pressed', String(o)); b.querySelector('.nhac-state').textContent = o ? '⏸ Đang phát' : '▶ Phát'; });
    m.el.querySelectorAll('[data-track]').forEach((b) => { const o = playing && b.dataset.track === cur; b.setAttribute('aria-pressed', String(o)); b.querySelector('.nhac-ico').textContent = o ? '⏸' : '▶'; });
    const l = cur && LISTS[MOOD_OF[cur]];
    setHTML($('#nhacLine', m.el), l ? html`${l.emoji} ${l.lines[lineNo % l.lines.length]}` : html`Chọn một kiểu nhạc để bắt đầu.`);
    $('#nhacPause', m.el).textContent = playing ? '⏸ Tạm dừng' : cur ? '▶ Phát tiếp' : '▶ Phát'; $('#nhacNext', m.el).disabled = !cur;
  };
  const off = watchMusic(draw);
  draw();
  on(m.el, 'click', '[data-mood]', (e, t) => toggleMood(t.dataset.mood));
  on(m.el, 'click', '[data-track]', (e, t) => { if (playing && cur === t.dataset.track) pause(); else { lineNo++; play(t.dataset.track); } });
  $('#nhacPause', m.el).onclick = () => (playing ? pause() : play(cur || LISTS.thu_gian.tracks[0].id));
  $('#nhacNext', m.el).onclick = () => { lineNo++; step(); };
  $('#nhacVol', m.el).addEventListener('input', (e) => {
    const v = Number(e.target.value) / 100; ensureAudio().volume = v;
    try { localStorage.setItem('nhac:vol', v); } catch { /* máy chặn lưu */ }
  });
  // iPhone không cho web chỉnh âm lượng: ẩn thanh kéo, dùng nút cứng của máy.
  const probe = new Audio(); probe.volume = 0.3; $('#nhacVolBox', m.el).hidden = Math.abs(probe.volume - 0.3) > 0.01;
}

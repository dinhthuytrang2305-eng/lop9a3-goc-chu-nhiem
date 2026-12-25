// "Sân trường sống": khung cảnh đầu trang chủ và trang đăng nhập, cùng linh vật Chín (số 9 đeo khăn quàng đỏ).
//  - Mỗi con diều là một tổ, bay cao thấp theo điểm thi đua tuần này.
//  - Cây phượng nở dần tới ngày thi vào 10.
//  - Bầu trời đổi theo giờ thật trên máy; giao diện tối luôn là trời đêm.
import { html, raw, esc, fmtPoints, clamp } from './ui.js';
import { SERIES } from './charts.js';
import { calmMode } from './fx.js';
import { toheUrl } from './nhan-dan.js';
import { use3d, stage } from './ba-chieu.js';

// ---------- Trời ----------
export function skyNow(d = new Date()) {
  if (document.documentElement.dataset.theme === 'dark') return 'dem';
  const h = d.getHours() + d.getMinutes() / 60;
  return h < 5 ? 'dem' : h < 7.5 ? 'sang' : h < 16.5 ? 'ngay' : h < 18.75 ? 'chieu' : 'dem';
}

// ---------- Linh vật Chín ----------
const EYES = {
  mo: '<g fill="#21134f"><ellipse cx="45" cy="50" rx="4.6" ry="6"/><ellipse cx="67" cy="50" rx="4.6" ry="6"/></g><g fill="#fff"><circle cx="46.800" cy="47.500" r="1.800"/><circle cx="68.800" cy="47.500" r="1.800"/></g>',
  cuoi: '<g fill="none" stroke="#21134f" stroke-width="4" stroke-linecap="round"><path d="M40 52q5-8 10 0M62 52q5-8 10 0"/></g>',
  nham: '<g fill="none" stroke="#21134f" stroke-width="4" stroke-linecap="round"><path d="M40 49q5 6 10 0M62 49q5 6 10 0"/></g>',
  lo: '<g fill="#21134f"><ellipse cx="46" cy="52" rx="4" ry="5.200"/><ellipse cx="66" cy="52" rx="4" ry="5.200"/></g><g fill="none" stroke="#21134f" stroke-width="3" stroke-linecap="round"><path d="M39 43l9-4M73 43l-9-4"/></g>'
};
const MOUTH = {
  toe: '<path d="M46 58h20q-1 13-10 13t-10-13z" fill="#21134f"/><path d="M50 67q6-5 12 0-2 4-6 4t-6-4z" fill="#ff6b5b"/>',
  cuoi: '<path d="M48 60q8 9 16 0" fill="none" stroke="#21134f" stroke-width="3.600" stroke-linecap="round"/>',
  ngang: '<path d="M50 63h12" fill="none" stroke="#21134f" stroke-width="3.600" stroke-linecap="round"/>',
  lo: '<path d="M48 65q4-5 8 0t8 0" fill="none" stroke="#21134f" stroke-width="3.400" stroke-linecap="round"/>',
  meu: '<path d="M48 67q8-9 16 0" fill="none" stroke="#21134f" stroke-width="3.600" stroke-linecap="round"/>',
  o: '<ellipse cx="56" cy="64" rx="4" ry="5" fill="#21134f"/>'
};
const LOOK = { 5: ['cuoi', 'toe'], 4: ['mo', 'cuoi'], 3: ['mo', 'ngang'], 2: ['lo', 'lo'], 1: ['lo', 'meu'], ben: ['nham', 'cuoi'], ngu: ['nham', 'o'], chao: ['mo', 'toe'] };
const cheeks = '<g fill="#ff8fb3" opacity=".75"><ellipse cx="36" cy="60" rx="5" ry="3.200"/><ellipse cx="76" cy="60" rx="5" ry="3.200"/></g>';

/** Khuôn mặt tròn cho 5 mức cảm xúc. */
export const moodFace = (v) => html`<img class="face" src="${raw(toheUrl(`mat-${v}`))}" width="60" height="60" alt="" draggable="false">`;
/** Chín nặn bột (ảnh chụp sẵn), đổi màu theo màu giao diện nhờ biến --chin-img trong css/effects.css. */
export const chin = () => raw('<span class="chin" aria-hidden="true"></span>');

/** look: 1–5, 'ben' (ngồi bên cạnh), 'ngu', 'chao'. Màu thân lấy theo "Màu của em". */
function chinVe(look = 4, { hat = false, cls = '' } = {}) {
  const [e, m] = LOOK[look] || LOOK[4];
  return raw(`<svg class="chin ${cls}" viewBox="0 0 124 162" aria-hidden="true">
    <ellipse cx="62" cy="155" rx="42" ry="6" fill="#21134f" opacity=".18"/>
    <g class="chin-body"><path d="M92 98q17-6 20-27" fill="none" stroke="var(--chin-d)" stroke-width="11" stroke-linecap="round"/><circle cx="112" cy="70" r="7.500" fill="var(--chin)"/>
    <path d="M86 56v34q0 46-46 48" fill="none" stroke="var(--chin)" stroke-width="31" stroke-linecap="round"/>
    <path d="M97 84v6q0 57-57 59.500" fill="none" stroke="var(--chin-d)" stroke-width="8" stroke-linecap="round"/>
    <circle cx="56" cy="54" r="46" fill="var(--chin)"/><path d="M93 26a46 46 0 0 1-62 66 48 48 0 0 0 62-66z" fill="var(--chin-d)"/>
    <path d="M21 41q7-20 27-25" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>
    <circle cx="56" cy="55" r="31" fill="#fff7ea"/>${cheeks}${EYES[e]}${MOUTH[m]}
    <path d="M64 97q18 6 40-8l1 11q-20 14-43 8z" fill="#ff4b33"/><path d="M88 101l-9 25 12-5 9 9-1-30z" fill="#d42f1a"/><circle cx="90" cy="102" r="7" fill="#ff4b33"/>
    ${look === 'ben' ? '<path d="M28 124c-11-7-14-11-14-16a7.500 7.500 0 0 1 14-4 7.500 7.500 0 0 1 14 4c0 5-3 9-14 16z" fill="#ff86c2"/>' : ''}
    ${hat ? '<path d="M36 14 62-8l8 30z" fill="#ffc91f"/><path d="M47 5l20 6 3 11-26-13z" fill="#2aa8ff"/><circle cx="62" cy="-8" r="6" fill="#ff86c2"/>' : ''}</g></svg>`);
}

// ---------- Cảnh vật ----------
const CLOUD = '<svg viewBox="0 -8 120 58" aria-hidden="true"><path d="M20 46a17 17 0 0 1-1-34 25 25 0 0 1 46-6 19 19 0 0 1 30 10 15 15 0 0 1 5 30z" fill="var(--cloud)"/></svg>';
const school = (name) => {
  const now = new Date(); const h = (now.getHours() % 12) * 30 + now.getMinutes() / 2; const mi = now.getMinutes() * 6;
  const win = (x, y) => `<rect x="${x}" y="${y}" width="24" height="24" rx="3" fill="var(--win)"/><path d="M${x + 12} ${y}v24M${x} ${y + 12}h24" stroke="var(--wall-d)" stroke-width="2.500"/><rect x="${x - 6}" y="${y}" width="6" height="24" rx="2" fill="var(--shut)"/><rect x="${x + 24}" y="${y}" width="6" height="24" rx="2" fill="var(--shut)"/>`;
  return `<svg class="ys-school" viewBox="0 0 320 180" aria-hidden="true">
    <path d="M14 178V40" stroke="var(--pole)" stroke-width="4" stroke-linecap="round"/><path d="M16 38h44q-6 8 0 15t0 15H16z" fill="#e52420"/><path d="M36 43.500l2.200 6.300h6.600l-5.300 4 2 6.400-5.500-3.900-5.500 3.900 2-6.400-5.300-4h6.600z" fill="#ffe04a"/>
    <rect x="50" y="76" width="256" height="104" fill="var(--wall)"/><path d="M212 76h94v104H212z" fill="var(--wall-d)" opacity=".55"/>
    <path d="M40 78 60 52h236l20 26z" fill="var(--roof)"/><path d="M212 52h84l20 26H212z" fill="var(--roof-d)"/>
    ${[66, 106].map((x) => win(x, 90) + win(x, 134)).join('')}${[232, 272].map((x) => win(x, 90) + win(x, 134)).join('')}
    <path d="M140 180V54l38-30 38 30v126z" fill="var(--wall)"/><path d="M178 24l38 30v126h-38z" fill="var(--wall-d)" opacity=".55"/><path d="M130 58l48-39 48 39-6 7-42-33-42 33z" fill="var(--roof)"/>
    <circle cx="178" cy="66" r="16" fill="#fff"/><circle cx="178" cy="66" r="16" fill="none" stroke="var(--roof-d)" stroke-width="3"/><g stroke="#21134f" stroke-linecap="round"><path d="M178 66v-8" stroke-width="3.400" transform="rotate(${h} 178 66)"/><path d="M178 66V55" stroke-width="2.200" transform="rotate(${mi} 178 66)"/></g>
    <rect x="146" y="90" width="64" height="22" rx="4" fill="var(--roof-d)"/><text x="178" y="107" text-anchor="middle" font-family="var(--display)" font-size="17" fill="#fff">${esc(name)}</text>
    <path d="M158 180v-38a20 20 0 0 1 40 0v38z" fill="var(--shut)"/><path d="M178 122v58" stroke="var(--wall)" stroke-width="3"/></svg>`;
};
const SPOTS = [[62, 58], [120, 34], [168, 66], [92, 80], [40, 86], [140, 78], [190, 88], [96, 46], [148, 48], [70, 92], [116, 62], [176, 98], [30, 72], [128, 98], [84, 66], [156, 92], [52, 74], [108, 88], [200, 76], [136, 58], [78, 44], [182, 78], [100, 70], [150, 64], [58, 100], [122, 82], [164, 80], [44, 62], [88, 100], [112, 44]];
/** bloom 0–1: tỉ lệ hoa đã nở. */
const tree = (bloom) => {
  const n = Math.round(clamp(bloom, 0, 1) * (SPOTS.length - 3)) + 3;
  const flower = ([x, y], i) => `<g transform="translate(${x} ${y}) rotate(${i * 47})"><circle cx="0" cy="-5" r="5" fill="#ff4b33"/><circle cx="4.800" cy="-1.500" r="5" fill="#ff4b33"/><circle cx="3" cy="4" r="5" fill="#ff6a45"/><circle cx="-3" cy="4" r="5" fill="#ff4b33"/><circle cx="-4.800" cy="-1.500" r="5" fill="#ff6a45"/><circle r="2.200" fill="#ffd23f"/></g>`;
  return `<svg class="ys-tree" viewBox="0 0 230 220" aria-hidden="true">
    <path d="M104 218q8-52-2-82L64 104l7-6 38 26 4-38h9l1 38 41-30 6 7-43 38q-6 34 6 79z" fill="var(--trunk)"/><path d="M118 124l5-38h-1l1 38 41-30 6 7-43 38q-6 34 6 79h-12q-6-50-3-94z" fill="var(--trunk-d)"/>
    <path d="M10 92q-8-22 14-30 4-24 32-24 14-24 46-22 30-18 58 6 28-2 36 22 26 8 24 34-4 22-30 22-16 12-36 4-18 14-40 4-20 12-40 0-18 10-34 0-24 2-30-16z" fill="var(--leaf)"/>
    <path d="M10 92q4 6 14 6 18 6 34-4 20 10 42-2 20 10 42-2 20 8 36-4 20 2 42-22 2 6 0 14-4 22-30 22-16 12-36 4-18 14-40 4-20 12-40 0-18 10-34 0-24 2-30-16z" fill="var(--leaf-d)"/>
    <path d="M30 62q4-18 28-19M74 34q12-14 34-11M134 26q16-6 28 4" fill="none" stroke="var(--leaf-l)" stroke-width="7" stroke-linecap="round"/>
    ${SPOTS.slice(0, n).map(flower).join('')}</svg>`;
};
const kite = (color, label) => `<svg viewBox="0 0 90 136" aria-hidden="true"><g class="kt-tail"><path d="M45 88q-13 12-1 22t-3 23" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/><path d="M41 101l-12-5v11zM41 101l12-4-1 11zM46 119l-11-5v11zM46 119l12-4-1 11z" fill="#ffd23f"/></g>
  <path d="M45 3 82 42 45 90 8 42z" fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="M45 3 82 42 45 90 8 42z" fill="${color}"/><path d="M45 3 82 42 45 90z" fill="#21134f" opacity=".2"/><path d="M45 3v87M8 42h74" stroke="#fff" stroke-width="2" opacity=".55"/>
  <circle cx="45" cy="42" r="19" fill="#fff"/><text x="45" y="51" text-anchor="middle" font-family="var(--display)" font-size="25" fill="#21134f">${esc(label)}</text></svg>`;
const CROWN = '<svg class="kt-crown" viewBox="0 0 40 28" aria-hidden="true"><path d="M3 24 1 6l10 8 9-13 9 13 10-8-2 18z" fill="#ffd23f" stroke="#21134f" stroke-width="2.500" stroke-linejoin="round"/></svg>';

/** Độ cao 0–1 của từng con diều. Tổ thấp điểm nhất vẫn đang bay. */
export function altitudes(points) {
  const hi = Math.max(...points), lo = Math.min(...points);
  if (hi === lo) return points.map(() => (hi > 0 ? 0.55 : 0.3));
  return points.map((p) => 0.12 + 0.88 * ((p - lo) / (hi - lo)));
}
/** Hoa phượng nở dần trong khoảng 270 ngày trước kì thi; sau kì thi nở rộ. */
export const bloomOf = (days) => (days == null ? 0.45 : days < 0 ? 1 : clamp(1 - days / 270, 0, 1));

/**
 * kites: [{ label, points, name, color, href }]; mine: vị trí con diều Chín đang cầm dây (-1: không có).
 * head: chữ đầu trang; ground: phần dưới sân (chọn cảm xúc, nút bấm); say: lời của Chín.
 */
export function yard({ head, kites, mine = -1, days = null, className = '9A3', look = 4, hat = false, say = '', ground = '', sign = true, cls = '' }) {
  const alt = altitudes(kites.map((k) => k.points ?? 0)); const top = Math.max(...kites.map((k) => k.points ?? 0)); const n = kites.length;
  const pos = kites.map((_, i) => ({ x: ((i + 0.5) / n) * 100, y: 100 - (46 + alt[i] * 36) }));
  const line = (q, x, y, c) => `<path d="M${q.x} ${q.y} Q${(q.x * 0.6 + x * 0.4).toFixed(1)} ${(q.y + (y - q.y) * 0.72).toFixed(1)} ${x.toFixed(1)} ${y}" class="${c}"/>`;
  // Dây diều của tổ mình nối vào tay Chín; vị trí tay khác nhau giữa điện thoại và máy tính.
  const string = (q, i) => (i === mine ? line(q, 22.5, 90.5, 'own m') + line(q, 11.9, 88, 'own d') : line(q, 22 + i * (60 / Math.max(1, n - 1)), 100, ''));
  const petals = calmMode() || bloomOf(days) < 0.2 ? '' : html`<span class="ys-petals" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => html`<i style="--i:${i}"></i>`)}</span>`;
  const data = JSON.stringify({ kites: kites.map((k, i) => ({ label: k.label, points: k.points, color: k.color, alt: alt[i] })), mine, bloom: bloomOf(days), className, look, hat, login: !sign });
  return html`<section class="yard ${cls}" data-san="${data}">
    <div class="ys-sky" aria-hidden="true"><i class="ys-sun"></i><i class="ys-stars"></i>${raw(`<span class="ys-cloud a">${CLOUD}</span><span class="ys-cloud b">${CLOUD}</span><span class="ys-cloud c">${CLOUD}</span>`)}</div>
    <div class="ys-in"><div class="ys-head">${head}</div>
      <div class="ys-air">
        <i class="ys-hill" aria-hidden="true"></i>${raw(school(className))}${raw(tree(bloomOf(days)))}${petals}
        ${sign && days != null && days >= 0 ? html`<a class="ys-sign" href="#/huong-nghiep?tab=ke-hoach" title="Hoa phượng nở dần tới ngày thi vào 10"><b>${days}</b> ngày tới kì thi</a>` : ''}
        <svg class="ys-strings" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${raw(pos.map(string).join(''))}</svg>
        ${kites.map((k, i) => { const body = html`${k.points > 0 && k.points === top ? raw(CROWN) : ''}${raw(kite(k.color, k.label))}${k.points == null ? '' : html`<b class="kt-pts">${fmtPoints(k.points)}</b>`}`; const st = raw(`left:${pos[i].x.toFixed(1)}%;top:${pos[i].y.toFixed(1)}%;--i:${i}`);
          return k.href ? html`<a class="kite ${i === mine ? 'own' : ''}" style="${st}" href="${k.href}" aria-label="${k.name}: ${fmtPoints(k.points)} điểm tuần này">${body}${i === mine ? html`<small>Tổ em</small>` : ''}</a>` : html`<span class="kite" style="${st}" aria-hidden="true">${body}</span>`; })}
      </div></div>
    <div class="ys-ground"><div class="ys-in"><button class="ys-chin" type="button" aria-label="Chín, linh vật của lớp">${chinVe(look, { hat })}</button>${say ? html`<p class="ys-say" role="status">${say}</p>` : ''}${ground}</div></div>
  </section>`;
}
export const groupColor = (g) => SERIES[(g - 1) % SERIES.length];

const LINES = [
  'Uống ngụm nước đi, ngồi thẳng lưng nữa nhé!', 'Học 25 phút, nghỉ 5 phút. Thử cùng tớ không?', 'Hôm nay cậu đã cười với ai chưa?', 'Một câu hỏi trên lớp còn hơn một tối tự đoán.',
  'Điểm thấp hôm nay chỉ là điểm của hôm nay.', 'Tối nay cất điện thoại sớm 30 phút nha.', 'Cảm ơn một bạn đã giúp cậu tuần này đi!', 'Bài khó thì chia nhỏ ra, làm phần dễ nhất trước.',
  'Lớp 9 trôi nhanh lắm. Chụp thêm ảnh với nhau đi!', 'Tớ là số 9, nhưng không ai cần đứng nhất mọi thứ cả.'
];
/** Dựng sân 3D trên phần hình phẳng. Chưa kịp dựng trong 2,5 giây thì cho xem hình phẳng trước. */
let live = null;
function rise(done = false) {
  const el = live; if (!el?.isConnected || !use3d()) return;
  const wait = setTimeout(() => el.classList.add('phang'), 2500); const data = { ...JSON.parse(el.dataset.san), ...(el.mat ? { look: el.mat } : {}), sky: skyNow() };
  const probe = document.createElement('i'); el.append(probe); data.kites.forEach((k) => { probe.style.color = k.color; k.color = getComputedStyle(probe).color; }); probe.remove(); // var(--…) → màu thật cho bột
  stage().then((m) => m?.showYard(el, data, { done })).catch((e) => { console.warn('3D', e); el.classList.remove('d3'); el.classList.add('phang'); }).finally(() => clearTimeout(wait));
}
['app:theme', 'app:mau', 'app:3d'].forEach((e) => window.addEventListener(e, () => rise(true)));

/** Chạm vào Chín: nhảy lên và nói một câu. */
export function bindYard(root) {
  const y = root.querySelector('.yard'); const b = root.querySelector('.ys-chin'); if (!b) return; live = y; rise();
  let i = Math.floor(Math.random() * LINES.length);
  b.addEventListener('click', () => {
    const say = root.querySelector('.ys-say'); if (say) { say.textContent = LINES[i++ % LINES.length]; say.animate?.([{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: calmMode() ? 0 : 180 }); }
    y.dispatchEvent(new Event('chin-nhay'));
    if (!calmMode()) b.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(-22px) rotate(-7deg)', offset: 0.35 }, { transform: 'translateY(0) scale(1.06,.92)', offset: 0.75 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
  });
}
/** Đổi nét mặt và lời nói của Chín sau khi em chọn cảm xúc. */
export const chinFor = (mood) => ({ 5: [5, 'Vui thế! Chia cho tớ một nửa với.'], 4: ['chao', 'Hôm nay ổn áp đó nha!'], 3: [4, 'Bình thường cũng là một ngày tốt.'], 2: ['ben', 'Tớ ngồi đây với cậu. Từ từ thôi nhé.'], 1: ['ben', 'Tớ ngồi đây với cậu. Từ từ thôi nhé.'] }[mood]);
export function setChin(root, mood) {
  const x = chinFor(mood); if (!x) return;
  const b = root.querySelector('.ys-chin'); const s = root.querySelector('.ys-say');
  const y = root.querySelector('.yard'); if (y) { y.mat = x[0]; y.dispatchEvent(new CustomEvent('chin-mat', { detail: x[0] })); }
  if (b) b.innerHTML = String(chinVe(x[0])); if (s) s.textContent = x[1];
}

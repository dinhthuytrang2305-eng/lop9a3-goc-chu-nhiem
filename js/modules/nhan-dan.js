// Bộ nhãn dán vẽ riêng cho lớp, thay emoji ở menu và đầu trang (emoji mỗi máy hiện một kiểu).
// Mỗi hình vẽ trên khung 48×48. Viền trắng quanh hình được tạo bằng cách vẽ thêm một lớp nền trắng nét dày phía sau.
import { html, raw } from './ui.js';

const R = '#ff4b33', RD = '#d42f1a', Y = '#ffc91f', YD = '#eea500', B = '#2aa8ff', BD = '#0f7fd6', G = '#23b96c', GD = '#128a4d';
const P = '#ff86c2', PD = '#e8569f', V = '#7c52ff', VD = '#5a2fe0', K = '#21134f', W = '#fff', C = '#fff0c9', O = '#ff944d';
const r = (x, y, w, h, rx, f, x2 = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${x2}/>`;
const c = (x, y, rr, f, x2 = '') => `<circle cx="${x}" cy="${y}" r="${rr}" fill="${f}" ${x2}/>`;
const p = (d, f, x2 = '') => `<path d="${d}" fill="${f}" ${x2}/>`;
const l = (d, s, w = 2.6) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const star = (x, y, s, f) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const k = i % 2 ? s * 0.45 : s; d += `${i ? 'L' : 'M'}${(x + k * Math.cos(a)).toFixed(1)} ${(y + k * Math.sin(a)).toFixed(1)}`; } return p(`${d}Z`, f, `stroke="${f}" stroke-width="1.4" stroke-linejoin="round"`); };
const petals = (x, y, n, rr, d, f) => Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n; return c((x + d * Math.cos(a)).toFixed(1), (y + d * Math.sin(a)).toFixed(1), rr, f); }).join('');

const ART = {
  '/': r(9, 21, 30, 21, 3, Y) + p('M30 21h9v18a3 3 0 0 1-3 3h-6z', YD) + p('M24 5 44 22a2 2 0 0 1-1.4 3.6H5.4A2 2 0 0 1 4 22z', R) + p('M24 5 44 22a2 2 0 0 1-1.4 3.6H24z', RD) + r(19, 29, 10, 13, 2, VD) + c(26.4, 36, 1.2, Y),
  '/thi-dua': p('M27 3 43 17 25 35 11 15z', R) + p('M27 3 43 17 25 35z', O) + l('M27 3 25 35M11 15l32 2', W, 1.6) + l('M25 35c-7 1-3 6-9 6-5 0-4-5-10-2', BD, 2.4) + p('M17 37l-5-1 2 5zM17 41l4 3 1-5z', Y),
  '/vinh-danh': p('M13 3h9l5 16h-8z', B) + p('M35 3h-9l-5 16h8z', BD) + c(24, 30, 14, Y) + p('M24 16a14 14 0 0 1 0 28z', YD) + c(24, 30, 9.5, C) + star(24, 30.4, 6.2, R),
  '/hoc-sinh': r(5, 10, 38, 29, 5, B) + p('M24 10h14a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5H24z', BD) + r(9, 15, 30, 20, 3, W) + c(17.5, 22, 4, O) + p('M11 33c0-8 13-8 13 0z', V) + l('M28 21h7M28 26h7M28 31h4', K, 2.2),
  '/nhat-ky': r(9, 5, 30, 38, 5, V) + p('M9 10a5 5 0 0 1 5-5h2v38h-2a5 5 0 0 1-5-5z', VD) + r(20, 11, 14, 9, 2, C) + l('M23 15.5h8', K, 2) + p('M31 26l9-9 4 4-9 9-5 1z', Y) + p('M40 17l4 4 1.6-1.6a2 2 0 0 0 0-2.8l-1.2-1.2a2 2 0 0 0-2.8 0z', P),
  '/bang-tin': p('M8 19h9L36 8v30L17 28H8a4 4 0 0 1-4-4v-1a4 4 0 0 1 4-4z', R) + p('M17 28 36 38V23H4v1a4 4 0 0 0 4 4z', RD) + r(34, 6, 5, 34, 2.5, Y) + p('M12 28h7l2 11a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-2.5z', VD) + l('M43 17l3-2M44 23h3M43 29l3 2', O, 2.6),
  '/lich': r(6, 9, 36, 33, 5, W) + p('M6 14a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5v5H6z', R) + l('M15 5v8M33 5v8', K, 3.4) + r(11, 24, 6, 5, 1.5, B) + r(21, 24, 6, 5, 1.5, B) + r(31, 24, 6, 5, 1.5, Y) + r(11, 32, 6, 5, 1.5, G) + r(21, 32, 6, 5, 1.5, P),
  '/lop-minh': r(4, 7, 40, 27, 4, O) + r(7.5, 10.5, 33, 20, 2, GD) + p('M7.5 28.5 40.5 12v16.5a2 2 0 0 1-2 2h-29a2 2 0 0 1-2-2z', G) + `<text x="24" y="25.6" font-family="Paytone One,Arial Black,sans-serif" font-weight="900" font-size="12.5" text-anchor="middle" fill="${W}">9A3</text>` + l('M14 35l-4 8M34 35l4 8', O, 3.6) + r(27, 32, 9, 3.4, 1.4, W),
  '/gop-y': p('M24 4a14.500 14.500 0 0 0-8 26.600c1.600 1 2 2.200 2 3.600h12c0-1.400.4-2.600 2-3.600A14.500 14.500 0 0 0 24 4z', Y) + p('M24 4a14.500 14.500 0 0 1 8 26.600c-1.600 1-2 2.200-2 3.600h-6z', YD) + l('M20 21l4 4 4-4M24 25v8', R, 2.2) + r(17.500, 34, 13, 5, 2, B) + r(19.500, 39, 9, 4.500, 2.200, BD),
  '/guong-tot': l('M24 24v19', GD, 4) + p('M24 40c-9 1-12-4-12-8 7-1 12 2 12 8zM24 38c8 0 11-4 11-8-7 0-11 3-11 8z', G) + petals(24, 18, 10, 4.600, 10.500, Y) + c(24, 18, 8, '#8a4b1f') + c(22, 16, 1.200, Y) + c(26.500, 17, 1.200, Y) + c(23.500, 21, 1.200, Y),
  '/binh-chon': r(5, 21, 38, 22, 4, V) + p('M24 21h15a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H24z', VD) + r(13, 4, 22, 21, 3, W) + l('M18 14l4.500 4.500L30.500 10', G, 4) + r(9, 21, 30, 5, 2.500, K) + star(24, 34.500, 5, Y),
  '/khi-em-can': r(4, 13, 40, 28, 5, P) + p('M4 20 24 34 44 20v16a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z', PD) + p('M5 16 24 30 43 16a5 5 0 0 0-4-3H9a5 5 0 0 0-4 3z', '#ffd2e8') + p('M24 24.500c-9-5.500-11.500-9-11.500-13A6.200 6.200 0 0 1 24 8a6.200 6.200 0 0 1 11.500 3.500c0 4-2.500 7.500-11.500 13z', R),
  '/tam-li': l('M7 36a17 17 0 0 1 34 0', R, 5) + l('M12 36a12 12 0 0 1 24 0', Y, 5) + l('M17 36a7 7 0 0 1 14 0', B, 5) + p('M6 43a6 6 0 0 1 0-12 7 7 0 0 1 12 1 5.500 5.500 0 0 1 0 11z', W, `stroke="${B}" stroke-width="1.600"`) + p('M31 43a5.500 5.500 0 0 1 0-11 7 7 0 0 1 12-1 6 6 0 0 1 0 12z', W, `stroke="${B}" stroke-width="1.600"`),
  '/huong-nghiep': c(24, 25, 19, G) + p('M24 6a19 19 0 0 1 0 38z', GD) + c(24, 25, 14, C) + p('M33 15l-5.500 13.500-7-7z', R) + p('M15 35l5.500-13.500 7 7z', B) + c(24, 25, 2.200, K) + r(20.500, 2, 7, 6, 2.500, Y),
  '/anh': r(4, 13, 40, 28, 6, Y) + p('M24 13h14a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6H24z', YD) + p('M16 13l2.500-5a3 3 0 0 1 2.600-1.600h5.800A3 3 0 0 1 29.500 8l2.500 5z', K) + c(24, 27, 10, W) + c(24, 27, 7, B) + p('M24 20a7 7 0 0 1 0 14z', BD) + c(21.500, 24.500, 2, W) + c(38, 19, 2, R),
  '/thong-ke': r(5, 5, 38, 38, 6, W) + r(10, 26, 7, 12, 2, B) + r(20.500, 18, 7, 20, 2, R) + r(31, 11, 7, 27, 2, G) + l('M10 20l9-8 5 2 6-6', YD, 2.600),
  '/sang-kien': p('M24 8 46 18 24 28 2 18z', VD) + p('M24 8 46 18 24 28z', V) + p('M11 24v9c0 6 26 6 26 0v-9l-13 6z', K) + l('M40 20v12', Y, 2.600) + p('M37.500 32h5l1 8h-7z', Y),
  '/tai-khoan': c(16, 17, 12, Y) + p('M16 5a12 12 0 0 1 0 24z', YD) + c(16, 17, 4.800, W) + p('M23 22l5-5 16 16-1 7-7 1-1.500-4-4-.5-.5-4z', YD) + p('M23 22l2.500-2.500L43 37l-.5 3z', Y),
  '/du-lieu': p('M6 11a5 5 0 0 1 5-5h23l8 8v23a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5z', B) + r(14, 6, 18, 12, 2, W) + r(25, 8, 4, 8, 1, K) + r(11, 24, 26, 18, 2.500, C) + l('M16 30h16M16 36h10', R, 2.400),
  '/cai-dat': petals(24, 24, 8, 5, 15, '#7d8bbd') + c(24, 24, 15, '#9aa8d8') + p('M24 9a15 15 0 0 1 0 30z', '#7d8bbd') + c(24, 24, 7, Y) + c(24, 24, 3, K),
  'truc-nhat': l('M33 5 21 25', O, 4.4) + p('M15 22l12 7c-2 7-7 14-15 15L4 39c4-4 8-9 11-17z', Y) + p('M21 25.500l6 3.500c-2 7-7 14-15 15l-3-2c6-3 10-9 12-16.500z', YD) + l('M14 23.500l13.500 7.500', R, 4) + star(38, 30, 5, B) + c(33, 41, 2.400, P),
  'sinh-nhat': r(6, 24, 36, 18, 5, P) + p('M6 29a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5c0 5-5 6-6 2-1 5-7 5-8 0-1 5-7 5-8 0-1 5-7 5-8 0-1 4-6 3-6-2z', W) + r(6, 36, 36, 6, 3, PD) + r(14, 13, 4, 11, 1.500, B) + r(22, 11, 4, 13, 1.500, G) + r(30, 13, 4, 11, 1.500, V) + p('M16 5c3 4 2 7 0 7s-3-3 0-7zM24 3c3 4 2 7 0 7s-3-3 0-7zM32 5c3 4 2 7 0 7s-3-3 0-7z', O),
  'dong-ho': l('M13 39l-4 5M35 39l4 5', K, 4) + c(11, 11, 6.500, Y) + c(37, 11, 6.500, Y) + c(24, 26, 18, R) + p('M24 8a18 18 0 0 1 0 36z', RD) + c(24, 26, 13, W) + l('M24 17v9l6.500 4', K, 3) + r(21.500, 3, 5, 6, 2, K),
  more: p('M15 12V9a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6v3', 'none', `stroke="${K}" stroke-width="3.400"`) + r(7, 10, 34, 33, 9, R) + p('M24 10h8a9 9 0 0 1 9 9v15a9 9 0 0 1-9 9h-8z', RD) + r(12, 26, 24, 13, 4, Y) + l('M12 31h24', YD, 2) + r(21.500, 29, 5, 5, 1.500, K) + star(24, 18.500, 5, W)
};
ART['/ho-so'] = ART['/hoc-sinh'];

const cache = new Map();
/** Đường dẫn ảnh của nhãn dán, dùng cho thẻ img và ảnh nền CSS. cut: có viền trắng kiểu nhãn dán. */
export function stickerUrl(id, cut = true) {
  const k = `${id}|${cut}`;
  if (!cache.has(k)) {
    const art = ART[id] || ART['/'];
    const back = cut ? `<g class="b">${art}</g>` : '';
    cache.set(k, `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${cut ? '-5 -5 58 58' : '0 0 48 48'}"><style>.b *{fill:#fff;stroke:#fff;stroke-width:8;stroke-linejoin:round;stroke-linecap:round}</style>${back}${art}</svg>`)}`);
  }
  return cache.get(k);
}
export const hasSticker = (id) => Object.hasOwn(ART, id);
export const sticker = (id, { size = 40, cut = true, cls = '' } = {}) => html`<img class="stk ${cls}" src="${raw(stickerUrl(id, cut))}" width="${size}" height="${size}" alt="" draggable="false">`;

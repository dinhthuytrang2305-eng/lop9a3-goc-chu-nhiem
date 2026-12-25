// Biểu tượng của web: ảnh chụp sẵn các hình tò he trong to-he.js (dựng bằng tools/nan-anh.cjs).
import { html, raw } from './ui.js';

const NAMES = ['/', '/thi-dua', '/vinh-danh', '/hoc-sinh', '/ho-so', '/nhat-ky', '/bang-tin', '/lich', '/lop-minh', '/gop-y', '/guong-tot', '/binh-chon', '/khi-em-can', '/tam-li', '/huong-nghiep', '/anh', '/thong-ke', '/sang-kien', '/tai-khoan', '/du-lieu', '/cai-dat', 'truc-nhat', 'sinh-nhat', 'dong-ho', 'more'];
const file = (id) => (id === '/' || !NAMES.includes(id) ? 'trang-chu' : id.replace('/', ''));
export const toheUrl = (name) => new URL(`../../img/tohe/${name}.webp`, import.meta.url).href;
export const stickerUrl = (id) => toheUrl(file(id));
export const sticker = (id, { size = 40, cls = '' } = {}) => html`<img class="stk ${cls}" src="${raw(stickerUrl(id))}" width="${size}" height="${size}" alt="" draggable="false" decoding="async">`;

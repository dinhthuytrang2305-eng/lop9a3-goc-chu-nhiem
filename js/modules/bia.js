// Ảnh bìa của lớp ở đầu trang chủ. Ảnh thật của học sinh chỉ nằm trong Firestore (content/bia), không nằm trong kho mã công khai.
// settings.cover giữ phần nhẹ: v (đổi mỗi lần đổi ảnh), cap (dòng chữ), cx, cy (vị trí ngang, cao thấp), mini (ảnh mờ hiện trước).
import { deleteDoc, setDoc } from '../firebase.js';
import { html, $, toast, showError, confirmDialog, pickFile, clamp } from './ui.js';
import { state, ref, getOne, saveSettings } from './store.js';
import { use3d, canTry3d, allow3d } from './ba-chieu.js';

const KEY = 'bia'; const MAX = 900000;
const IMG = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;
const clean = (d) => ['photo', 'back', 'depth'].every((k) => IMG.test(d?.[k] || ''));
/** Giữ ảnh trong phiên đang mở để khỏi tải lại mỗi lần về trang chủ; đăng xuất hoặc đóng thẻ là mất. */
export const forgetCover = () => { try { sessionStorage.removeItem(KEY); } catch { /* máy chặn lưu */ } };
async function getCover(v) {
  try { const c = JSON.parse(sessionStorage.getItem(KEY)); if (c?.v === v && clean(c)) return c; } catch { /* đọc lại từ máy chủ */ }
  const d = await getOne('content', KEY); if (!d || !clean(d)) return null;
  try { sessionStorage.setItem(KEY, JSON.stringify({ v: d.v, photo: d.photo, back: d.back, depth: d.depth, focus: d.focus })); } catch { forgetCover(); }
  return d;
}

const frame = (s, c) => html`<div class="bia" role="img" aria-label="Ảnh bìa lớp ${s.className}"><div class="bia-anh"></div>
  <div class="bia-chu"><b>Lớp ${s.className}</b><span data-cap ${c.cap ? '' : 'hidden'}>${c.cap || ''}</span></div></div>`;
export const cover = (s = state.settings) => (s.cover?.v ? frame(s, s.cover) : '');

/** Đưa ảnh vào khung: ảnh thường trước, máy vẽ được thì thay bằng ảnh nổi. Trả về { off, set }. */
async function mount(box, data, c) {
  const host = $('.bia-anh', box); const txt = $('.bia-chu', box); let live = null; let dead = false; let turn = 0;
  const img = new Image(); img.alt = ''; img.draggable = false; img.src = data.photo; img.style.objectPosition = `50% ${c.cy * 100}%`; host.append(img);
  const still = () => { turn += 1; live?.stop(); live = null; txt.style.transform = ''; };
  const rise = async () => {
    still(); const me = turn; if (dead || !use3d() || !canTry3d()) return;
    try {
      const { anhNoi } = await import('./anh-noi.js'); if (dead || me !== turn) return;
      const v = await anhNoi(host, data, { cx: c.cx ?? 0.5, cy: c.cy, watch: allow3d() !== 'ep', onSlow: still, onView: (x, y, px) => { txt.style.transform = `translate3d(${(-x * px * 0.8).toFixed(1)}px,${(-y * px * 0.25).toFixed(1)}px,0)`; } });
      if (dead || me !== turn) v.stop(); else live = v;
    } catch (e) { console.warn('Ảnh bìa', e); still(); }
  };
  const flip = () => (use3d() ? rise() : still()); window.addEventListener('app:3d', flip);
  await rise();
  return { off() { dead = true; window.removeEventListener('app:3d', flip); still(); }, set(o) { Object.assign(c, o); img.style.objectPosition = `50% ${c.cy * 100}%`; live?.set(o); } };
}
/** Gắn ảnh cho khung bìa trên trang chủ. */
export async function bindCover(ctx) {
  const box = $('.bia', ctx.el); const c = state.settings.cover; if (!box || !c?.v) return;
  let m = null; let gone = false; ctx.cleanup(() => { gone = true; m?.off(); });
  if (IMG.test(c.mini || '')) $('.bia-anh', box).style.backgroundImage = `url(${c.mini})`;
  try { const d = await getCover(c.v); if (gone) return; if (!d) { box.remove(); return; } m = await mount(box, d, { ...c }); if (gone) m.off(); } catch (e) { console.warn('Ảnh bìa', e); if (!gone && !m) box.remove(); }
}

// ---------- GVCN chọn ảnh bìa (trong Cài đặt lớp) ----------
const open = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Không mở được ảnh này. Cô thử ảnh JPG hoặc PNG.')); i.src = src; });
function shrink(img, edge, q) {
  const k = Math.min(1, edge / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q);
}
/** Ảnh thường không có độ sâu: coi phần dưới gần hơn phần trên để ảnh vẫn nghiêng nhẹ. */
function plainDepth() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 64; const g = c.getContext('2d');
  for (let y = 0; y < 64; y++) { const v = Math.round((0.18 + 0.5 * (y / 63) ** 1.8) * 255); g.fillStyle = `rgb(${v},${v},0)`; g.fillRect(0, y, 8, 1); } return c.toDataURL('image/png');
}
/** Đọc tệp cô chọn: tệp bìa 3D làm sẵn (.json) hoặc một ảnh bất kì. */
export async function readCover(file) {
  if (/\.json$/i.test(file.name) || file.type === 'application/json') {
    if (file.size > MAX) throw new Error('Tệp bìa quá lớn (trên 900KB).');
    let d; try { d = JSON.parse(await file.text()); } catch { throw new Error('Tệp này bị hỏng, cô tải lại rồi thử nhé.'); }
    if (d?.loai !== 'bia-3d' || !clean(d)) throw new Error('Đây không phải tệp bìa 3D.');
    return { photo: d.photo, back: d.back, depth: d.depth, focus: clamp(Number(d.focus) || 0.36, 0, 1), cx: clamp(Number(d.cx ?? 0.5) || 0, 0, 1), cy: clamp(Number(d.cy) || 0.45, 0, 1), deep: true };
  }
  if (!/^image\//.test(file.type)) throw new Error('Cô chọn tệp bìa 3D (.json) hoặc một tấm ảnh nhé.');
  const url = URL.createObjectURL(file);
  try {
    const img = await open(url); let edge = 1700; let q = 0.8; let photo = shrink(img, edge, q);
    while (photo.length > 560000 && edge > 700) { if (q > 0.6) q -= 0.08; else edge = Math.round(edge * 0.85); photo = shrink(img, edge, q); }
    return { photo, back: shrink(img, 256, 0.6), depth: plainDepth(), focus: 0.36, cx: 0.5, cy: 0.45, deep: false };
  } finally { URL.revokeObjectURL(url); }
}

export const coverCard = () => html`<div class="card" id="biaCard"><h3>📸 Ảnh bìa 3D</h3>
  <p class="small muted" style="margin-top:0">Ảnh hiện ở đầu trang chủ và nghiêng theo tay như nhìn qua cửa sổ. Chỉ cô và học sinh đã đăng nhập mới xem được.</p>
  <div id="biaXem"></div>
  <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:10px"><button type="button" class="btn btn-primary" id="biaChon">Chọn tệp</button><button type="button" class="btn btn-danger-ghost" id="biaBo" hidden>Bỏ ảnh bìa</button></div>
  <p class="small muted" id="biaMach" style="margin:8px 0 0">Tệp bìa 3D (.json) cho từng lớp người, bàn, bảng tách rõ. Ảnh thường cũng được nhưng chỉ nổi nhẹ.</p></div>`;

export function bindCoverCard(ctx) {
  const card = $('#biaCard', ctx.el); const view = $('#biaXem', card); let m = null; let draft = null; let turn = 0; let gone = false;
  const drop = () => { turn += 1; m?.off(); m = null; }; ctx.cleanup(() => { gone = true; drop(); });
  const show = async (data, c, isDraft) => {
    drop(); const me = turn; const cur = state.settings.cover;
    view.innerHTML = String(html`${frame(state.settings, c)}<div class="form-grid" style="margin-top:12px">
      <div class="field half"><label for="biaCap">Dòng chữ dưới tên lớp</label><input id="biaCap" maxlength="80" value="${c.cap || ''}" placeholder="VD: Năm học ${state.settings.schoolYear}"></div>
      <div class="field half"><label for="biaCy">Kéo ảnh lên, xuống</label><input id="biaCy" type="range" min="10" max="90" value="${Math.round(c.cy * 100)}"></div></div>
      <button type="button" class="btn btn-accent" id="biaLuu">${isDraft ? 'Dùng làm ảnh bìa' : 'Lưu ảnh bìa'}</button>`);
    $('#biaBo', card).hidden = !cur?.v; $('#biaChon', card).textContent = 'Chọn tệp khác';
    $('#biaCap', view).addEventListener('input', (e) => { c.cap = e.target.value.trim(); const s = $('[data-cap]', view); s.textContent = c.cap; s.hidden = !c.cap; });
    $('#biaCy', view).addEventListener('input', (e) => { c.cy = Number(e.target.value) / 100; m?.set({ cy: c.cy }); });
    $('#biaLuu', view).addEventListener('click', async (e) => {
      const b = e.currentTarget; b.disabled = true;
      try {
        if (draft) { // ghi ảnh trước, cài đặt sau: học sinh không bao giờ gặp khung bìa chưa có ảnh
          const v = Date.now(); const { photo, back, depth, focus } = draft; if (photo.length + back.length + depth.length > MAX) throw new Error('Ảnh quá lớn, cô chọn ảnh khác giúp em.');
          await setDoc(ref('content', KEY), { v, photo, back, depth, focus }); c.v = v; c.mini = shrink(await open(photo), 24, 0.5);
        }
        await saveSettings({ cover: { v: c.v, cap: c.cap || '', cx: c.cx ?? 0.5, cy: c.cy, mini: c.mini || '' } }); draft = null; forgetCover();
        toast('Đã lưu ảnh bìa. Cô mở Trang chủ để xem nhé.'); if (!gone) { b.textContent = 'Lưu ảnh bìa'; $('#biaBo', card).hidden = false; }
      } catch (err) { showError(err); } finally { b.disabled = false; }
    });
    const x = await mount($('.bia', view), data, c); if (gone || me !== turn) x.off(); else m = x;
  };
  $('#biaChon', card).addEventListener('click', async () => {
    const f = await pickFile('.json,application/json,image/*'); if (!f || gone) return;
    try {
      const d = await readCover(f); draft = d; const cur = state.settings.cover;
      $('#biaMach', card).textContent = d.deep ? 'Tệp bìa 3D đọc được rồi. Cô rê chuột hoặc vuốt ngang trên ảnh để xem thử, vừa ý thì bấm “Dùng làm ảnh bìa”.' : 'Ảnh thường chỉ nổi nhẹ. Cô xem thử, vừa ý thì bấm “Dùng làm ảnh bìa”.';
      await show(d, { cx: d.cx, cy: d.cy, cap: cur?.cap ?? `Năm học ${state.settings.schoolYear}` }, true);
    } catch (err) { showError(err); }
  });
  $('#biaBo', card).addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Bỏ ảnh bìa?', message: 'Ảnh bìa sẽ biến mất khỏi trang chủ của cả lớp và bị xóa khỏi web.', okText: 'Bỏ ảnh bìa', danger: true })) return;
    try { await saveSettings({ cover: null }); await deleteDoc(ref('content', KEY)); forgetCover(); drop(); draft = null; view.innerHTML = ''; $('#biaBo', card).hidden = true; $('#biaChon', card).textContent = 'Chọn tệp'; toast('Đã bỏ ảnh bìa.'); } catch (err) { showError(err); }
  });
  const c = state.settings.cover; if (c?.v) getCover(c.v).then((d) => { if (d && !gone && !draft) return show(d, { ...c }, false); }).catch(showError);
}

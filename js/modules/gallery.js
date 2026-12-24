// 4.10 Góc ảnh lớp – không dùng Cloud Storage: ảnh được nén ngay trên trình duyệt (cạnh dài ≤ 1280px, JPEG ~0.7, < 300KB)
// rồi lưu base64 vào Firestore (ảnh nhỏ trong photos/{id}, ảnh lớn trong photoData/{id}); hoặc dán link Google Drive.
import { db, doc, collection, addDoc, getDoc, getDocs, updateDoc, deleteDoc, writeBatch, where, onSnapshot, query, orderBy, serverTimestamp, increment, deleteField } from '../firebase.js';
import { html, setHTML, $, $$, on, toast, showError, confirmDelete, formDialog, emptyState, modal, icons, timeAgo, toDate, fmtDate, todayKey, esc, raw, sleep } from './ui.js';
import { state, list, getOne, ref } from './store.js';
import { burst, originOf } from './fx.js';

const FULL_EDGE = 1280; const FULL_MAX = 300 * 1024; const THUMB_EDGE = 360; const THUMB_MAX_CHARS = 78000;

// ---------- Nén ảnh ----------
async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.decoding = 'async'; img.src = url;
    await img.decode();
    return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
function drawScaled(img, edge) {
  const w0 = img.naturalWidth || img.width; const h0 = img.naturalHeight || img.height;
  const k = Math.min(1, edge / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * k)); const h = Math.max(1, Math.round(h0 * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
  return c;
}
const bytesOf = (dataUrl) => Math.floor((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75);
/** Nén ảnh: trả về { full, thumb, w, h }. full < 300KB, thumb < 80.000 ký tự. */
export async function compressImage(file) {
  if (!/^image\//.test(file.type)) throw new Error('Tệp này không phải ảnh.');
  const img = await loadImage(file);
  let edge = FULL_EDGE; let q = 0.7; let full; let c;
  for (let i = 0; i < 8; i++) {
    c = drawScaled(img, edge);
    full = c.toDataURL('image/jpeg', q);
    if (bytesOf(full) < FULL_MAX) break;
    if (q > 0.5) q -= 0.1; else edge = Math.round(edge * 0.85);
  }
  if (bytesOf(full) >= FULL_MAX) throw new Error('Ảnh quá lớn, không nén được xuống dưới 300KB.');
  let tq = 0.65; let tEdge = THUMB_EDGE; let thumb;
  for (let i = 0; i < 6; i++) {
    thumb = drawScaled(img, tEdge).toDataURL('image/jpeg', tq);
    if (thumb.length < THUMB_MAX_CHARS) break;
    tq -= 0.1; tEdge = Math.round(tEdge * 0.85);
  }
  return { full, thumb, w: c.width, h: c.height };
}

/** Link Google Drive → link ảnh hiển thị được (tệp phải chia sẻ “Bất kỳ ai có đường liên kết”). */
export function driveImage(url, size = 1600) {
  const m = String(url).match(/(?:\/d\/|[?&]id=)([-\w]{20,})/);
  if (/drive\.google\.com|docs\.google\.com/.test(url) && m) return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w${size}`;
  return url;
}
const thumbSrc = (p) => p.thumb || (p.url ? driveImage(p.url, 400) : '');

// ---------- Trang ----------
export async function render(ctx) {
  const albumId = ctx.params[0];
  if (albumId === 'cho-duyet' && ctx.isAdmin) return viewPending(ctx);
  if (albumId) return viewAlbum(ctx, albumId);
  return viewAlbums(ctx);
}

async function viewAlbums(ctx) {
  const { el, isAdmin, user, role } = ctx;
  const [albums, mine, pending] = await Promise.all([
    list('albums'),
    role === 'student' ? list('photos', where('uploadedBy', '==', user.uid)) : Promise.resolve([]),
    isAdmin ? list('photos', where('status', '==', 'pending')) : Promise.resolve([])
  ]);
  albums.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const myPending = mine.filter((p) => p.status === 'pending');
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>🖼️ Góc ảnh lớp</h2><p>Kỷ niệm của lớp ${state.settings.className} – chỉ thành viên lớp xem được.</p></div>
      <div class="row">${isAdmin ? html`<a class="btn" href="#/anh/cho-duyet">⏳ Chờ duyệt ${pending.length ? html`<span class="badge" style="position:static">${pending.length}</span>` : ''}</a><button class="btn btn-primary" data-act="new-album">＋ Album mới</button>` : ''}
      ${role === 'student' && albums.length ? html`<button class="btn btn-primary" data-act="upload">📤 Gửi ảnh</button>` : ''}</div></div>
    ${myPending.length ? html`<p class="note blue">⏳ Em có ${myPending.length} ảnh đang chờ cô duyệt.</p>` : ''}
    ${albums.length ? html`<div class="album-grid">${albums.map((a) => html`<a class="album-card" href="#/anh/${a.id}"><div class="album-cover">${a.cover ? html`<img src="${a.cover}" alt="" loading="lazy">` : (a.emoji || '📷')}</div>
      <div class="album-info"><b>${a.emoji || '📷'} ${a.title}</b><div class="small muted">${a.date ? fmtDate(a.date) + ' · ' : ''}${a.count || 0} ảnh</div></div></a>`)}</div>`
      : html`<div class="card">${emptyState('🖼️', 'Chưa có album nào.', isAdmin ? 'Bấm “Album mới” để tạo album đầu tiên.' : 'Cô sẽ sớm đăng ảnh của lớp.')}</div>`}
  </div>`);
  on(el, 'click', '[data-act="new-album"]', () => editAlbum(ctx));
  on(el, 'click', '[data-act="upload"]', () => uploadDialog(ctx, albums, null));
}

async function editAlbum(ctx, a = null) {
  const v = await formDialog({ title: a ? 'Sửa album' : 'Album mới', fields: [
    { name: 'emoji', label: 'Biểu tượng', value: a?.emoji || '📷', half: true, max: 4 },
    { name: 'date', label: 'Ngày', type: 'date', value: a?.date || todayKey(), half: true },
    { name: 'title', label: 'Tên album', value: a?.title || '', required: true, max: 100, placeholder: 'VD: Hội diễn văn nghệ 20/11' },
    { name: 'desc', label: 'Mô tả', type: 'textarea', rows: 2, value: a?.desc || '', max: 500 }] });
  if (!v) return;
  try {
    if (a) await updateDoc(ref('albums', a.id), v);
    else await addDoc(collection(db, 'albums'), { ...v, cover: '', coverId: '', count: 0, createdAt: serverTimestamp() });
    toast('Đã lưu album.'); ctx.rerender();
  } catch (err) { showError(err); }
}

async function loadAlbumPhotos(ctx, albumId) {
  const { isAdmin, user } = ctx;
  if (isAdmin) return list('photos', where('albumId', '==', albumId));
  const [ok, mine] = await Promise.all([
    list('photos', where('albumId', '==', albumId), where('status', '==', 'approved')),
    ctx.role === 'student' ? list('photos', where('uploadedBy', '==', user.uid)) : Promise.resolve([])
  ]);
  return [...ok, ...mine.filter((p) => p.albumId === albumId && p.status !== 'approved')];
}

async function viewAlbum(ctx, albumId) {
  const { el, isAdmin, role } = ctx;
  const album = await getOne('albums', albumId);
  if (!album) { setHTML(el, html`<div class="page"><div class="card">${emptyState('🔍', 'Không tìm thấy album.')}<a class="btn" href="#/anh">← Về Góc ảnh</a></div></div>`); return; }
  let photos = (await loadAlbumPhotos(ctx, albumId)).sort((a, b) => (toDate(a.createdAt)?.getTime() || 0) - (toDate(b.createdAt)?.getTime() || 0));
  const draw = () => {
    const approved = photos.filter((p) => p.status === 'approved');
    setHTML(el, html`<div class="page">
      <div class="page-head"><div><a class="small" href="#/anh">← Tất cả album</a><h2>${album.emoji || '📷'} ${album.title}</h2><p>${album.date ? fmtDate(album.date) : ''}${album.desc ? ' · ' + album.desc : ''}</p></div>
        <div class="row" style="flex-wrap:wrap">${approved.length ? html`<button class="btn" data-act="slideshow">${icons.play} Trình chiếu</button>` : ''}
          ${role === 'student' || isAdmin ? html`<button class="btn btn-primary" data-act="upload">📤 ${isAdmin ? 'Thêm ảnh' : 'Gửi ảnh'}</button>` : ''}
          ${isAdmin ? html`<button class="btn" data-act="edit">✏️ Sửa</button><button class="btn btn-danger-ghost" data-act="del">🗑️ Xóa album</button>` : ''}</div></div>
      ${photos.length ? html`<div class="photo-grid">${photos.map((p, i) => html`<button class="photo" data-open="${i}" aria-label="${p.caption || 'Xem ảnh'}">
        ${thumbSrc(p) ? html`<img src="${thumbSrc(p)}" alt="${p.caption || ''}" loading="lazy">` : ''}
        ${p.status !== 'approved' ? html`<span class="chip chip-orange ph-pending">⏳ Chờ duyệt</span>` : ''}
        <span class="ph-meta"><span>${p.caption || ''}</span>${p.status === 'approved' ? html`<span>❤️ ${p.heartCount || 0}</span>` : ''}</span></button>`)}</div>`
        : html`<div class="card">${emptyState('📷', 'Album chưa có ảnh nào.')}</div>`}
    </div>`);
  };
  draw();
  on(el, 'click', '[data-open]', (e, t) => lightbox(ctx, photos, Number(t.dataset.open), { album, onChange: (p) => { photos = photos.map((x) => (x.id === p.id ? p : x)); draw(); }, onDelete: (id) => { photos = photos.filter((x) => x.id !== id); draw(); } }));
  on(el, 'click', '[data-act="slideshow"]', () => { const ok = photos.filter((p) => p.status === 'approved'); lightbox(ctx, ok, 0, { album, autoplay: true }); });
  on(el, 'click', '[data-act="upload"]', () => uploadDialog(ctx, [album], album.id));
  on(el, 'click', '[data-act="edit"]', () => editAlbum(ctx, album));
  on(el, 'click', '[data-act="del"]', async () => {
    if (!(await confirmDelete(`album “${album.title}” và toàn bộ ${photos.length} ảnh trong đó`))) return;
    try {
      for (const p of photos) await deletePhoto(p, false);
      await deleteDoc(ref('albums', album.id));
      toast('Đã xóa album.'); ctx.go('#/anh');
    } catch (err) { showError(err); }
  });
}

// ---------- Tải ảnh lên ----------
function uploadDialog(ctx, albums, albumId) {
  const { isAdmin, user } = ctx;
  const m = modal({
    title: isAdmin ? '📤 Thêm ảnh' : '📤 Gửi ảnh cho lớp', wide: true,
    body: html`<div class="stack">
      ${albums.length > 1 || !albumId ? html`<div class="field"><label for="upAlbum">Album</label><select id="upAlbum">${albums.map((a) => html`<option value="${a.id}" ${a.id === albumId ? 'selected' : ''}>${a.emoji || '📷'} ${a.title}</option>`)}</select></div>` : ''}
      <div class="seg" role="tablist"><button class="seg-btn active" data-src="file" type="button">🖼️ Ảnh từ máy</button><button class="seg-btn" data-src="drive" type="button">🔗 Link Google Drive</button></div>
      <div data-pane="file"><div class="field"><label for="upFiles">Chọn ảnh (tối đa 10 ảnh mỗi lần)</label><input id="upFiles" type="file" accept="image/*" multiple></div>
        <p class="small muted">Ảnh được tự động thu nhỏ (cạnh dài tối đa 1280px, dưới 300KB) trước khi lưu – không tốn dung lượng điện thoại của các bạn khi xem.</p>
        <div id="upPreview" class="photo-grid"></div></div>
      <div data-pane="drive" hidden><div class="field"><label for="upLink">Link ảnh Google Drive</label><input id="upLink" type="url" placeholder="https://drive.google.com/file/d/…/view" maxlength="500"></div>
        <p class="small muted">Trong Google Drive: chuột phải vào ảnh → Chia sẻ → “Bất kỳ ai có đường liên kết” → Sao chép đường liên kết.</p></div>
      <div class="field"><label for="upCap">Chú thích (không bắt buộc)</label><input id="upCap" maxlength="200" placeholder="VD: Cả lớp cổ vũ tiết mục múa"></div>
      ${isAdmin ? '' : html`<p class="note blue">Ảnh của em sẽ hiện cho cả lớp sau khi cô duyệt. Chỉ gửi ảnh phù hợp, có sự đồng ý của các bạn trong ảnh nhé.</p>`}
      <p class="form-err" id="upErr" hidden></p>
      <div class="row" style="justify-content:flex-end"><button class="btn" data-close type="button">Hủy</button><button class="btn btn-primary" id="upGo" type="button">${isAdmin ? 'Đăng ảnh' : 'Gửi cô duyệt'}</button></div>
    </div>`
  });
  let src = 'file'; let prepared = [];
  const box = m.body;
  on(box, 'click', '[data-src]', (e, t) => {
    src = t.dataset.src;
    $$('[data-src]', box).forEach((b) => b.classList.toggle('active', b === t));
    $$('[data-pane]', box).forEach((p) => { p.hidden = p.dataset.pane !== src; });
  });
  $('#upFiles', box).addEventListener('change', async (e) => {
    const files = [...e.target.files].slice(0, 10);
    const pv = $('#upPreview', box); pv.innerHTML = '<div class="loading"><span class="spinner"></span><span>Đang nén ảnh…</span></div>';
    prepared = [];
    for (const f of files) {
      try { prepared.push(await compressImage(f)); } catch (err) { toast(`${f.name}: ${err.message}`, 'err'); }
    }
    setHTML(pv, prepared.map((p) => html`<div class="photo"><img src="${p.thumb}" alt=""><span class="ph-meta">${Math.round(bytesOf(p.full) / 1024)} KB</span></div>`));
  });
  on(box, 'click', '[data-close]', () => m.close());
  $('#upGo', box).onclick = async () => {
    const err = $('#upErr', box); err.hidden = true;
    const aid = $('#upAlbum', box)?.value || albumId;
    const caption = $('#upCap', box).value.trim();
    const status = isAdmin ? 'approved' : 'pending';
    const base = { albumId: aid, caption, status, uploadedBy: user.uid, uploaderName: user.displayName, createdAt: serverTimestamp(), hearts: {}, heartCount: 0 };
    const items = [];
    if (src === 'drive') {
      const link = $('#upLink', box).value.trim();
      if (!/^https:\/\//.test(link)) { err.textContent = 'Em hãy dán đường link bắt đầu bằng https://'; err.hidden = false; return; }
      items.push({ meta: { ...base, thumb: '', url: link, hasFull: false, w: 0, h: 0 } });
    } else {
      if (!prepared.length) { err.textContent = 'Hãy chọn ít nhất một ảnh.'; err.hidden = false; return; }
      prepared.forEach((p) => items.push({ meta: { ...base, thumb: p.thumb, url: '', hasFull: true, w: p.w, h: p.h }, full: p.full }));
    }
    const btn = $('#upGo', box); btn.disabled = true; btn.textContent = 'Đang tải lên…';
    try {
      let firstThumb = ''; let firstId = '';
      for (const it of items) {
        const pRef = doc(collection(db, 'photos'));
        const b = writeBatch(db);
        b.set(pRef, it.meta);
        if (it.full) b.set(doc(db, 'photoData', pRef.id), { data: it.full, uploadedBy: user.uid });
        await b.commit();
        if (!firstId) { firstId = pRef.id; firstThumb = it.meta.thumb || driveImage(it.meta.url, 400); }
      }
      if (isAdmin) await bumpAlbum(aid, items.length, firstId, firstThumb);
      toast(isAdmin ? `Đã đăng ${items.length} ảnh.` : `Đã gửi ${items.length} ảnh. Cô sẽ duyệt sớm nhé!`);
      m.close(); if (!isAdmin) window.dispatchEvent(new Event('app:badges')); ctx.rerender();
    } catch (e2) { showError(e2); btn.disabled = false; btn.textContent = 'Thử lại'; }
  };
}
async function bumpAlbum(albumId, n, photoId, thumb) {
  const a = await getOne('albums', albumId);
  if (!a) return;
  const patch = { count: increment(n) };
  if (!a.cover && thumb) { patch.cover = thumb; patch.coverId = photoId; }
  await updateDoc(ref('albums', albumId), patch);
}
async function deletePhoto(p, fixAlbum = true) {
  const cs = await getDocs(collection(db, 'photos', p.id, 'comments')).catch(() => ({ docs: [] }));
  const b = writeBatch(db);
  cs.docs.forEach((c) => b.delete(c.ref));
  b.delete(ref('photos', p.id));
  if (p.hasFull) b.delete(ref('photoData', p.id));
  await b.commit();
  if (fixAlbum && p.status === 'approved' && state.user.role === 'admin') {
    const a = await getOne('albums', p.albumId);
    if (a) await updateDoc(ref('albums', a.id), { count: increment(-1), ...(a.coverId === p.id ? { cover: '', coverId: '' } : {}) });
  }
}

// ---------- Xem ảnh lớn, thả tim, bình luận, trình chiếu ----------
function lightbox(ctx, photos, start, { album, autoplay = false, onChange, onDelete } = {}) {
  const { user, isAdmin } = ctx;
  if (!photos.length) return;
  let i = start; let timer = null; let unsub = null;
  const fullCache = new Map();
  const lb = document.createElement('div');
  lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Xem ảnh');
  document.body.append(lb);
  const prevFocus = document.activeElement;
  const close = () => { clearInterval(timer); unsub?.(); lb.remove(); document.removeEventListener('keydown', key); window.removeEventListener('hashchange', close); prevFocus?.focus?.(); };
  const key = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
  document.addEventListener('keydown', key);
  window.addEventListener('hashchange', close);
  const go = (d) => { i = (i + d + photos.length) % photos.length; draw(); };
  async function fullSrc(p) {
    if (!p.hasFull) return p.url ? driveImage(p.url, 1600) : p.thumb;
    if (fullCache.has(p.id)) return fullCache.get(p.id);
    try { const s = await getDoc(doc(db, 'photoData', p.id)); const v = s.exists() ? s.data().data : p.thumb; fullCache.set(p.id, v); return v; } catch { return p.thumb; }
  }
  function draw() {
    const p = photos[i];
    const liked = !!p.hearts?.[user.uid];
    const ok = p.status === 'approved';
    setHTML(lb, html`<div class="lb-top"><div class="small">${album ? `${album.emoji || '📷'} ${album.title} · ` : ''}${i + 1}/${photos.length}</div>
      <div class="row">${photos.length > 1 ? html`<button class="icon-btn" data-lb="play" aria-label="${timer ? 'Dừng trình chiếu' : 'Trình chiếu'}">${timer ? icons.pause : icons.play}</button>` : ''}
      ${isAdmin || (p.uploadedBy === user.uid && !ok) ? html`<button class="icon-btn" data-lb="del" aria-label="Xóa ảnh">${icons.trash}</button>` : ''}
      <button class="icon-btn" data-lb="close" aria-label="Đóng">${icons.close}</button></div></div>
      <div class="lb-stage"><img id="lbImg" src="${thumbSrc(p)}" alt="${p.caption || 'Ảnh lớp'}">
        ${photos.length > 1 ? html`<button class="icon-btn lb-nav lb-prev" data-lb="prev" aria-label="Ảnh trước">${icons.left}</button><button class="icon-btn lb-nav lb-next" data-lb="next" aria-label="Ảnh sau">${icons.right}</button>` : ''}</div>
      <div class="lb-bottom ${timer ? 'hide-when-play' : ''}">
        <div class="row-between"><div><b>${p.caption || ''}</b><div class="small" style="opacity:.8">📷 ${p.uploaderName || ''} · ${timeAgo(p.createdAt)}</div></div>
          ${ok ? html`<button class="btn heart-btn ${liked ? 'on' : ''}" data-lb="heart" aria-pressed="${String(liked)}">${liked ? icons.heartFill : icons.heart} ${p.heartCount || 0}</button>` : html`<span class="chip chip-orange">⏳ Chờ duyệt</span>`}</div>
        ${ok && !timer ? html`<div id="lbComments" class="stack" style="gap:2px;margin-top:8px"></div>
          <form class="chat-box" id="lbForm" style="margin-top:6px"><input id="lbText" maxlength="300" placeholder="Viết bình luận ngắn…" aria-label="Bình luận"><button class="btn" type="submit">${icons.send}</button></form>` : ''}
      </div>`);
    fullSrc(p).then((s) => { const im = $('#lbImg', lb); if (im && photos[i] === p) im.src = s; });
    unsub?.(); unsub = null;
    if (ok && !timer) {
      unsub = onSnapshot(query(collection(db, 'photos', p.id, 'comments'), orderBy('at', 'asc')), (snap) => {
        const box = $('#lbComments', lb); if (!box) return;
        setHTML(box, snap.docs.map((d) => { const c = { id: d.id, ...d.data() }; return html`<div class="comment"><b>${c.name}</b> ${c.text}${isAdmin || c.uid === user.uid ? html` <button class="btn btn-sm btn-ghost" style="color:#fff;min-height:0;padding:0 6px" data-delc="${c.id}" aria-label="Xóa bình luận">✕</button>` : ''}</div>`; }));
      }, () => {});
    }
    // tải trước ảnh kế tiếp
    if (photos.length > 1) fullSrc(photos[(i + 1) % photos.length]);
  }
  lb.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-lb],[data-delc]'); if (!t) return;
    const a = t.dataset.lb; const p = photos[i];
    if (a === 'close') close();
    else if (a === 'next') go(1);
    else if (a === 'prev') go(-1);
    else if (a === 'play') { if (timer) { clearInterval(timer); timer = null; } else { timer = setInterval(() => go(1), 4000); } draw(); }
    else if (a === 'heart') {
      const liked = !!p.hearts?.[user.uid]; const at = originOf(t);
      try {
        await updateDoc(ref('photos', p.id), { [`hearts.${user.uid}`]: liked ? deleteField() : true, heartCount: increment(liked ? -1 : 1) });
        const hearts = { ...(p.hearts || {}) }; if (liked) delete hearts[user.uid]; else hearts[user.uid] = true;
        photos[i] = { ...p, hearts, heartCount: (p.heartCount || 0) + (liked ? -1 : 1) }; onChange?.(photos[i]); draw(); if (!liked) burst(at, ['❤️', '💖', '💛']);
      } catch (err) { showError(err); }
    } else if (a === 'del') {
      if (!(await confirmDelete('ảnh này'))) return;
      try { await deletePhoto(p); onDelete?.(p.id); photos.splice(i, 1); toast('Đã xóa ảnh.'); if (!photos.length) close(); else { i = i % photos.length; draw(); } } catch (err) { showError(err); }
    } else if (t.dataset.delc) {
      try { await deleteDoc(doc(db, 'photos', p.id, 'comments', t.dataset.delc)); } catch (err) { showError(err); }
    }
  });
  lb.addEventListener('submit', async (e) => {
    e.preventDefault();
    const inp = $('#lbText', lb); const text = inp.value.trim(); if (!text) return;
    try { await addDoc(collection(db, 'photos', photos[i].id, 'comments'), { uid: user.uid, name: user.displayName, text: text.slice(0, 300), at: serverTimestamp() }); inp.value = ''; } catch (err) { showError(err); }
  });
  // vuốt trái/phải trên điện thoại
  let x0 = null;
  lb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); x0 = null; });
  if (autoplay && photos.length > 1) timer = setInterval(() => go(1), 4000);
  draw();
  $('[data-lb="close"]', lb)?.focus();
}

// ---------- GVCN duyệt ảnh ----------
async function viewPending(ctx) {
  const { el } = ctx;
  const [pending, albums] = await Promise.all([list('photos', where('status', '==', 'pending')), list('albums')]);
  const albumName = (id) => albums.find((a) => a.id === id)?.title || '(album đã xóa)';
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><a class="small" href="#/anh">← Góc ảnh</a><h2>⏳ Ảnh chờ duyệt (${pending.length})</h2><p>Ảnh học sinh gửi – chỉ hiện cho cả lớp sau khi cô duyệt.</p></div>
      ${pending.length ? html`<button class="btn btn-primary" data-act="all">✅ Duyệt tất cả</button>` : ''}</div>
    ${pending.length ? html`<div class="grid">${pending.map((p) => html`<div class="card" data-pid="${p.id}"><div class="photo" style="cursor:default">${thumbSrc(p) ? html`<img src="${thumbSrc(p)}" alt="">` : ''}</div>
      <p style="margin:8px 0 2px"><b>${p.caption || '(không chú thích)'}</b></p><p class="small muted" style="margin:0">📷 ${p.uploaderName} · ${albumName(p.albumId)} · ${timeAgo(p.createdAt)}</p>
      <div class="row" style="margin-top:8px"><button class="btn btn-sm btn-primary" data-ok="${p.id}">✅ Duyệt</button><button class="btn btn-sm btn-danger-ghost" data-no="${p.id}">✕ Không đăng</button></div></div>`)}</div>`
      : html`<div class="card">${emptyState('✅', 'Không có ảnh nào chờ duyệt.')}</div>`}
  </div>`);
  const approve = async (ids) => {
    for (const id of ids) {
      const p = pending.find((x) => x.id === id);
      await updateDoc(ref('photos', id), { status: 'approved' });
      await bumpAlbum(p.albumId, 1, p.id, p.thumb || (p.url ? driveImage(p.url, 400) : ''));
    }
  };
  on(el, 'click', '[data-ok]', async (e, t) => { t.disabled = true; try { await approve([t.dataset.ok]); toast('Đã duyệt ảnh.'); window.dispatchEvent(new Event('app:badges')); ctx.rerender(); } catch (err) { showError(err); t.disabled = false; } });
  on(el, 'click', '[data-act="all"]', async (e, t) => { t.disabled = true; try { await approve(pending.map((p) => p.id)); toast(`Đã duyệt ${pending.length} ảnh.`); window.dispatchEvent(new Event('app:badges')); ctx.rerender(); } catch (err) { showError(err); t.disabled = false; } });
  on(el, 'click', '[data-no]', async (e, t) => {
    if (!(await confirmDelete('ảnh này (không đăng)'))) return;
    try { await deletePhoto(pending.find((x) => x.id === t.dataset.no), false); toast('Đã gỡ ảnh.'); window.dispatchEvent(new Event('app:badges')); ctx.rerender(); } catch (err) { showError(err); }
  });
}
export { esc, raw, sleep, query };

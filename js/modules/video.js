// Video của lớp: gói Firebase miễn phí không chứa được tệp video, nên web chỉ lưu đường link YouTube / Google Drive
// (trong trường url của photos/{id}) và phát bằng khung nhúng. Địa chỉ khung luôn tự ghép từ mã video, không dùng thẳng link người gửi.

const YT_HOST = /^(www\.|m\.|music\.)?(youtube\.com|youtube-nocookie\.com)$/;

function youtubeId(u) {
  let id = '';
  if (u.hostname === 'youtu.be') id = u.pathname.split('/')[1];
  else if (YT_HOST.test(u.hostname)) {
    const [, kind, x] = u.pathname.split('/');
    id = kind === 'watch' ? u.searchParams.get('v') : ['shorts', 'embed', 'live', 'v'].includes(kind) ? x : '';
  }
  return /^[\w-]{11}$/.test(id || '') ? id : null;
}
const parse = (s) => { try { const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); return /^https?:$/.test(u.protocol) ? u : null; } catch { return null; } };

/**
 * Đổi link người dùng dán thành { url, w, h } để lưu, hoặc { error } nếu không dùng được.
 * Link Drive được lưu dạng …/preview để phân biệt với ảnh dán bằng link Drive.
 */
export function readVideoLink(text) {
  const s = String(text || '').trim();
  if (!s) return { error: 'Hãy dán link video vào ô trên.' };
  const u = parse(s);
  if (!u) return { error: 'Đường link chưa đúng.' };
  const yt = youtubeId(u);
  if (yt) return /^\/shorts\//.test(u.pathname) ? { url: `https://www.youtube.com/watch?v=${yt}`, w: 9, h: 16 } : { url: `https://www.youtube.com/watch?v=${yt}`, w: 16, h: 9 };
  if (YT_HOST.test(u.hostname) || u.hostname === 'youtu.be') return { error: 'Đây là trang YouTube, chưa phải link của một video. Hãy mở video rồi bấm Chia sẻ → Sao chép đường liên kết.' };
  if (/^(drive|docs)\.google\.com$/.test(u.hostname)) {
    if (/\/folders\//.test(u.pathname)) return { error: 'Đây là link thư mục. Hãy mở đúng tệp video rồi sao chép đường liên kết của tệp.' };
    const id = u.pathname.match(/\/file\/d\/([-\w]{20,})/)?.[1] || u.searchParams.get('id');
    const key = u.searchParams.get('resourcekey');
    if (/^[-\w]{20,}$/.test(id || '')) return { url: `https://drive.google.com/file/d/${id}/preview${/^[-\w]+$/.test(key || '') ? `?resourcekey=${key}` : ''}`, w: 16, h: 9 };
  }
  return { error: 'Web chỉ mở được video từ YouTube hoặc Google Drive.' };
}

/** Thông tin phát của một mục trong Góc ảnh; null nếu đó là ảnh. */
export function videoOf(p) {
  const u = p?.url ? parse(p.url) : null; if (!u) return null;
  const yt = youtubeId(u);
  if (yt) return { site: 'YouTube', embed: `https://www.youtube-nocookie.com/embed/${yt}?rel=0&playsinline=1`, thumb: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, open: `https://www.youtube.com/watch?v=${yt}`, tall: p.h > p.w };
  const m = u.hostname === 'drive.google.com' && u.pathname.match(/^\/file\/d\/([-\w]{20,})\/preview$/);
  if (!m) return null;
  const key = u.searchParams.get('resourcekey'); const q = /^[-\w]+$/.test(key || '') ? key : '';
  return { site: 'Google Drive', embed: `https://drive.google.com/file/d/${m[1]}/preview${q ? `?resourcekey=${q}` : ''}`, thumb: `https://drive.google.com/thumbnail?id=${m[1]}&sz=w480${q ? `&resourcekey=${q}` : ''}`, open: `https://drive.google.com/file/d/${m[1]}/view${q ? `?resourcekey=${q}` : ''}`, tall: false };
}

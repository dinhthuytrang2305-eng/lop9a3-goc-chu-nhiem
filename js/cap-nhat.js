// Tự nhận bản mới. GitHub Pages cho trình duyệt giữ tệp cũ 10 phút, nên sau khi cập nhật web, tải lại trang vẫn có thể thấy bản cũ,
// hoặc lẫn tệp cũ với tệp mới. Tệp này đứng riêng, không nhập tệp nào khác, để vẫn chạy được khi phần còn lại bị lẫn bản.
(function () {
  var BAN = 'ban', TEP = 'ban:tep'; var start = Date.now(), last = 0, busy = false;
  var get = function (k) { try { return localStorage.getItem(k); } catch { return null; } };
  var set = function (k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } };
  // Nhớ các tệp máy này từng nạp, để lúc có bản mới thì làm mới đủ cả những trang chưa mở lại.
  function seen() {
    var old = []; try { old = JSON.parse(get(TEP)) || []; } catch { /* danh sách hỏng thì làm lại */ }
    var now = performance.getEntriesByType('resource').map(function (e) { return e.name.split(/[?#]/)[0]; }).filter(function (u) { return u.indexOf(location.origin) === 0 && /\.(js|css|webp)$/.test(u); });
    var all = Array.from(new Set(old.concat(now))).slice(-200); set(TEP, JSON.stringify(all)); return all;
  }
  var fromCache = function () { return performance.getEntriesByType('resource').some(function (e) { return e.name.indexOf(location.origin) === 0 && /\.js$/.test(e.name) && !e.transferSize && e.decodedBodySize > 0; }); };
  // Đang gõ dở hoặc đang mở hộp thoại thì không tự nạp lại.
  function idle() {
    return Date.now() - start < 12000 && !document.querySelector('.modal-back') && !Array.from(document.querySelectorAll('input, textarea')).some(function (i) { return /^(checkbox|radio|range|hidden|file)$/.test(i.type) ? false : i.value !== i.defaultValue; });
  }
  function bar() {
    if (document.querySelector('.ban-moi')) return;
    var d = document.createElement('div'); d.className = 'ban-moi no-print'; d.setAttribute('role', 'status'); d.innerHTML = '<span>Web vừa có bản mới.</span><button type="button" class="btn btn-accent btn-sm">Cập nhật</button>';
    d.querySelector('button').onclick = function () { location.reload(); }; document.body.append(d);
  }
  async function check() {
    if (busy || document.hidden || Date.now() - last < 60000) return; busy = true; last = Date.now();
    try {
      var r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }); var t = Date.parse(r.headers.get('last-modified') || ''); var had = Number(get(BAN));
      if (!r.ok || !t) return;
      if (!had && !fromCache()) { set(BAN, t); return; } // máy mới vào lần đầu: tệp nào cũng vừa tải
      if (t <= had) return;
      await Promise.all(seen().map(function (u) { return fetch(u, { cache: 'reload' }).catch(function () {}); }));
      if (!set(BAN, t)) return; // máy chặn lưu thì thôi, tránh nạp lại mãi
      if (idle()) location.reload(); else bar();
    } catch { /* mất mạng: lần sau kiểm tra lại */ } finally { busy = false; }
  }
  addEventListener('load', check); document.addEventListener('visibilitychange', function () { if (document.hidden) seen(); else check(); }); addEventListener('pagehide', seen); setInterval(check, 300000);
})();

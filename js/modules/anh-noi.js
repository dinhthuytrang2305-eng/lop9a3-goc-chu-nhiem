// Ảnh nổi khối: một tấm ảnh thật cộng bản đồ độ sâu. Nghiêng góc nhìn thì gần xa tách nhau như nhìn qua cửa sổ.
// WebGL thuần, không cần three.js. Dữ liệu (xem bia.js): photo: ảnh; back: nền đã vá phía sau người;
// depth: kênh đỏ là độ sâu của ảnh, kênh lục là độ sâu của nền (0 xa, 1 gần); focus: lớp đứng yên khi nghiêng.
import { calmMode } from './fx.js';
import { clamp } from './ui.js';

const VS = 'attribute vec2 a; varying vec2 v; void main() { v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
const FS = `precision highp float;
varying vec2 v; uniform sampler2D uP, uB, uD; uniform vec4 uCrop; uniform vec2 uView; uniform float uF;
void main() {
  vec2 b = uCrop.xy + vec2(v.x, 1. - v.y) * uCrop.zw; const float N = 44.;
  float h = 1., d = 0., ph = 1., pd = 0.; vec2 p = b;
  // Đi dọc tia nhìn từ gần ra xa, chạm bề mặt nào trước thì lấy màu ở đó.
  for (float i = 0.; i <= N; i++) { h = 1. - i / N; p = b + uView * (h - uF); d = texture2D(uD, p).r; if (d >= h) break; ph = h; pd = d; }
  float k = clamp((ph - pd) / max(1e-4, (ph - pd) + (d - h)), 0., 1.);
  vec3 c = texture2D(uP, b + uView * (mix(ph, h, k) - uF)).rgb;
  // Tia lọt ra sau mép người: lấy phần nền đã vá, nếu không mép sẽ bị kéo sợi.
  float gap = smoothstep(1.6 / N, 3.4 / N, d - h);
  if (gap > 0.) {
    float g = h; vec2 q = p;
    for (float i = 0.; i <= 22.; i++) { g = h * (1. - i / 22.); q = b + uView * (g - uF); if (texture2D(uD, q).g >= g) break; }
    c = mix(c, texture2D(uB, q).rgb, gap);
  }
  gl_FragColor = vec4(c, 1.);
}`;
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Không mở được ảnh.')); i.src = src; });
const REST = 30000; // để yên từng này mili giây thì ngừng vẽ cho đỡ tốn pin

function program(gl) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('Máy không vẽ được ảnh nổi.');
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  return (n) => gl.getUniformLocation(pr, n);
}
function texture(gl, unit, img) {
  const max = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)); let src = img;
  if (Math.max(img.width, img.height) > max) { const k = max / Math.max(img.width, img.height); src = document.createElement('canvas'); src.width = Math.round(img.width * k); src.height = Math.round(img.height * k); src.getContext('2d').drawImage(img, 0, 0, src.width, src.height); }
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
}

/**
 * Gắn ảnh nổi vào host, trả về { stop, set }.
 * cy: độ cao (0..1) trong ảnh cần nằm giữa khung; cx: lề dôi hai bên dồn về đâu (0 giữ mép trái, 1 giữ mép phải);
 * amp: độ nghiêng; watch: tự bỏ khi máy vẽ quá chậm (gọi onSlow);
 * onView(x, y, px): để chữ phía trên đi theo, px là quãng dịch lớn nhất của lớp gần nhất.
 */
export async function anhNoi(host, data, { cx = 0.5, cy = 0.45, amp = 0.032, zoom = 1.035, watch = true, onView = null, onSlow = null } = {}) {
  const [photo, back, depth] = await Promise.all([data.photo, data.back, data.depth].map(load));
  if (!host.isConnected) return { stop() {}, set() {} };
  const cv = document.createElement('canvas'); cv.className = 'anh-noi'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false }); if (!gl) throw new Error('Máy không có WebGL.');
  const U = program(gl); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  [photo, back, depth].forEach((im, i) => { texture(gl, i, im); gl.uniform1i(U(['uP', 'uB', 'uD'][i]), i); });
  gl.uniform1f(U('uF'), data.focus ?? 0.36); const uCrop = U('uCrop'); const uView = U('uView');
  const ar = photo.width / photo.height; const calm = calmMode(); const born = performance.now();
  let w = 1, h = 1, sharp = 2, x = 0, y = 0, tx = 0, ty = 0, touch = born, seen = true, on = false, dead = false, last = 0, prev = 0, slow = 0, drag = null, tilt0 = null;

  const draw = (now) => {
    const open = calm ? 1 : Math.min(1, (now - born) / 1800); const away = (1 - open) ** 3; // lúc mở bìa: nhìn chếch và gần, rồi lùi về chính diện
    if (!calm && !drag && now - touch > 1600) { // không ai chạm thì tự đưa qua lại chậm rãi, sắp nghỉ thì về giữa
      const s = (now - born) / 1000; const sway = clamp((REST - 1000 - (now - touch)) / 4000, 0, 1);
      tx += (Math.sin(s * 0.62) * 0.75 * sway - tx) * 0.03; ty += (Math.sin(s * 0.41) * 0.4 * sway - ty) * 0.03;
    }
    x += (tx - x) * 0.11; y += (ty - y) * 0.11;
    const vx = x + away * 1.5; const vy = y - away * 0.5; const z = zoom + away * 0.16; const r = w / h;
    const cw = Math.min(1, r / ar) / z; const ch = Math.min(1, ar / r) / z; const edge = (1 - 1 / zoom) / 2;
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform4f(uCrop, (1 - cw) / 2 + (cx - 0.5) * 2 * edge, clamp(cy - ch / 2, edge, 1 - edge - ch), cw, ch); gl.uniform2f(uView, vx * amp, vy * amp * ar * 0.6);
    gl.drawArrays(gl.TRIANGLES, 0, 3); onView?.(vx, vy, (amp / cw) * w);
  };
  const size = () => {
    const b = host.getBoundingClientRect(); if (!b.width || !b.height) return; w = b.width; h = b.height;
    const k = Math.min(devicePixelRatio || 1, sharp, 1600 / w); cv.width = Math.round(w * k); cv.height = Math.round(h * k); draw(performance.now());
  };
  const loop = (now) => {
    if (dead) return; if (!host.isConnected) { stop(); return; }
    if (!seen || document.hidden || now - touch > REST) { on = false; prev = 0; return; }
    if (watch && prev && now - born > 2500) { // khung hình cách nhau quá lâu: giảm độ nét, vẫn chậm thì trả về ảnh thường
      slow = now - prev > 110 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 9) { slow = 0; if (sharp > 1) { sharp = 1; size(); } else { stop(); onSlow?.(); return; } }
    }
    prev = now; if (now - last > (now - touch < 1600 ? 0 : 30)) { last = now; draw(now); }
    requestAnimationFrame(loop);
  };
  const wake = () => { touch = performance.now(); if (!on && !calm && !dead) { on = true; requestAnimationFrame(loop); } };

  const at = (v, a, len) => clamp(((v - a) / len) * 2 - 1, -1, 1);
  const move = (e) => {
    if (calm) return; const b = host.getBoundingClientRect();
    if (drag) tx = clamp(drag.x + (e.clientX - drag.cx) / (b.width * 0.35), -1, 1); else if (e.pointerType === 'touch') return; else { tx = at(e.clientX, b.left, b.width); ty = at(e.clientY, b.top, b.height); }
    wake();
  };
  const down = (e) => { if (e.pointerType === 'touch') drag = { cx: e.clientX, x: tx }; wake(); };
  const up = () => { drag = null; };
  // Điện thoại Android: nghiêng máy là ảnh nghiêng theo. Mốc trôi dần theo tư thế cầm máy.
  const tilt = (e) => {
    if (e.gamma == null || drag) return; tilt0 ||= { g: e.gamma, b: e.beta }; const dg = e.gamma - tilt0.g; const db = e.beta - tilt0.b; tilt0.g += dg * 0.01; tilt0.b += db * 0.01;
    if (Math.abs(dg) + Math.abs(db) < 2.5) return; tx = clamp(dg / 16, -1, 1); ty = clamp(db / 20, -1, 1); wake();
  };
  const back2 = () => { if (!document.hidden) wake(); };
  const io = new IntersectionObserver((a) => { seen = a[a.length - 1].isIntersecting; if (seen) wake(); }); const ro = new ResizeObserver(size);
  const listen = (add) => { const f = add ? 'addEventListener' : 'removeEventListener'; host[f]('pointermove', move); host[f]('pointerdown', down); window[f]('pointerup', up); window[f]('pointercancel', up); if (!calm) window[f]('deviceorientation', tilt); document[f]('visibilitychange', back2); };
  function stop() { if (dead) return; dead = true; listen(false); io.disconnect(); ro.disconnect(); host.classList.remove('noi'); cv.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  cv.addEventListener('webglcontextlost', stop);
  host.append(cv); size(); host.classList.add('noi'); listen(true); io.observe(host); ro.observe(host); wake();
  return { stop, set: (o) => { if ('cy' in o) cy = o.cy; draw(performance.now()); wake(); } };
}

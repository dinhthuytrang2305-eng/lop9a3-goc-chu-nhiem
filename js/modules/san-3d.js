// Sân khấu 3D: một khung vẽ WebGL dùng chung cho sân trường tò he (trang chủ, đăng nhập), hình ở đầu mỗi trang và cúp vinh danh.
//  - Máy không có WebGL, bật tiết kiệm dữ liệu, hay vẽ quá chậm: tự trở về hình vẽ phẳng trong san-truong.js.
//  - Chỉ vẽ khi khung đang nằm trên màn hình; để yên một lúc thì vẽ thưa lại cho đỡ tốn pin.
import { T, C, Dough, g } from './nan.js';
import { figure, makeChin, makeSchool, treeDough, groundDough, rimDough, kiteDough, crownDough, cloudDough, sunDough, moonDough, teacherDough, person, CLASSMATES, dragonflyParts } from './to-he.js';
import { calmMode, firstTime } from './fx.js';
import { allow3d, stop3d } from './ba-chieu.js';

const root = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const theme = () => root.dataset.mau || 'muc-tim';

// ---------- Ánh sáng ----------
const LIGHT = {
  sang: { hemi: ['#ffe9d2', '#c9a27a', 1.25], key: ['#ffc48a', 2.5], from: [-6, 6, 6], env: 0.42 },
  ngay: { hemi: ['#e8f5ff', '#cfe2a8', 1.2], key: ['#fff0d2', 2.7], from: [5, 9, 7], env: 0.5 },
  chieu: { hemi: ['#ffd8c0', '#b98a78', 1.15], key: ['#ff9d5c', 2.9], from: [6, 5, 6], env: 0.4 },
  dem: { hemi: ['#9c94ff', '#2c4a5c', 1.35], key: ['#c4ccff', 1.5], from: [-5, 8, 6], env: 0.3 }
};
export function lights(scene, renderer, sky, shadow = true) {
  const L = LIGHT[sky] || LIGHT.ngay; const hemi = new T.HemisphereLight(...L.hemi); const key = new T.DirectionalLight(...L.key); key.position.set(...L.from); scene.add(hemi, key);
  if (shadow) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 7.5, bottom: -5.5, near: 1, far: 30 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.035; key.shadow.radius = 5; }
  scene.environment = env(renderer); scene.environmentIntensity = L.env; return { hemi, key };
}
let envMap = null, envOf = null;
function env(renderer) { // vài tấm sáng quanh hình để bột có vệt bóng ẩm
  if (envMap && envOf === renderer) return envMap; const s = new T.Scene(); const geo = new T.PlaneGeometry(1, 1);
  const box = (c, k, p, w, h) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); m.scale.set(w, h, 1); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(20, 16, 10), new T.MeshBasicMaterial({ color: new T.Color('#8fa0c8').multiplyScalar(0.7), side: T.BackSide }))); box('#ffffff', 9, [6, 9, 6], 7, 5); box('#ffe2c0', 5, [-10, 4, 5], 4, 9); box('#bcd8ff', 4, [8, 0, -9], 8, 6); box('#fff4e0', 2.4, [0, -10, 2], 12, 12);
  const p = new T.PMREMGenerator(renderer); envMap = p.fromScene(s, 0.03).texture; envOf = renderer; p.dispose(); return envMap;
}

// ---------- Khung vẽ dùng chung ----------
let R = null; let cur = null; let raf = false; let last = 0; let lastTouch = 0; let clock = 0; let dpr = 1; let level = 0; let tick = 0; let hold = 0;
document.addEventListener('submit', () => { hold = performance.now() + 3000; }, true); const slow = { n: 0, t: 0 };
const forced = () => allow3d() === 'ep';
function renderer() {
  if (R) return R;
  R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' }); R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.04; R.outputColorSpace = T.SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.shadowMap.type = T.PCFShadowMap; R.setClearAlpha(0);
  const cv = R.domElement; cv.className = 'san-3d'; cv.setAttribute('aria-hidden', 'true'); cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); giveUp(false); });
  document.addEventListener('visibilitychange', () => { last = 0; wake(); }); return R;
}
/** Bỏ 3D, trả lại hình vẽ phẳng. keep: nhớ cho lần sau (máy vẽ quá chậm). */
function giveUp(keep) { unmount(); if (keep) stop3d('cham'); root.classList.remove('co-3d'); }
export function wake() { lastTouch = performance.now(); if (cur && cur.seen && !document.hidden && !raf) { raf = true; last = 0; R.setAnimationLoop(frame); } }
function sleep() { raf = false; R?.setAnimationLoop(null); }
function frame(now) {
  if (!cur || !cur.seen || document.hidden) return sleep();
  if (!cur.host.isConnected && now - cur.born > 4000) return unmount(); // trang cũ đã đóng
  if (now < hold) return; // đang gửi biểu mẫu: nhường máy
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || ''); const idle = now - lastTouch; const busy = !typing && (idle < 3500 || cur.nan < 1); if (!busy && now - last < (typing ? 80 : 31)) return; // để yên: khoảng 30 hình/giây; đang gõ chữ: thưa hơn nữa
  if (idle > cur.rest) return sleep();
  const raw = last ? now - last : 16; const dt = Math.min(0.05, raw / 1000); last = now; clock += dt; cur.nan = Math.min(1, cur.nan + dt / cur.kneadTime); cur.update(clock, dt); if (++tick % 2) R.shadowMap.needsUpdate = true; R.render(cur.scene, cur.camera); // bóng chỉ cần tính lại cách một hình
  if (!typing && !forced()) watch(raw, busy ? 42 : 90);
}
/** Theo dõi tốc độ: chậm thì giảm độ nét, tắt bóng; vẫn chậm thì thôi 3D. */
function watch(ms, limit) {
  if (slow.limit !== limit) { slow.n = slow.t = 0; slow.limit = limit; }
  if (++slow.n <= 4) return; slow.t += Math.min(ms, 1500); const k = slow.n - 4; if (k < 40 && slow.t < 2400) return; const avg = slow.t / k; slow.n = slow.t = 0;
  if (avg < limit) return; if (avg > 160) return giveUp(true);
  level++; if (level === 1) { dpr = 1; resize(); } else if (level === 2) { cur.scene.traverse((o) => { if (o.isDirectionalLight) o.castShadow = false; }); } else if (avg > 70) giveUp(true);
}
function resize() {
  if (!cur) return; const r = cur.host.getBoundingClientRect(); const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height)); R.setPixelRatio(Math.min(devicePixelRatio || 1, level ? 1 : dpr || 1)); R.setSize(w, h, false); cur.w = w; cur.h = h; cur.fit(w, h);
  if (calmMode() || !raf) { cur.update(clock, 0); R.shadowMap.needsUpdate = true; R.render(cur.scene, cur.camera); }
}
// Chất bột không hủy theo hình: giữ lại chương trình tô màu đã dịch để trang sau hiện ngay.
const free = (scene) => scene.traverse((o) => { o.geometry?.dispose(); if (o.isLight) o.dispose?.(); if (o.material && !o.material.userData.u) { o.material.map?.dispose(); o.material.dispose(); } });
function mount(sc) {
  clear(); const r = renderer(); sc.born = performance.now(); dpr = Math.min(devicePixelRatio || 1, matchMedia('(max-width: 899px)').matches ? 2 : 1.75); cur = Object.assign(sc, { seen: true, nan: calmMode() || sc.done ? 1 : 0, kneadTime: sc.kneadTime || 1.6, rest: calmMode() ? 0 : sc.rest || Infinity }); sc.host.append(r.domElement);
  sc.io = new IntersectionObserver((e) => { sc.seen = e[e.length - 1].isIntersecting; if (sc.seen) wake(); }); sc.io.observe(sc.host); sc.ro = new ResizeObserver(() => cur === sc && resize()); sc.ro.observe(sc.host); slow.n = slow.t = 0;
  resize(); sc.host.classList.add('co-hinh'); wake(); return sc;
}
let job = 0; // đổi trang giữa chừng thì cảnh đang nặn dở bị bỏ
export function unmount(host) { if (host && cur?.host !== host) return; job++; clear(); }
function clear() {
  if (!cur) return; const c = cur; cur = null; sleep(); c.host.classList.remove('co-hinh'); c.io?.disconnect(); c.ro?.disconnect(); c.off?.(); free(c.scene); R.domElement.remove();
}
const pause = () => new Promise((ok) => { setTimeout(ok, 0); }); // nhường máy giữa các bước nặn để trang không khựng

// ---------- Hình ở đầu trang: tò he cắm que tre ----------
export async function showFigure(host, id, { stick = true, spin = 0.5, kind = 'dau-trang', done = false } = {}) {
  const my = ++job; const scene = new T.Scene(); const camera = new T.PerspectiveCamera(24, 1, 0.1, 60); lights(scene, renderer(), 'ngay', false); const pivot = new T.Group(); const tilt = new T.Group(); pivot.add(tilt); scene.add(pivot);
  const { group: m, mesh, bottom } = figure(id, { shadow: false }); tilt.add(m); const parts = [mesh];
  if (stick) { const s = new Dough().add(g.cone(0.065, 0.05, 2.2, 9), C.tre, { at: [0, bottom - 0.95, -0.02], lump: 0, ord: 0 }).mesh({ shadow: false }); pivot.position.y = -3; tilt.position.y = 3; tilt.add(s); parts.push(s); }
  await renderer().compileAsync(scene, camera).catch(() => {}); if (my !== job || !host.isConnected) return free(scene);
  let tx = 0, ty = 0, x = 0, y = 0, wob = 0, vel = 0; const move = (e) => { const r = host.getBoundingClientRect(); tx = clamp((e.clientX - r.left - r.width / 2) / 340, -1, 1); ty = clamp((e.clientY - r.top - r.height / 2) / 340, -1, 1); wake(); }; const poke = () => { vel += 5; wake(); };
  addEventListener('pointermove', move, { passive: true }); host.addEventListener('pointerdown', poke);
  return mount({ kind, host, scene, camera, done, kneadTime: 1.15, rest: 9000, off() { removeEventListener('pointermove', move); host.removeEventListener('pointerdown', poke); },
    fit(w, h) { camera.aspect = w / h; const need = 3.35; const v = Math.max(need, need / camera.aspect); camera.position.set(0, 0.55, v / 2 / Math.tan((12 * Math.PI) / 180)); camera.lookAt(0, -0.08, 0); camera.updateProjectionMatrix(); },
    update(t, dt) {
      parts.forEach((q) => q.nan(this.nan * 1.02)); const calm = calmMode(); const turn = (1 - clamp(this.nan)) ** 2 * -2.6; x += (tx - x) * Math.min(1, dt * 7); y += (ty - y) * Math.min(1, dt * 7); vel += (-90 * wob - 5 * vel) * dt; wob += vel * dt;
      tilt.rotation.set(0.1 + y * 0.3, -0.3 + turn + x * 0.85 + (calm ? 0 : Math.sin(t * 1.1) * spin * 0.42), 0); pivot.rotation.z = -0.07 + wob + (calm ? 0 : Math.sin(t * 1.7) * 0.03); const s = 1 + wob * 0.35; m.scale.set(1 / Math.sqrt(Math.abs(s) || 1), s, 1);
    } });
}

// ---------- Sân trường trên mẹt tre ----------
function weave() { // mặt mẹt đan nong mốt
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#a86f2b'; x.fillRect(0, 0, 256, 256); const n = 8, k = 256 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = (i + j) % 2; x.fillStyle = v ? '#e6b765' : '#d49e48'; x.beginPath(); if (v) x.roundRect(i * k - 3, j * k + 4, k + 6, k - 8, 6); else x.roundRect(i * k + 4, j * k - 3, k - 8, k + 6, 6); x.fill(); x.fillStyle = 'rgba(255,240,200,.35)'; if (v) x.fillRect(i * k, j * k + 8, k, 3); else x.fillRect(i * k + 8, j * k, 3, k); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 5); return t;
}
/**
 * el: phần tử .yard do yard() vẽ. Mọi nút, liên kết và chữ vẫn là HTML; 3D chỉ thay phần hình và đẩy các nút theo vật thể.
 * data: { kites, mine, bloom, className, look, hat, sky, login }
 */
export async function showYard(el, data, { done = false } = {}) {
  const my = ++job; const alive = () => my === job && el.isConnected; const { sky } = data; const night = sky === 'dem'; const scene = new T.Scene(); const camera = new T.PerspectiveCamera(20, 1, 1, 120); lights(scene, renderer(), sky, true);
  const spin = new T.Group(); scene.add(spin); const knead = []; const add = (m, delay = 0, span = 1) => { knead.push([m, delay, span]); return m; };
  // Mẹt, cỏ
  const mat = new T.Mesh(new T.CircleGeometry(4.86, 64), new T.MeshStandardMaterial({ map: weave(), roughness: 0.8 })); mat.rotation.x = -Math.PI / 2; mat.position.y = 0.02; mat.receiveShadow = true; spin.add(mat); const rim = rimDough().mesh(); spin.add(rim); const ground = add(groundDough().mesh(), 0, 0.5); spin.add(ground);
  const school = makeSchool(data.className, night); school.position.set(0.75, 0.3, -1.5); spin.add(school); add(school.userData, 0.12, 0.6); await pause(); if (!alive()) return free(scene);
  const tree = add(treeDough(data.bloom).mesh(), 0.2, 0.75); tree.position.set(3.25, 0.3, -0.5); tree.scale.setScalar(0.94); spin.add(tree); await pause(); if (!alive()) return free(scene);
  // Cô giáo và các bạn
  const crowd = []; const K = 0.62; const spots = [[-0.62, 2.5], [-0.12, 1.55], [0.32, 2.72], [0.62, 1.5], [1.94, 1.45], [2.5, 1.62], [2.16, 2.62], [2.82, 2.3], [3.35, 1.55], [-1.05, 1.7]];
  for (const [i, p] of CLASSMATES.entries()) { if (i % 4 === 3) await pause(); const m = add(person(new Dough(), p).mesh(), 0.3 + i * 0.03, 0.4); const [x, z] = spots[i]; m.position.set(x, 0.3, z); m.scale.setScalar(K * (0.95 + (i % 3) * 0.05)); m.rotation.y = -x * 0.09; m.userData.y = 0.3; m.userData.i = i; crowd.push(m); spin.add(m); }
  if (!alive()) return free(scene);
  const co = add(teacherDough().mesh(), 0.34, 0.45); co.position.set(1.26, 0.3, 2.2); co.scale.setScalar(K * 1.2); co.userData.y = 0.3; co.userData.i = 4.5; crowd.push(co); spin.add(co); await pause(); if (!alive()) return free(scene);
  // Chín
  const chin = makeChin(theme(), data.look, { hat: data.hat }); chin.position.set(-2.55, 0.3, 1.75); chin.scale.setScalar(0.86); chin.rotation.y = 0.16; spin.add(chin); add(chin.userData, 0.25, 0.6);
  // Diều cắm que tre: tổ nhiều điểm thì que dài hơn
  const n = data.kites.length; const hi = Math.max(...data.kites.map((k) => k.points ?? 0)); const kites = data.kites.map((k, i) => {
    const x = n > 1 ? -3.75 + (7.5 * i) / (n - 1) : 0; const z = -Math.sqrt(Math.max(0, 17 - x * x)) * 0.62; const len = 3.15 + k.alt * 3; const base = new T.Group(); base.position.set(x, 0.25, z); const head = new T.Group(); head.position.y = len; base.add(head);
    const s = add(new Dough().add(g.cone(0.045, 0.06, len, 8), C.tre, { at: [0, len / 2, 0], lump: 0 }).mesh(), 0.15 + i * 0.05, 0.4); base.add(s); const own = i === data.mine; const m = add(kiteDough(k.color, k.label, { own }).mesh(), 0.3 + i * 0.07, 0.6); m.scale.setScalar(own ? 0.98 : 0.86); m.position.z = 0.08; head.add(m);
    if (k.points > 0 && k.points === hi) { const c = add(crownDough().mesh(), 0.75, 0.25); c.position.set(0, own ? 1.36 : 1.22, 0.05); c.rotation.z = 0.1; head.add(c); } spin.add(base); return { base, head, s: 0, v: 0, own, i };
  }); await pause(); if (!alive()) return free(scene);
  // Trời
  const air = new T.Group(); scene.add(air); const orb = add((night ? moonDough() : sunDough()).mesh({ shadow: false, glow: night ? 0.34 : 0.2 }), 0.1, 0.5); air.add(orb); const clouds = [0, 1, 2].map((i) => { const m = add(cloudDough(sky).mesh({ shadow: false, glow: night ? 0.06 : 0.12 }), 0.05 + i * 0.1, 0.5); air.add(m); return m; });
  const fly = new T.Group(); const df = dragonflyParts(); fly.add(add(df.body.mesh({ shadow: false }), 0.6, 0.3)); const wings = [1, -1].map((q) => { const w = new T.Group(); w.scale.x = q; w.add(add(df.wing().mesh({ shadow: false }), 0.7, 0.3)); fly.add(w); return w; }); fly.scale.setScalar(0.46); scene.add(fly);
  let bugs = null; if (night) { const p = new Float32Array(42); for (let i = 0; i < 14; i++) p.set([Math.cos(i * 2.4) * (1.5 + (i % 5) * 0.6), 0.8 + (i % 4) * 0.7, Math.sin(i * 2.4) * 3], i * 3); const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(p, 3)); bugs = new T.Points(bg, new T.PointsMaterial({ color: '#ffe98a', size: 0.17, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false })); spin.add(bugs); const lamp = new T.PointLight('#ffb65c', 14, 7, 1.8); lamp.position.set(0.8, 1.5, 0.9); spin.add(lamp); }

  // ---------- HTML đi theo vật thể ----------
  const q = (s) => el.querySelector(s); const host = document.createElement('div'); host.className = 'ys-3d'; const gr = q('.ys-ground'); const kDom = [...el.querySelectorAll('.kite')]; const chinBtn = q('.ys-chin'), say = q('.ys-say'); let W = 1, H = 1, unit = 40, cx = 0; const air2 = q('.ys-air'), ground2 = gr.firstElementChild; let oa = [0, 0], og = [0, 0]; const v = new T.Vector3(); const px = (o, dy = 0, dx = 0) => { o.getWorldPosition(v); v.x += dx; v.y += dy; v.project(camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; };
  const place = () => { const y = el.getBoundingClientRect(); host.style.height = innerWidth >= 900 ? '100%' : `${gr.getBoundingClientRect().top - y.top + (data.login ? 36 : 62)}px`; };
  let ang = -0.16, w = 0, jump = 9, cheer = 9, blinkAt = 2.5, drag = null, minute = 0;
  const home = () => -0.16; const onLook = (e) => { chin.userData.setLook(e.detail); jump = 0; wake(); }; const onJump = () => { jump = 0; wake(); };
  const down = (e) => { if (e.target.closest('a,button') || e.button > 0) return; drag = { x: e.clientX, y: e.clientY, a: ang, t: e.clientX, moved: false, id: e.pointerId }; wake(); };
  const move = (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6 && !drag.moved) { drag.moved = true; host.setPointerCapture?.(e.pointerId); q('.ys-hint')?.remove(); } if (drag.moved) { w = ((e.clientX - drag.t) / Math.max(320, Math.min(W, 640))) * 34; ang += (e.clientX - drag.t) / Math.max(200, unit * 5); drag.t = e.clientX; } wake(); };
  const up = (e) => { if (!drag) return; const d = drag; drag = null; if (d.moved || Math.abs(e.clientY - d.y) > 10) return; const b = host.getBoundingClientRect(); const mx = e.clientX - b.left, my = e.clientY - b.top; const near = (o, dy, r) => { const [a, c] = px(o, dy); return Math.hypot(a - mx, c - my) < r * unit; }; if (crowd.some((o) => near(o, 0.8, 0.6))) { cheer = 0; wake(); } else if (!data.login && near(school, 1.4, 1.5)) location.hash = '#/lop-minh'; else if (!data.login && near(tree, 2.4, 1.3)) location.hash = '#/huong-nghiep?tab=ke-hoach'; else { w += 3; wake(); } };
  host.addEventListener('pointerdown', down); host.addEventListener('pointermove', move); host.addEventListener('pointerup', up); host.addEventListener('pointercancel', () => { drag = null; }); el.addEventListener('chin-mat', onLook); el.addEventListener('chin-nhay', onJump); const gro = new ResizeObserver(() => { place(); }); gro.observe(gr);
  await renderer().compileAsync(scene, camera).catch(() => {}); if (!alive()) return free(scene);
  if (cur) clear(); el.append(host); el.classList.add('d3'); place();
  if (!data.login && !calmMode() && firstTime('xoay')) { const h = document.createElement('p'); h.className = 'ys-hint'; h.textContent = 'Vuốt ngang để xoay sân trường'; host.append(h); setTimeout(() => h.remove(), 7000); }
  return mount({ kind: 'san', host, scene, camera, done, kneadTime: 2.3, rest: 90000, off() { gro.disconnect(); el.classList.remove('d3'); host.remove(); kDom.forEach((k) => { k.style.transform = ''; }); if (chinBtn) chinBtn.style.transform = ''; el.removeEventListener('chin-mat', onLook); el.removeEventListener('chin-nhay', onJump); },
    fit(ww, hh) {
      W = ww; H = hh; const yr = el.getBoundingClientRect(); const rel = (n) => { const r = n.getBoundingClientRect(); return [r.left - yr.left, r.top - yr.top]; }; oa = rel(air2); og = rel(ground2); const wide = innerWidth >= 900; const split = data.login && wide; const top = q('.ys-air').offsetTop; const iw = Math.min(W, split ? 1320 : 1180); const left = (W - iw) / 2;
      if (split) { unit = Math.min((iw - 470) / 10.6, (H - 130) / 10); cx = (left + (iw - 460) / 2) / W; } else if (wide) { unit = Math.min((iw * 0.48) / 10.2, (H - top) / 10); cx = (left + iw * 0.755) / W; } else { unit = Math.min(W / 10.5, (H - top) / 9.6); cx = 0.5; }
      const vh = H / unit, vw = W / unit; const dist = vh / 2 / Math.tan((10 * Math.PI) / 180); camera.aspect = W / H; const off = (0.5 - cx) * vw; const el2 = 0.235; const cy = vh / 2 - (split ? Math.max(1.7, (vh - 10.6) / 2) : wide ? 1.75 : 1.58);
      camera.position.set(off, cy + Math.sin(el2) * dist, Math.cos(el2) * dist); camera.lookAt(off, cy, 0); camera.near = dist - 16; camera.far = dist + 22; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      air.position.set(off, cy, -5); air.rotation.x = -el2; orb.position.set(split ? vw * 0.06 : wide ? vw * 0.02 : data.login ? vw * 0.12 : vw * 0.09, vh * 0.5 - (split ? 2 : wide ? 3.6 : data.login ? 4.5 : 3.2), 0); orb.scale.setScalar(wide ? 1.05 : 0.92); if (sky === 'sang' || sky === 'chieu') { orb.position.y -= wide ? 1.4 : 1.2; orb.position.x -= wide ? 0.6 : 0; }
      [[-0.4, 0.13, 0.62], [0.39, 0.27, 0.5], [0.42, -0.02, 0.6]].forEach(([a, b, s], i) => { const c = clouds[i]; c.userData.x = vw * (split ? [-0.44, -0.12, 0.44][i] : wide ? [-0.38, -0.12, 0.42][i] : a); c.position.set(c.userData.x, vh * (wide ? b * 0.9 : data.login ? b - 0.1 : b - 0.02), -0.6 - i * 0.3); c.scale.setScalar(s * (wide ? 1.25 : 1)); });
      kDom.forEach((k) => { k.style.setProperty('--u', `${unit}px`); }); if (chinBtn) { chinBtn.style.width = `${unit * 2.1}px`; chinBtn.style.height = `${unit * 2.75}px`; }
    },
    update(t, dt) {
      const calm = calmMode(); const p = this.nan; knead.forEach(([m, a, s]) => m.nan(clamp((p - a) / s))); rim.nan(clamp(p / 0.35));
      // Mẹt xoay có quán tính rồi tự trở lại chính diện; que tre rung theo.
      const w0 = w; if (!drag) { w += (home() - ang) * 5.5 * dt - w * 1.9 * dt; ang += w * dt; } else w *= 1 - Math.min(1, dt * 6); const acc = clamp((w - w0) / Math.max(dt, 0.008), -40, 40); spin.rotation.y = ang + (calm ? 0 : Math.sin(t * 0.42) * 0.07) - (1 - clamp(p * 1.3)) ** 3 * 1.5;
      kites.forEach((k) => { k.v += (-70 * k.s - 3.2 * k.v - acc * 0.9 - (w - w0) * 9) * dt; k.s += k.v * dt; k.s = clamp(k.s, -0.5, 0.5); const b = calm ? 0 : Math.sin(t * (1.1 + k.i * 0.13) + k.i * 1.9) * 0.035; k.base.rotation.set(calm ? 0 : Math.cos(t * 0.9 + k.i) * 0.02, 0, k.s * 0.42 + b); k.head.rotation.set(0.1, -spin.rotation.y * 0.86, k.s * 0.5 + b * 2.2); });
      const c = chin.userData; jump += dt; const j = jump < 0.75 ? Math.sin((jump / 0.75) * Math.PI) : 0; const sq = jump > 0.75 && jump < 1.2 ? Math.sin(((jump - 0.75) / 0.45) * Math.PI) * 0.16 : jump < 0.12 ? (jump / 0.12) * 0.12 : 0; const br = calm ? 0 : Math.sin(t * 2.1) * 0.012; chin.position.y = 0.3 + j * 0.95; c.body.scale.set(1 + sq * 0.6 - br, 1 - sq + br, 1 + sq * 0.6 - br); c.body.rotation.y = j ? Math.sin((jump / 0.75) * Math.PI) * 0.5 : 0; chin.rotation.y = 0.16 - spin.rotation.y * 0.8;
      const ben = c.look === 'ben'; c.arm.rotation.z = calm || ben ? 0 : Math.max(0, Math.sin(t * 0.8)) ** 3 * Math.sin(t * 9) * 0.34 + j * 0.7; c.head.rotation.z = calm ? 0 : Math.sin(t * 0.9) * (ben ? 0.07 : 0.045); if (c.heart.visible) c.heart.scale.setScalar(1 + (calm ? 0 : Math.max(0, Math.sin(t * 3)) * 0.16)); if (t > blinkAt) { c.blink(true); if (t > blinkAt + 0.13) { c.blink(false); blinkAt = t + 2 + ((t * 7.3) % 3); } }
      cheer += dt; crowd.forEach((m) => { const u = cheer - m.userData.i * 0.09; const hop = u > 0 && u < 0.6 ? Math.sin((u / 0.6) * Math.PI) : u > 0.75 && u < 1.25 ? Math.sin(((u - 0.75) / 0.5) * Math.PI) * 0.7 : 0; const s = calm ? 0 : Math.sin(t * 1.9 + m.userData.i * 1.3); m.position.y = m.userData.y + hop * 0.42; m.rotation.z = s * 0.045; });
      school.userData.flag.rotation.y = calm ? 0.1 : 0.12 + Math.sin(t * 2.3) * 0.2; if (t - minute > 20) { minute = t; school.userData.clock(); } if (!calm) { clouds.forEach((m, i) => { m.position.x = m.userData.x + Math.sin(t * (0.07 + i * 0.02) + i * 2) * 0.7; }); orb.rotation.z = night ? 0.12 + Math.sin(t * 0.5) * 0.05 : t * 0.08; }
      const a = t * 0.42; const r = 4.6; fly.position.set(Math.sin(a) * r, 3 + Math.sin(a * 2.3) * 0.7, Math.cos(a) * 2.2 + 1.6); fly.rotation.set(0, a + Math.PI / 2, Math.sin(a * 2) * 0.2); fly.visible = p > 0.6 && !night && !calm; wings.forEach((m, i) => { m.rotation.z = (i ? -1 : 1) * Math.sin(t * 34) * 0.42; });
      if (bugs) { bugs.rotation.y = t * 0.12; bugs.material.opacity = 0.55 + Math.sin(t * 2.2) * 0.35; bugs.visible = p > 0.7; }
      kites.forEach((k, i) => { const d = kDom[i]; if (!d) return; const [x, y] = px(k.head); d.style.transform = `translate(${(x - unit * 0.85 - oa[0]).toFixed(1)}px, ${(y - unit - oa[1]).toFixed(1)}px)`; d.style.opacity = clamp((p - 0.62 - i * 0.05) * 6); });
      if (chinBtn) { const [x, y] = px(chin, 1.35); chinBtn.style.transform = `translate(${(x - unit * 1.05 - og[0]).toFixed(1)}px, ${(y - unit * 1.38 - og[1]).toFixed(1)}px)`; if (say) { say.style.setProperty('--cx', `${(x - og[0]).toFixed(0)}px`); } }
    } });
}
export const current = () => cur;
export const info = () => R && { ...R.info.memory, programs: R.info.programs.length, triangles: R.info.render.triangles, calls: R.info.render.calls };

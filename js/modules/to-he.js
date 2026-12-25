// Các hình tò he của web, nặn bằng mã trong nan.js. Mỗi hình nằm gọn trong ô 2 × 2 quanh gốc tọa độ, mặt trước hướng về +z.
import { T, C, g, Dough, poly, starShape, heartShape, spiral } from './nan.js';

const D = () => new Dough();
const PI = Math.PI;
const arc = (r, a0, a1, n = 10, z = 0, cx = 0, cy = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]; });
const coil = (d, x, y, z, r, color, o = {}) => d.rope(spiral(r * 0.1, r, o.turns || 2.2, { start: o.start || 0 }).map(([a, b]) => [x + a * (o.flip ? -1 : 1), y + b, z]), r * (o.t || 0.24), color, { side: 7, ...o });

// ---------- Chữ số vê bằng sợi bột (ô rộng 1, cao 1,6) ----------
const GLYPH = {
  0: [arc(0.45, PI / 2, PI * 2.5, 16).map(([x, y]) => [x, y * 1.6, 0])],
  1: [[[-0.28, 0.42, 0], [0.05, 0.74, 0]], [[0.05, 0.74, 0], [0.05, 0, 0], [0.05, -0.74, 0]]],
  2: [[[-0.42, 0.42, 0], [-0.2, 0.72, 0], [0.22, 0.7, 0], [0.4, 0.34, 0], [0.1, -0.16, 0], [-0.42, -0.7, 0]], [[-0.42, -0.7, 0], [0.46, -0.7, 0]]],
  3: [[[-0.38, 0.6, 0], [0, 0.76, 0], [0.38, 0.5, 0], [0.24, 0.12, 0], [-0.06, 0.03, 0]], [[-0.06, 0.03, 0], [0.36, -0.08, 0], [0.42, -0.5, 0], [0, -0.76, 0], [-0.42, -0.56, 0]]],
  4: [[[0.18, 0.76, 0], [-0.46, -0.28, 0]], [[-0.46, -0.28, 0], [0.48, -0.28, 0]], [[0.2, 0.2, 0], [0.2, -0.76, 0]]],
  5: [[[0.36, 0.72, 0], [-0.3, 0.72, 0]], [[-0.3, 0.72, 0], [-0.36, 0.08, 0]], [[-0.36, 0.08, 0], [0.06, 0.2, 0], [0.42, -0.2, 0], [0.24, -0.68, 0], [-0.4, -0.64, 0]]],
  6: [[[0.3, 0.72, 0], [-0.2, 0.42, 0], [-0.42, -0.2, 0], [-0.2, -0.7, 0], [0.24, -0.68, 0], [0.4, -0.26, 0], [0.1, 0.06, 0], [-0.34, -0.12, 0]]],
  7: [[[-0.42, 0.7, 0], [0.42, 0.7, 0]], [[0.42, 0.7, 0], [0.08, 0, 0], [-0.1, -0.74, 0]]],
  8: [arc(0.34, -PI / 2, PI * 1.5, 14, 0, 0, 0.4), arc(0.42, PI / 2, PI * 2.5, 14, 0, 0, -0.35)],
  9: [[[0.36, 0.2, 0], [-0.1, -0.02, 0], [-0.4, 0.28, 0], [-0.24, 0.7, 0], [0.2, 0.7, 0], [0.42, 0.24, 0], [0.24, -0.4, 0], [-0.26, -0.74, 0]]],
  A: [[[-0.46, -0.74, 0], [0, 0.76, 0]], [[0, 0.76, 0], [0.46, -0.74, 0]], [[-0.26, -0.22, 0], [0.26, -0.22, 0]]],
  B: [[[-0.36, 0.74, 0], [-0.36, -0.74, 0]], [[-0.36, 0.74, 0], [0.24, 0.66, 0], [0.24, 0.14, 0], [-0.36, 0.04, 0]], [[-0.36, 0.04, 0], [0.38, -0.06, 0], [0.36, -0.66, 0], [-0.36, -0.74, 0]]],
  C: [arc(0.5, PI * 0.28, PI * 1.72, 14).map(([x, y]) => [x, y * 1.5, 0])],
  D: [[[-0.38, 0.74, 0], [-0.38, -0.74, 0]], [[-0.38, 0.74, 0], [0.3, 0.54, 0], [0.44, 0, 0], [0.3, -0.54, 0], [-0.38, -0.74, 0]]],
  E: [[[0.38, 0.72, 0], [-0.36, 0.72, 0]], [[-0.36, 0.72, 0], [-0.36, -0.72, 0]], [[-0.36, 0, 0], [0.24, 0, 0]], [[-0.36, -0.72, 0], [0.4, -0.72, 0]]]
};
/** Một hình đã cân vào giữa, cạnh lớn nhất dài 2,35. */
export function figure(id, o) {
  const mesh = (FIG[id] || FIG['/'])().mesh(o); mesh.geometry.computeBoundingBox(); const { min, max } = mesh.geometry.boundingBox; const s = 2.35 / Math.max(max.x - min.x, max.y - min.y); const group = new T.Group();
  mesh.scale.setScalar(s); mesh.position.set((-(min.x + max.x) / 2) * s, (-(min.y + max.y) / 2) * s, 0); group.add(mesh); return { group, mesh, bottom: ((min.y - max.y) / 2) * s };
}
export const canWrite = (s) => [...String(s).toUpperCase()].every((c) => GLYPH[c]);
/** Viết chữ số bằng sợi bột; k là chiều cao một nửa. */
export function write(d, text, { at = [0, 0, 0], k = 0.3, color = C.muc, t = 0.17, ord = null, gap = 1.22 } = {}) {
  const cs = [...String(text).toUpperCase()].filter((c) => GLYPH[c]);
  cs.forEach((c, i) => GLYPH[c].forEach((line) => d.rope(line.map(([x, y]) => [at[0] + (x + (i - (cs.length - 1) / 2) * gap) * k, at[1] + y * k, at[2]]), t * k, color, { lump: 0, ord, side: 7 }))); return d;
}

// ---------- Hình dùng chung ----------
export function kiteDough(color, label, { own = false, trim = own ? C.vang : color } = {}) {
  const d = D(); const dark = '#' + new T.Color(color).multiplyScalar(0.62).getHexString(T.SRGBColorSpace);
  d.add(g.puff(poly([[0, 1.05], [0.86, 0.12], [0, -1.12], [-0.86, 0.12]]), 0.1, 0.09), color, { lump: 0.03, shade: dark, ord: 0 });
  d.twist([[0, 1.08, 0.08], [0.89, 0.12, 0.08], [0, -1.15, 0.08], [-0.89, 0.12, 0.08]].flatMap((p, i, a) => { const q = a[(i + 1) % 4]; return [p, [p[0] * 0.66 + q[0] * 0.34, p[1] * 0.66 + q[1] * 0.34, 0.08], [p[0] * 0.33 + q[0] * 0.67, p[1] * 0.33 + q[1] * 0.67, 0.08]]; }), 0.075, [C.nep, trim], { turns: 14, closed: true, ord: 0.35 });
  d.add(g.disc(0.47, 0.14), C.nep, { at: [0, 0.1, 0.17], rot: [PI / 2, 0, 0], ord: 0.55 });
  write(d, label, { at: [0, 0.1, 0.27], k: 0.31, ord: 0.8 });
  // Đuôi diều: sợi bột lượn với hai chiếc nơ.
  d.rope([[0, -1.14, 0], [0.16, -1.4, 0.03], [-0.12, -1.7, 0], [0.1, -2, 0.03], [-0.04, -2.25, 0]], 0.04, color, { ord: 0.9 });
  [[0.03, -1.56], [0, -1.92]].forEach(([x, y]) => { d.ball(0.12, C.vang, { at: [x - 0.12, y, 0.03], s: [1.2, 0.7, 0.6], ord: 0.95 }).ball(0.12, C.vang, { at: [x + 0.12, y, 0.03], s: [1.2, 0.7, 0.6], ord: 0.95 }).ball(0.07, C.do, { at: [x, y, 0.08], ord: 1 }); });
  return d;
}
export function crownDough() {
  const d = D(); d.add(g.puff(poly([[-0.42, -0.24], [-0.5, 0.26], [-0.22, 0.04], [0, 0.4], [0.22, 0.04], [0.5, 0.26], [0.42, -0.24]]), 0.14, 0.05), C.vang, { shade: C.vangDam }); [[-0.5, 0.32], [0, 0.46], [0.5, 0.32]].forEach(([x, y]) => d.ball(0.09, C.do, { at: [x, y, 0.02] })); d.ball(0.07, C.ngoc, { at: [0, -0.1, 0.12] }); return d;
}
export function cloudDough(k = 0) { // mây là những cuộn bột xoắn ốc
  const d = D(); const o = { lump: 0.01, t: 0.25 }; const w = k === 'dem' ? ['#6a55c8', '#5642ad'] : [C.trang, '#e8f4ff'];
  coil(d, -0.85, -0.12, 0, 0.5, w[0], o); coil(d, 0, 0.16, 0.12, 0.72, w[0], { ...o, flip: true, start: 0.6 }); coil(d, 0.9, -0.08, 0, 0.54, w[0], { ...o, start: 1 }); d.add(g.cap(0.24, 1.9), w[1], { at: [0, -0.5, -0.04], rot: [0, 0, PI / 2] }); return d;
}
export function sunDough() {
  const d = D(); coil(d, 0, 0, 0, 0.8, C.vang, { turns: 2.6, t: 0.2 }); d.add(g.disc(0.84, 0.16), C.vangDam, { at: [0, 0, -0.1], rot: [PI / 2, 0, 0] });
  for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2; d.add(g.cap(0.09, 0.22), i % 2 ? C.cam : C.vang, { at: [Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0], rot: [0, 0, a - PI / 2] }); } return d;
}
export function moonDough() {
  const s = new T.Shape(); s.absarc(0, 0, 1, -PI * 0.38, PI * 0.72, false); s.absarc(0.42, 0.22, 0.86, PI * 0.8, -PI * 0.52 + PI * 2, false); const d = D();
  const m = []; for (let i = 0; i <= 14; i++) { const a = PI * 0.42 + (i / 14) * PI * 1.36; m.push([Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0]); }
  d.rope(m, 0.34, '#ffe9a8', { seg: 40, side: 12, taper: (u) => 0.16 + 0.84 * Math.sin(u * PI) ** 0.8 }); d.rope(arc(0.1, PI * 1.05, PI * 1.95, 5, 0.31, -0.72, 0.16), 0.03, C.muc); d.ball(0.07, C.hongNhat, { at: [-0.84, -0.12, 0.28] }); return d;
}
/**
 * Một người nặn bột, đứng trên gốc (x, 0, z), cao khoảng 2,2 × k. Chỉ là hình nặn chung, không mô phỏng gương mặt ai.
 * arms: 'v' giơ hai ngón, 'tim' tay lên má, 'hoan' giơ cả hai tay, 'cam' hai tay bưng phía trước.
 */
export function person(d, { x = 0, y = 0, z = 0, k = 1, shirt = C.xanhDam, pants = '#1d2350', hair = '#2b1f33', cut = 'ngan', arms = 'v', glasses = false, dress = false, ord = null } = {}) {
  const at = (a, b, c) => [x + a * k, y + b * k, z + c * k]; const skin = '#ffd3a6'; const o = { ord, lump: 0.012 }; const ball = (r, c, a, s = 1, q = {}) => d.ball(r * k, c, { at: at(...a), s, d: r < 0.08 ? 8 : 12, ...o, ...q }); const rope = (pts, r, c, q = {}) => d.rope(pts.map((p) => at(...p)), r * k, c, { side: 6, seg: Math.max(6, (pts.length - 1) * 3), ...o, ...q });
  if (dress) { // áo dài: thân thon, tà dài
    d.add(g.cone(0.21 * k, 0.4 * k, 1.12 * k, 18), shirt, { at: at(0, 0.6, 0), s: [1, 1, 0.72], shade: C.doDam, ...o }).add(g.cap(0.22 * k, 0.24 * k), shirt, { at: at(0, 1.2, 0), s: [1, 1, 0.8], ...o }).add(g.cone(0.13 * k, 0.16 * k, 0.13 * k, 14), shirt, { at: at(0, 1.45, 0), ...o }); [-1, 1].forEach((q) => ball(0.1, C.nep, [q * 0.14, 0.06, 0.08], [1, 0.6, 1.4]));
  } else {
    [-1, 1].forEach((q) => { d.add(g.cap(0.12 * k, 0.42 * k, 10), pants, { at: at(q * 0.14, 0.38, 0), ...o }); ball(0.12, C.nep, [q * 0.15, 0.07, 0.06], [1, 0.62, 1.4]); });
    d.add(g.cap(0.25 * k, 0.36 * k), shirt, { at: at(0, 1.02, 0), s: [1.08, 1, 0.84], ...o }).add(g.ring(0.14 * k, 0.05 * k, 16), C.nep, { at: at(0, 1.37, 0.01), rot: [PI / 2, 0, 0], ...o });
  }
  ball(0.42, skin, [0, 1.78, 0], 1, { d: 18 }); ball(0.46, hair, [0, 1.87, -0.08], [1, 0.95, 0.95], { d: 16 }); [-0.22, 0, 0.22].forEach((q) => ball(0.16, hair, [q, 2.03, 0.29], [1.05, 0.62, 0.6]));
  if (cut === 'dai') { ball(0.36, hair, [0, 1.52, -0.22], [1.12, 1.5, 0.55]); [-1, 1].forEach((q) => rope([[q * 0.38, 1.9, 0.08], [q * 0.44, 1.6, 0.08], [q * 0.4, 1.32, 0.06]], 0.09, hair)); }
  if (cut === 'duoi') { ball(0.14, hair, [0, 2.12, -0.42]); rope([[0, 2.1, -0.46], [0.1, 1.86, -0.62], [0.02, 1.5, -0.52]], 0.13, hair, { taper: (u) => 1 - 0.6 * u }); }
  if (cut === 'bui') [-1, 1].forEach((q) => { ball(0.17, hair, [q * 0.44, 1.94, -0.06]); ball(0.06, C.do, [q * 0.36, 1.96, 0.02]); });
  [-1, 1].forEach((q) => { ball(0.05, C.muc, [q * 0.15, 1.78, 0.4]); ball(0.065, C.hong, [q * 0.25, 1.67, 0.34], [1, 0.7, 0.5]); if (glasses) d.add(g.ring(0.11 * k, 0.02 * k, 16), C.muc, { at: at(q * 0.15, 1.78, 0.42), ...o }); });
  if (glasses) rope([[-0.05, 1.79, 0.44], [0.05, 1.79, 0.44]], 0.02, C.muc);
  if (arms === 'hoan') { const s = new T.Shape(); s.absarc(0, 0, 0.12 * k, 0, -PI, true); d.add(g.puff(s, 0.03 * k, 0.02 * k), C.doDam, { at: at(0, 1.66, 0.4), rot: [0.24, 0, 0], ...o }); } else rope(arc(0.1, PI * 1.12, PI * 1.88, 5).map(([a, b]) => [a, b + 1.68, 0.41]), 0.024, C.muc);
  const up = (q, hx, hy, hz = 0.2) => { rope([[q * 0.25, 1.24, 0], [q * 0.44, (1.24 + hy) / 2 - 0.1, hz * 0.7], [hx, hy, hz]], 0.085, skin); ball(0.12, shirt, [q * 0.3, 1.2, 0.02], [1.1, 1, 1]); ball(0.1, skin, [hx, hy + 0.03, hz]); };
  const vee = (hx, hy, hz = 0.2) => [-1, 1].forEach((q) => rope([[hx + q * 0.03, hy + 0.08, hz], [hx + q * 0.08, hy + 0.28, hz]], 0.036, skin, { seg: 6 }));
  if (arms === 'v') { up(1, 0.56, 1.6); vee(0.56, 1.6); up(-1, -0.34, 0.86, 0.12); } else if (arms === 'v2') { up(-1, -0.56, 1.62); vee(-0.56, 1.62); up(1, 0.34, 0.86, 0.12); } else if (arms === 'hoan') { up(1, 0.6, 2.2, 0.06); up(-1, -0.6, 2.2, 0.06); } else if (arms === 'tim') { up(1, 0.12, 1.32, 0.42); up(-1, -0.12, 1.32, 0.42); d.add(g.puff(heartShape(0.13 * k), 0.05 * k, 0.03 * k), C.hong, { at: at(0, 1.44, 0.5), ...o }); } else { up(1, 0.24, 1.02, 0.42); up(-1, -0.24, 1.02, 0.42); }
  if (dress) [-1, 1].forEach((q) => rope([[q * 0.25, 1.26, 0], [q * 0.38, 1.05, 0.16], [q * 0.25, 1.02, 0.38]], 0.105, shirt)); // tay áo dài
  return d;
}
/** Cô giáo áo dài đỏ bưng bánh kem xanh. */
export function teacherDough() {
  const d = D(); person(d, { k: 1, shirt: '#d3202c', dress: true, cut: 'dai', arms: 'cam', ord: 0.2 });
  d.add(g.box(0.78, 0.05, 0.5, 0.02), C.nep, { at: [0, 1.05, 0.6], ord: 0.8 }).add(g.box(0.56, 0.3, 0.36, 0.09), '#9fe0ee', { at: [0, 1.23, 0.6], ord: 0.9 }); [-0.18, 0, 0.18].forEach((x, i) => d.ball(0.055, [C.do, C.vang, C.hong][i], { at: [x, 1.41, 0.6], d: 10, ord: 1 })); return d;
}
const XANH = '#2336c9', VANG = '#ffd21c';
/** Các bạn trong lớp: áo đồng phục xanh, xen vài áo thể dục vàng. */
export const CLASSMATES = [
  { shirt: XANH, cut: 'duoi', arms: 'v' }, { shirt: XANH, cut: 'ngan', arms: 'hoan' }, { shirt: VANG, cut: 'dai', arms: 'tim' }, { shirt: XANH, cut: 'dai', arms: 'v2', glasses: true }, { shirt: XANH, cut: 'ngan', arms: 'v', glasses: true },
  { shirt: VANG, cut: 'ngan', arms: 'hoan' }, { shirt: XANH, cut: 'bui', arms: 'tim' }, { shirt: XANH, cut: 'dai', arms: 'v' }, { shirt: XANH, cut: 'ngan', arms: 'v2' }, { shirt: XANH, cut: 'duoi', arms: 'hoan' }
];

// ---------- Hình của từng trang ----------
export const FIG = {
  '/'() {
    const d = D(); d.add(g.box(1.5, 1.1, 1, 0.12), C.nep, { at: [0, -0.42, 0], shade: '#ffd9a0' }).add(g.puff(poly([[-1.12, 0], [0, 0.98], [1.12, 0]]), 1.02, 0.09), C.do, { at: [0, 0.1, 0], shade: C.doDam }).add(g.cap(0.13, 0.42), C.cam, { at: [0.62, 0.86, -0.1] });
    d.add(g.box(0.42, 0.68, 0.14, 0.12), C.ngoc, { at: [-0.3, -0.62, 0.5] }).ball(0.05, C.vang, { at: [-0.17, -0.62, 0.6] }).add(g.box(0.42, 0.4, 0.12, 0.08), C.troi, { at: [0.38, -0.4, 0.5] }).rope([[0.38, -0.2, 0.58], [0.38, -0.6, 0.58]], 0.03, C.trang).rope([[0.17, -0.4, 0.58], [0.59, -0.4, 0.58]], 0.03, C.trang);
    d.add(g.puff(heartShape(0.2), 0.08, 0.04), C.vang, { at: [0, 0.52, 0.56] }); coil(d, 0.74, 1.24, -0.1, 0.2, C.trang, { turns: 1.6 }); d.add(g.disc(1.25, 0.2), C.xanhLa, { at: [0, -1.02, 0] }); return d;
  },
  '/thi-dua': () => D().put(kiteDough(C.vang, '1', { trim: C.do }), { s: 0.78, at: [0, 0.42, 0], rot: [0, 0, -0.16] }),
  '/vinh-danh'() {
    const d = D(); d.twist([[-0.62, 1.12, -0.1], [-0.3, 0.62, -0.02], [-0.02, 0.12, 0]], 0.17, [C.do, C.nep], { turns: 2.5 }).twist([[0.62, 1.12, -0.16], [0.3, 0.62, -0.08], [0.02, 0.12, -0.05]], 0.17, [C.xanh, C.nep], { turns: 2.5 });
    d.add(g.disc(0.72, 0.24), C.vang, { at: [0, -0.4, 0], rot: [PI / 2, 0, 0], shade: C.vangDam }); for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; d.ball(0.12, i % 2 ? C.cam : C.vang, { at: [Math.cos(a) * 0.74, -0.4 + Math.sin(a) * 0.74, 0], d: 10 }); }
    d.add(g.puff(starShape(0.44, 0.21), 0.1, 0.05), C.do, { at: [0, -0.42, 0.17] }); return d;
  },
  '/hoc-sinh'() { const d = D(); person(d, { x: -0.5, y: -1.06, k: 0.92, shirt: XANH, cut: 'duoi', arms: 'v2', ord: 0.2 }); person(d, { x: 0.52, y: -1.06, z: -0.1, k: 0.96, shirt: VANG, cut: 'ngan', arms: 'v', ord: 0.7 }); return d; },
  '/ho-so'() { const d = D(); person(d, { y: -1.1, k: 1.02, shirt: XANH, cut: 'bui', arms: 'hoan' }); return d; },
  '/nhat-ky'() {
    const d = D(); d.add(g.box(1.36, 1.74, 0.26, 0.1), C.tim, { shade: C.timDam }).add(g.box(1.24, 1.6, 0.2, 0.05), C.nep, { at: [0.09, 0, 0] }).add(g.box(1.36, 1.74, 0.1, 0.05), C.tim, { at: [0, 0, 0.13], shade: C.timDam }).add(g.box(0.8, 0.46, 0.06, 0.05), C.nep, { at: [0.05, 0.34, 0.2] }).rope([[-0.2, 0.42, 0.25], [0.3, 0.42, 0.25]], 0.03, C.tim).rope([[-0.2, 0.26, 0.25], [0.14, 0.26, 0.25]], 0.03, C.tim);
    [-0.6, -0.2, 0.2, 0.6].forEach((y) => d.add(g.ring(0.13, 0.04, 16), C.vang, { at: [-0.68, y, 0.05], rot: [PI / 2, 0, 0] }));
    d.add(g.cap(0.13, 1.1), C.vang, { at: [0.62, -0.34, 0.42], rot: [0, 0, -0.62] }).ball(0.15, C.hong, { at: [1.02, 0.22, 0.42] }).add(g.cone(0.02, 0.13, 0.28), C.muc, { at: [0.2, -0.93, 0.42], rot: [0, 0, 2.52] }); return d;
  },
  '/bang-tin'() {
    const d = D(); d.add(g.cone(0.86, 0.24, 1.16, 28), C.vang, { at: [0.06, 0.12, 0], rot: [0, 0, -PI / 2 + 0.22], shade: C.cam }).add(g.disc(0.86, 0.12), C.cam, { at: [0.62, 0.245, 0], rot: [0, 0, -PI / 2 + 0.22] }).add(g.disc(0.74, 0.16), C.do, { at: [0.66, 0.255, 0], rot: [0, 0, -PI / 2 + 0.22] });
    d.add(g.disc(0.34, 0.5), C.do, { at: [-0.66, -0.04, 0], rot: [0, 0, -PI / 2 + 0.22] }).add(g.cap(0.13, 0.5), C.timDam, { at: [-0.44, -0.6, 0.02], rot: [0, 0, 0.3] });
    [0, 1, 2].forEach((i) => d.rope(arc(0.35 + i * 0.26, -0.62 + 0.22, 0.62 + 0.22, 7, 0.05, 0.8, 0.28), 0.06, [C.hong, C.ngoc, C.xanh][i], { ord: 0.8 + i * 0.1 })); return d;
  },
  '/lich'() {
    const d = D(); d.add(g.box(1.72, 1.6, 0.3, 0.12), C.nep, { at: [0, -0.12, 0], shade: '#ffe2bd' }).add(g.box(1.76, 0.5, 0.36, 0.12), C.do, { at: [0, 0.58, 0], shade: C.doDam }); [-0.46, 0.46].forEach((x) => d.add(g.ring(0.17, 0.055, 18), C.vang, { at: [x, 0.86, 0], rot: [0, PI / 2, 0] }));
    const cs = [C.xanh, C.xanh, C.ngoc, C.ngoc, C.xanh, C.do, C.xanh, C.ngoc, C.vang]; cs.forEach((c, i) => d.ball(0.13, c, { at: [-0.48 + (i % 3) * 0.48, 0.08 - Math.floor(i / 3) * 0.38, 0.17], s: [1, 1, 0.6] })); d.rope(arc(0.24, 0, PI * 2, 14, 0.2, 0.48, -0.3), 0.045, C.cam); return d;
  },
  '/lop-minh'() {
    const d = D(); d.rope([[-0.5, 0.8, -0.2], [-0.8, -1.05, -0.1]], 0.09, C.nau).rope([[0.5, 0.8, -0.2], [0.8, -1.05, -0.1]], 0.09, C.nau); d.add(g.box(1.9, 1.24, 0.2, 0.1), C.cam, { at: [0, 0.2, 0], shade: C.nau }).add(g.box(1.64, 0.98, 0.18, 0.06), C.laDam, { at: [0, 0.2, 0.06] });
    write(d, '9A3', { at: [0, 0.22, 0.18], k: 0.34, color: C.nep, t: 0.2 }); d.add(g.box(1.3, 0.1, 0.26, 0.05), C.nau, { at: [0, -0.46, 0.14] }).add(g.cap(0.05, 0.16), C.hong, { at: [-0.3, -0.37, 0.18], rot: [0, 0, PI / 2] }).add(g.cap(0.05, 0.14), C.troi, { at: [0.12, -0.37, 0.18], rot: [0, 0, PI / 2] }); return d;
  },
  '/gop-y'() {
    const d = D(); d.ball(0.78, C.vang, { at: [0, 0.3, 0], shade: C.cam, d: 26 }).add(g.cone(0.52, 0.34, 0.42), C.vang, { at: [0, -0.44, 0] }); coil(d, 0, 0.34, 0.7, 0.3, C.do, { turns: 1.7, t: 0.2 }); [0, 1, 2].forEach((i) => d.add(g.ring(0.31 - i * 0.03, 0.09, 24), i % 2 ? C.xamDam : C.xam, { at: [0, -0.7 - i * 0.14, 0], rot: [PI / 2, 0, 0] })); d.ball(0.16, C.muc, { at: [0, -1.1, 0] });
    for (let i = 0; i < 5; i++) { const a = PI * (0.1 + i * 0.2); d.add(g.cap(0.06, 0.16), i % 2 ? C.cam : C.hong, { at: [Math.cos(a) * 1.12, 0.32 + Math.sin(a) * 1.12 * 0.86, 0], rot: [0, 0, a - PI / 2] }); } return d;
  },
  '/guong-tot'() {
    const d = D(); for (let i = 0; i < 13; i++) { const a = (i / 13) * PI * 2; d.ball(0.27, i % 2 ? C.vang : C.vangDam, { at: [Math.cos(a) * 0.68, 0.36 + Math.sin(a) * 0.68, i % 2 ? 0.02 : -0.05], rot: [0, 0, a], s: [1.25, 0.62, 0.42], d: 12 }); }
    d.add(g.disc(0.48, 0.24), C.nau, { at: [0, 0.36, 0.08], rot: [PI / 2, 0, 0] }); coil(d, 0, 0.36, 0.22, 0.38, C.nauDam, { turns: 2.4, t: 0.15 }); [-1, 1].forEach((q) => d.ball(0.055, C.trang, { at: [q * 0.16, 0.44, 0.31] }).ball(0.035, C.muc, { at: [q * 0.16, 0.44, 0.36] })); d.rope(arc(0.15, PI * 1.15, PI * 1.85, 6, 0.33, 0, 0.34), 0.035, C.nep);
    d.rope([[0, -0.1, -0.05], [0.08, -0.6, 0], [0, -1.1, 0]], 0.1, C.xanhLa); d.ball(0.34, C.xanhLa, { at: [0.34, -0.72, 0.02], rot: [0, 0, 0.5], s: [1.1, 0.46, 0.35] }).ball(0.32, C.laNon, { at: [-0.28, -0.86, 0.04], rot: [0, 0, -0.5], s: [1.1, 0.46, 0.35] }); return d;
  },
  '/binh-chon'() {
    const d = D(); d.add(g.box(1.6, 1.16, 1.04, 0.14), C.tim, { at: [0, -0.44, 0], shade: C.timDam }).add(g.box(1.76, 0.26, 1.18, 0.12), C.timDam, { at: [0, 0.2, 0] }).add(g.box(0.96, 0.07, 0.18, 0.03), C.muc, { at: [0, 0.34, 0.1] }); d.add(g.box(0.8, 0.98, 0.08, 0.04), C.nep, { at: [0.02, 0.74, 0.1], rot: [0, 0, -0.1] }).rope([[-0.2, 0.78, 0.17], [-0.03, 0.6, 0.17], [0.28, 1, 0.17]], 0.065, C.xanhLa);
    d.add(g.puff(starShape(0.34, 0.16), 0.08, 0.04), C.vang, { at: [0, -0.46, 0.56] }); return d;
  },
  '/khi-em-can'() {
    const d = D(); d.add(g.box(1.9, 1.3, 0.3, 0.14), C.hong, { at: [0, -0.2, 0], shade: '#e0448e' }).add(g.puff(poly([[-0.86, 0.42], [0, -0.32], [0.86, 0.42]]), 0.06, 0.05), C.hongNhat, { at: [0, 0, 0.17] }).rope([[-0.88, 0.4, 0.22], [0, -0.32, 0.26], [0.88, 0.4, 0.22]], 0.045, C.trang).rope([[-0.86, -0.76, 0.16], [-0.3, -0.26, 0.18]], 0.04, C.trang).rope([[0.86, -0.76, 0.16], [0.3, -0.26, 0.18]], 0.04, C.trang);
    d.add(g.puff(heartShape(0.46), 0.16, 0.09), C.do, { at: [0, 0.32, 0.34], shade: C.doDam }).ball(0.08, C.trang, { at: [-0.22, 0.5, 0.5], s: [1.2, 0.8, 0.4], rot: [0, 0, 0.6] }); d.add(g.puff(heartShape(0.16), 0.08, 0.04), C.cam, { at: [0.82, 0.84, 0.1], rot: [0, 0, -0.3] }).add(g.puff(heartShape(0.12), 0.07, 0.03), C.hong, { at: [-0.78, 0.9, 0.1], rot: [0, 0, 0.3] }); return d;
  },
  '/tam-li'() {
    const d = D(); [C.do, C.cam, C.vang, C.xanhLa, C.xanh, C.tim].forEach((c, i) => d.rope(arc(1.08 - i * 0.135, 0, PI, 16, 0, 0, -0.3), 0.078, c, { ord: i / 9, seg: 34 })); const cl = (x, k, f) => { coil(d, x - 0.2 * k, -0.46, 0.16, 0.3 * k, C.trang, { start: 0.5, ord: 0.8 }); coil(d, x + 0.22 * k, -0.42, 0.2, 0.36 * k, C.trang, { flip: f, ord: 0.9 }); d.add(g.cap(0.15 * k, 0.62 * k), '#e3efff', { at: [x, -0.7, 0.12], rot: [0, 0, PI / 2], ord: 1 }); }; cl(-0.74, 1, true); cl(0.76, 0.94, false); return d;
  },
  '/huong-nghiep'() {
    const d = D(); d.add(g.disc(0.98, 0.3), C.xanhLa, { rot: [PI / 2, 0, 0], shade: C.laDam }).add(g.ring(0.92, 0.12, 44), C.vang, { at: [0, 0, 0.08] }).add(g.disc(0.8, 0.16), C.nep, { at: [0, 0, 0.13], rot: [PI / 2, 0, 0] }); [0, 1, 2, 3].forEach((i) => d.ball(0.07, C.cam, { at: [Math.cos((i * PI) / 2) * 0.62, Math.sin((i * PI) / 2) * 0.62, 0.23] }));
    d.add(g.puff(poly([[-0.13, 0], [0, 0.62], [0.13, 0]]), 0.06, 0.04), C.do, { at: [0, 0, 0.27], rot: [0, 0, -0.7] }).add(g.puff(poly([[-0.13, 0], [0, -0.62], [0.13, 0]]), 0.06, 0.04), C.xanh, { at: [0, 0, 0.27], rot: [0, 0, -0.7] }).ball(0.1, C.vang, { at: [0, 0, 0.34] }).add(g.ring(0.2, 0.065, 20), C.vang, { at: [0, 1.16, 0] }); return d;
  },
  '/anh'() {
    const d = D(); d.add(g.box(1.9, 1.2, 0.56, 0.18), C.vang, { at: [0, -0.14, 0], shade: C.vangDam }).add(g.box(0.7, 0.36, 0.44, 0.12), C.cam, { at: [-0.1, 0.52, 0] }).add(g.cap(0.1, 0.12), C.do, { at: [0.64, 0.5, 0] }).add(g.disc(0.5, 0.36), C.muc, { at: [-0.06, -0.14, 0.34], rot: [PI / 2, 0, 0] }).add(g.ring(0.44, 0.09, 32), C.nep, { at: [-0.06, -0.14, 0.5] }).ball(0.34, C.xanh, { at: [-0.06, -0.14, 0.42], s: [1, 1, 0.55] }).ball(0.09, C.trang, { at: [-0.18, 0, 0.62], s: [1, 1, 0.5] }).add(g.box(0.3, 0.2, 0.1, 0.05), C.trang, { at: [0.66, 0.18, 0.28] });
    d.rope([[-0.94, 0.2, -0.1], [-1.1, 0.8, -0.2], [-0.5, 1.12, -0.24], [0.5, 1.12, -0.24], [1.1, 0.8, -0.2], [0.94, 0.2, -0.1]], 0.055, C.nau); return d;
  },
  '/thong-ke'() { const d = D(); [[-0.66, 0.7, C.xanh, C.xanhDam], [0, 1.14, C.ngoc, C.ngocDam], [0.66, 1.62, C.do, C.doDam]].forEach(([x, h, c, s], i) => d.add(g.box(0.48, h, 0.48, 0.12), c, { at: [x, -0.92 + h / 2, 0], shade: s, ord: i / 3 })); d.add(g.disc(1.2, 0.16), C.nep, { at: [0, -1, 0], ord: 0 }); d.rope([[-0.86, 0.12, 0.3], [-0.3, 0.46, 0.3], [0.1, 0.54, 0.3], [0.62, 1.04, 0.3]], 0.07, C.vang, { ord: 1 }).add(g.puff(starShape(0.24, 0.11), 0.08, 0.04), C.vang, { at: [0.76, 1.12, 0.3], ord: 1 }); return d; },
  '/sang-kien'() { const d = D(); d.add(g.cone(0.56, 0.62, 0.56), C.timDam, { at: [0, -0.24, 0] }).add(g.box(1.72, 0.14, 1.72, 0.07), C.tim, { at: [0, 0.16, 0], rot: [0.32, PI / 4, 0], shade: C.timDam }).ball(0.11, C.vang, { at: [0, 0.27, 0.02] }).rope([[0, 0.27, 0.04], [0.6, 0.24, 0.42], [1.02, 0.02, 0.5], [1.06, -0.42, 0.5]], 0.045, C.vang); [-0.09, 0, 0.09].forEach((x) => d.add(g.cap(0.05, 0.3), C.cam, { at: [1.06 + x, -0.66, 0.5], rot: [0, 0, x * 1.5] })); d.put(FIG['/gop-y'](), { at: [-0.66, 0.86, 0.2], s: 0.36, rot: [0, 0, 0.3] }); return d; },
  '/tai-khoan'() { const d = D(); d.add(g.ring(0.46, 0.17, 30), C.vang, { at: [-0.44, 0.44, 0], shade: C.vangDam }).add(g.cap(0.14, 1.3), C.vang, { at: [0.42, -0.42, 0], rot: [0, 0, PI / 4] }).add(g.box(0.2, 0.46, 0.22, 0.08), C.cam, { at: [0.98, -0.62, 0], rot: [0, 0, PI / 4 - PI / 2] }).add(g.box(0.2, 0.36, 0.22, 0.08), C.cam, { at: [0.68, -0.34, 0], rot: [0, 0, PI / 4 - PI / 2] }); d.twist([[-0.78, 0.8, 0.06], [-1, 1.06, 0.1], [-0.72, 1.16, 0.1], [-0.6, 0.9, 0.06]], 0.09, [C.do, C.nep], { turns: 4 }); d.add(g.puff(heartShape(0.2), 0.08, 0.05), C.do, { at: [-0.44, 0.44, 0] }); return d; },
  '/du-lieu'() { const d = D(); [[-0.72, C.xanhDam], [-0.16, C.xanh], [0.4, C.troi]].forEach(([y, c], i) => { d.add(g.disc(0.84, 0.48, 36), c, { at: [0, y, 0], ord: i / 3 }).ball(0.08, i === 2 ? C.xanhDam : C.vang, { at: [0.5, y, 0.68], ord: i / 3 }).rope(arc(0.86, PI * 0.36, PI * 0.62, 6).map(([x, z]) => [x, y, z]), 0.04, C.nep, { ord: i / 3 }); }); d.rope([[0, 1.24, 0], [0, 0.78, 0]], 0.09, C.xanhLa, { ord: 1 }).add(g.puff(poly([[-0.26, 0.12], [0, -0.2], [0.26, 0.12]]), 0.1, 0.05), C.xanhLa, { at: [0, 0.84, 0], ord: 1 }); return d; },
  '/cai-dat'() { const d = D(); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; d.add(g.box(0.36, 0.42, 0.34, 0.11), i % 2 ? C.xam : C.xamDam, { at: [Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0], rot: [0, 0, a - PI / 2] }); } d.add(g.disc(0.8, 0.38), C.xam, { rot: [PI / 2, 0, 0], shade: C.xamDam }).add(g.disc(0.42, 0.5), C.vang, { rot: [PI / 2, 0, 0] }); coil(d, 0, 0, 0.26, 0.3, C.cam, { turns: 1.8, t: 0.18 }); return d; },
  more() { const d = D(); d.add(g.box(1.4, 1.5, 0.72, 0.32), C.do, { at: [0, -0.2, 0], shade: C.doDam }).add(g.box(1.46, 0.66, 0.78, 0.28), C.cam, { at: [0, 0.3, 0.02] }).add(g.box(0.96, 0.58, 0.3, 0.14), C.vang, { at: [0, -0.52, 0.36] }).add(g.puff(starShape(0.2, 0.1), 0.06, 0.03), C.do, { at: [0, -0.52, 0.54] }).rope(arc(0.3, 0, PI, 8, 0, 0, 0.6), 0.075, C.muc).add(g.box(0.16, 0.24, 0.12, 0.05), C.nep, { at: [-0.36, 0.02, 0.44] }).add(g.box(0.16, 0.24, 0.12, 0.05), C.nep, { at: [0.36, 0.02, 0.44] }); [-1, 1].forEach((q) => d.add(g.box(0.26, 0.6, 0.44, 0.12), C.xanhDam, { at: [q * 0.78, -0.5, 0] })); return d; },
  'truc-nhat'() { const d = D(); d.twist([[0.86, 1.1, 0], [0.3, 0.34, 0], [0.08, 0.04, 0]], 0.13, [C.tre, C.treDam], { turns: 4 }); for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; d.rope([[0.08 + u * 0.1, 0.06 - u * 0.08, (i % 3) * 0.06 - 0.06], [-0.26 + u * 0.34, -0.42 - u * 0.3, (i % 3) * 0.1 - 0.1], [-0.62 + u * 0.56, -0.86 - u * 0.4, (i % 3) * 0.12 - 0.12]], 0.1, i % 2 ? C.vang : C.vangDam); } d.rope([[-0.18, 0.04, 0.12], [0.02, -0.12, 0.22], [0.26, -0.16, 0.08]], 0.075, C.do); d.add(g.puff(starShape(0.2, 0.08, 4), 0.06, 0.03), C.troi, { at: [0.74, -0.5, 0.1] }).add(g.puff(starShape(0.13, 0.05, 4), 0.05, 0.02), C.hong, { at: [-0.7, 0.4, 0.1] }); return d; },
  'sinh-nhat'() { const d = D(); d.add(g.disc(1.06, 0.12), C.nep, { at: [0, -0.96, 0] }).add(g.disc(0.9, 0.62), C.hong, { at: [0, -0.6, 0] }).add(g.disc(0.64, 0.5), C.nep, { at: [0, -0.08, 0] }); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; d.ball(0.12, C.trang, { at: [Math.cos(a) * 0.84, -0.32, Math.sin(a) * 0.84], d: 10 }); if (i % 2) d.ball(0.09, [C.do, C.vang, C.ngoc][i % 3], { at: [Math.cos(a) * 0.6, 0.16, Math.sin(a) * 0.6], d: 10 }); } [[-0.3, C.xanh], [0, C.do], [0.3, C.xanhLa]].forEach(([x, c]) => { d.twist([[x, 0.14, 0.08], [x, 0.7, 0.08]], 0.08, [c, C.trang], { turns: 3 }).ball(0.1, C.vang, { at: [x, 0.88, 0.08], s: [0.75, 1.4, 0.75] }); }); return d; },
  'dong-ho'() { const d = D(); d.add(g.disc(0.84, 0.44), C.do, { at: [0, -0.1, 0], rot: [PI / 2, 0, 0], shade: C.doDam }).add(g.disc(0.68, 0.2), C.nep, { at: [0, -0.1, 0.2], rot: [PI / 2, 0, 0] }); [0, 1, 2, 3].forEach((i) => d.ball(0.055, C.cam, { at: [Math.cos((i * PI) / 2) * 0.5, -0.1 + Math.sin((i * PI) / 2) * 0.5, 0.32] })); d.rope([[0, -0.1, 0.36], [0, 0.28, 0.36]], 0.055, C.muc).rope([[0, -0.1, 0.36], [0.26, -0.26, 0.36]], 0.055, C.muc).ball(0.08, C.do, { at: [0, -0.1, 0.37] }); [-1, 1].forEach((q) => { d.ball(0.32, C.vang, { at: [q * 0.58, 0.78, 0], s: [1, 0.72, 1], rot: [0, 0, -q * 0.66] }).add(g.cap(0.09, 0.3), C.muc, { at: [q * 0.52, -0.94, 0], rot: [0, 0, q * 0.5] }); }); d.rope(arc(0.26, 0, PI, 7, 0, 0, 0.82), 0.06, C.muc); return d; },
  cup() { const d = D(); d.add(new T.LatheGeometry([[0, -0.1], [0.24, -0.1], [0.5, 0.12], [0.7, 0.5], [0.76, 1], [0.82, 1.06], [0.74, 1.08], [0.62, 0.96], [0, 0.86]].map(([x, y]) => new T.Vector2(x, y)), 36), C.vang, { shade: C.vangDam }).add(g.cap(0.13, 0.3), C.vangDam, { at: [0, -0.3, 0] }).add(g.disc(0.44, 0.18), C.vang, { at: [0, -0.52, 0] }).add(g.box(1.16, 0.46, 0.9, 0.12), C.do, { at: [0, -0.84, 0], shade: C.doDam }); [-1, 1].forEach((q) => d.twist([[q * 0.66, 0.92, 0], [q * 1.1, 0.86, 0], [q * 1.06, 0.42, 0], [q * 0.54, 0.24, 0]], 0.1, [C.cam, C.vang], { turns: 4 })); d.add(g.puff(starShape(0.34, 0.16), 0.1, 0.05), C.do, { at: [0, 0.56, 0.74], rot: [-0.2, 0, 0] }); return d; }
};

// ---------- Linh vật Chín ----------
export const CHIN_COLOR = { 'muc-tim': ['#9a78ff', '#6a43e0'], 'phuong-do': ['#ff5a45', '#cf2f22'], 'nang-vang': ['#ffc61e', '#ec9500'], 'dai-duong': ['#36a8ff', '#1572d6'], 'hoang-hon': ['#ff8b3a', '#e05c12'], 'keo-ngot': ['#ff7cba', '#e0468f'], 'rung-xanh': ['#3fcf6e', '#1c9a48'], 'bien-ngoc': ['#22cdc8', '#0b938f'], 'ca-tinh': ['#8d9cc4', '#5d6c98'] };
const FACES = { // mắt, miệng của từng nét mặt
  mo: (d) => [-1, 1].forEach((q) => d.ball(0.1, C.muc, { at: [q * 0.25, 0.08, 0.93], s: [0.86, 1.2, 0.5] }).ball(0.036, C.trang, { at: [q * 0.25 + 0.035, 0.14, 0.98] })),
  cuoi: (d) => [-1, 1].forEach((q) => d.rope(arc(0.11, PI * 0.1, PI * 0.9, 6, 0.95, q * 0.25, 0.04), 0.036, C.muc)),
  nham: (d) => [-1, 1].forEach((q) => d.rope(arc(0.11, PI * 1.1, PI * 1.9, 6, 0.95, q * 0.25, 0.12), 0.036, C.muc)),
  lo: (d) => [-1, 1].forEach((q) => d.ball(0.085, C.muc, { at: [q * 0.23, 0.04, 0.94], s: [0.9, 1.15, 0.5] }).rope([[q * 0.36, 0.2, 0.9], [q * 0.16, 0.29, 0.93]], 0.028, C.muc)),
  toe: (d) => { const s = new T.Shape(); s.moveTo(-0.2, 0); s.quadraticCurveTo(0, 0.04, 0.2, 0); s.absarc(0, 0, 0.2, 0, -PI, true); d.add(g.puff(s, 0.05, 0.03), C.muc, { at: [0, -0.16, 0.93], rot: [0.16, 0, 0], lump: 0 }).ball(0.09, C.do, { at: [0, -0.28, 0.97], s: [1.1, 0.6, 0.4] }); },
  mim: (d) => d.rope(arc(0.17, PI * 1.12, PI * 1.88, 7, 0.95, 0, -0.08), 0.036, C.muc),
  ngang: (d) => d.rope([[-0.13, -0.2, 0.95], [0.13, -0.2, 0.95]], 0.036, C.muc),
  meu: (d) => d.rope(arc(0.15, PI * 0.14, PI * 0.86, 7, 0.94, 0, -0.33), 0.036, C.muc),
  o: (d) => d.ball(0.085, C.muc, { at: [0, -0.22, 0.95], s: [0.8, 1, 0.5] })
};
const LOOK = { 5: ['cuoi', 'toe'], 4: ['mo', 'mim'], 3: ['mo', 'ngang'], 2: ['lo', 'ngang'], 1: ['lo', 'meu'], ben: ['nham', 'mim'], ngu: ['nham', 'o'], chao: ['mo', 'toe'] };
/** Chín: số 9 nặn bằng bột, quàng khăn đỏ. Gốc tọa độ ở dưới chân, cao khoảng 3,1. */
export function makeChin(theme = 'muc-tim', look = 'chao', { hat = false } = {}) {
  const root = new T.Group(), body = new T.Group(), headG = new T.Group(); root.add(body); const [a, b] = CHIN_COLOR[theme] || CHIN_COLOR['muc-tim']; const all = [];
  const put = (d, to = body, o) => { const m = d.mesh(o); to.add(m); all.push(m); return m; };
  put(D().rope([[0.74, 2.2, 0], [0.8, 1.5, 0.02], [0.56, 0.78, 0.04], [0.02, 0.38, 0.06], [-0.56, 0.36, 0.08]], 0.36, a, { seg: 44, side: 16, lump: 0.02, shade: b, taper: (u) => 1 - 0.18 * u }));
  headG.position.set(0, 2.1, 0); body.add(headG);
  put(D().ball(1, a, { d: 36, s: [1, 1, 0.86], shade: b, lump: 0.022 }).ball(0.79, C.nep, { at: [0, 0, 0.56], s: [1, 1, 0.44], d: 32, lump: 0.006 }).rope(arc(0.74, 0, PI * 2, 30, 0.7).slice(0, -1), 0.075, a, { lump: 0, closed: true, seg: 60 }).ball(0.13, C.hong, { at: [-0.44, -0.13, 0.86], s: [1, 0.62, 0.4] }).ball(0.13, C.hong, { at: [0.44, -0.13, 0.86], s: [1, 0.62, 0.4] }), headG);
  const spike = D(); coil(spike, 0.05, 1.16, 0, 0.24, b, { turns: 1.5, t: 0.3 }); put(spike, headG); // chỏm tóc cuộn bột
  // Khăn quàng: hai sợi đỏ, nút thắt và hai vạt khăn.
  put(D().rope([[0.36, 1.28, 0.36], [0.6, 1.16, 0.46], [0.98, 1.22, 0.36], [1.2, 1.42, 0], [0.92, 1.36, -0.36], [0.5, 1.26, -0.3]], 0.15, C.do, { closed: true, seg: 36 }).ball(0.17, C.do, { at: [0.66, 1.12, 0.52] }).add(g.puff(poly([[0, 0], [-0.34, -0.6], [0.1, -0.52]]), 0.07, 0.06), C.do, { at: [0.6, 1.08, 0.52], shade: C.doDam }).add(g.puff(poly([[0, 0], [0.02, -0.58], [0.4, -0.44]]), 0.07, 0.06), C.doDam, { at: [0.72, 1.08, 0.5] }));
  const arm = new T.Group(); arm.position.set(1.02, 1.12, 0.05); body.add(arm); put(D().rope([[0, 0, 0], [0.26, 0.1, 0.06], [0.42, 0.42, 0.08]], 0.13, b, { seg: 16 }).ball(0.19, a, { at: [0.44, 0.5, 0.09] }), arm);
  const armL = new T.Group(); armL.position.set(0.12, 0.98, 0.3); body.add(armL); put(D().rope([[0, 0, 0], [-0.24, -0.06, 0.12], [-0.42, 0.1, 0.2]], 0.12, b, { seg: 14 }).ball(0.17, a, { at: [-0.46, 0.15, 0.21] }), armL);
  const heart = put(D().add(g.puff(heartShape(0.24), 0.1, 0.06), C.hong), armL); heart.position.set(-0.56, 0.42, 0.26);
  if (hat) { const h = D(); h.add(g.cone(0.02, 0.5, 0.9), C.vang, { at: [0, 1.3, 0] }).twist(arc(0.5, 0, PI * 2, 16).map(([x, z]) => [x, 0.88, z]).slice(0, -1), 0.09, [C.do, C.nep], { turns: 10, closed: true }).ball(0.16, C.hong, { at: [0, 1.8, 0] }); put(h, headG); }
  const eyes = {}, mouths = {}; const part = (bag, k) => (bag[k] ||= (() => { const d = D(); FACES[k](d); return put(d, headG, { shadow: false }); })());
  const blink = part(eyes, 'nham'); let cur = null;
  root.userData = {
    body, head: headG, arm, armL, heart, look: null,
    setLook(l) { const [e, m] = LOOK[l] || LOOK[4]; cur = e; root.userData.look = l; part(eyes, e); part(mouths, m); Object.entries(eyes).forEach(([k, x]) => { x.visible = k === e; }); Object.entries(mouths).forEach(([k, x]) => { x.visible = k === m; }); heart.visible = l === 'ben'; },
    blink(on) { if (cur !== 'mo' && cur !== 'lo') return; eyes[cur].visible = !on; blink.visible = on; },
    nan: (k) => all.forEach((m) => m.nan(k)), meshes: all
  };
  root.userData.setLook(look); return root;
}
/** Năm khuôn mặt cảm xúc. */
export function moodDough(v) {
  const [a, b] = { 5: [C.vang, C.vangDam], 4: ['#6fdc80', '#33a953'], 3: ['#7fcbff', '#3a97e6'], 2: ['#b9a2ff', '#8464ea'], 1: ['#9fb0ea', '#6679c6'] }[v]; const d = D(); const [e, m] = LOOK[v];
  d.ball(1, a, { d: 34, shade: b, s: [1, 1, 0.8] }); const f = D(); FACES[e](f); FACES[m](f); d.put(f, { at: [0, -0.02, -0.42], s: 1.32 }); [-1, 1].forEach((q) => d.ball(0.16, v === 1 ? '#8798dd' : C.hong, { at: [q * 0.62, -0.2, 0.52], s: [1, 0.6, 0.4] })); if (v === 1) d.ball(0.12, C.xanh, { at: [0.52, -0.3, 0.72], s: [0.8, 1.3, 0.6] }); return d;
}
export { D as dough, arc, coil };

// ---------- Cảnh sân trường ----------
/** Ngôi trường mái ngói đỏ. Trả về nhóm có sẵn kim đồng hồ, lá cờ và cửa sổ sáng đèn ban đêm. */
export function makeSchool(name, night) {
  const root = new T.Group(); const d = D(); const W = C.vang, WD = '#f2a51a';
  d.add(g.box(4.5, 1.7, 1.3, 0.1), W, { at: [0, 0.85, 0], shade: WD, ord: 0 }).add(g.box(1.35, 2.3, 1.55, 0.1), '#ffd24a', { at: [0, 1.15, 0.06], shade: WD, ord: 0.1 }).add(g.box(4.7, 0.16, 1.5, 0.07), C.nep, { at: [0, 0.08, 0.02], ord: 0 });
  // Mái ngói: những sợi bột đỏ nằm sát nhau.
  for (let i = 0; i < 6; i++) { const u = i / 5; [-1, 1].forEach((q) => d.add(g.cap(0.13, 1.5, 9), i % 2 ? C.do : '#d62a26', { at: [q * 1.52, 1.76 + u * 0.46, 0.74 - u * 0.68], rot: [0, 0, PI / 2], ord: 0.35 + u * 0.1, lump: 0.008 })); }
  [-1, 1].forEach((q) => d.add(g.cap(0.15, 1.02, 10), C.do, { at: [q * 0.42, 2.52, 0.42], rot: [0, 0, q * 0.84], s: [1, 1, 4.4], ord: 0.5, lump: 0.006 })); d.ball(0.13, C.vang, { at: [0, 2.98, 0.6], ord: 0.6 });
  [-1.86, -1.1, 1.1, 1.86].forEach((x) => [0.46, 1.16].forEach((y) => { d.add(g.box(0.4, 0.42, 0.1, 0.06), C.ngocDam, { at: [x, y, 0.64], ord: 0.6 }); if (!night) d.add(g.box(0.29, 0.31, 0.1, 0.05), '#c9f0ff', { at: [x, y, 0.67], ord: 0.65 }); d.rope([[x, y + 0.14, 0.73], [x, y - 0.14, 0.73]], 0.02, C.nep, { ord: 0.7, lump: 0, seg: 4, side: 5 }); }));
  d.add(g.box(0.62, 0.92, 0.14, 0.2), C.ngoc, { at: [0, 0.48, 0.82], ord: 0.6 }).rope([[0, 0.88, 0.91], [0, 0.08, 0.91]], 0.025, C.nep, { lump: 0, ord: 0.7 }); d.add(g.box(1.16, 0.38, 0.12, 0.08), C.doDam, { at: [0, 1.28, 0.86], ord: 0.7 }); if (canWrite(name)) write(d, name, { at: [0, 1.28, 0.95], k: Math.min(0.17, 0.5 / String(name).length), color: C.nep, t: 0.2, ord: 0.85 });
  d.add(g.disc(0.33, 0.14, 26), C.nep, { at: [0, 1.9, 0.86], rot: [PI / 2, 0, 0], ord: 0.7 }).add(g.ring(0.32, 0.055, 26), C.doDam, { at: [0, 1.9, 0.91], ord: 0.75 }); d.add(g.cone(0.045, 0.055, 3.3, 8), C.nep, { at: [-2.75, 1.6, 0.5], ord: 0.4, lump: 0 }).ball(0.1, C.vang, { at: [-2.75, 3.3, 0.5], ord: 0.5 });
  const m = d.mesh(); root.add(m); const all = [m];
  const flag = new T.Group(); flag.position.set(-2.71, 2.84, 0.5); const fm = D().add(g.box(1.02, 0.68, 0.06, 0.03), '#e1241f', { at: [0.53, 0, 0], lump: 0.03 }).add(g.puff(starShape(0.21, 0.085), 0.03, 0.02), '#ffdf2b', { at: [0.53, 0, 0.05], lump: 0 }).mesh(); flag.add(fm); root.add(flag); all.push(fm);
  const hand = (len, r) => { const h = new T.Group(); h.position.set(0, 1.9, 0.97); const x = D().rope([[0, -0.03, 0], [0, len, 0]], r, C.muc, { lump: 0, seg: 6 }).mesh({ shadow: false }); h.add(x); root.add(h); all.push(x); return h; }; const hh = hand(0.15, 0.03), mm = hand(0.23, 0.022);
  if (night) { const w = D(); [-1.86, -1.1, 1.1, 1.86].forEach((x) => [0.46, 1.16].forEach((y) => w.add(g.box(0.31, 0.33, 0.1, 0.05), '#ffe88a', { at: [x, y, 0.67], lump: 0 }))); const wm = w.mesh({ shadow: false, glow: 1.1 }); root.add(wm); all.push(wm); }
  root.userData = { flag, meshes: all, nan: (k) => all.forEach((x) => x.nan(k)), clock(t = new Date()) { hh.rotation.z = -((t.getHours() % 12) + t.getMinutes() / 60) * (PI / 6); mm.rotation.z = -t.getMinutes() * (PI / 30); } }; root.userData.clock(); return root;
}
/** Cây phượng: tán là những viên bột xanh, mỗi bông hoa năm cánh đỏ. bloom 0–1: tỉ lệ hoa đã nở. */
export function treeDough(bloom) {
  const d = D(); const B = [[0, 2.62, 0, 0.78], [-0.78, 2.4, 0.12, 0.6], [0.8, 2.44, 0.05, 0.62], [-0.36, 3.02, -0.12, 0.6], [0.42, 3.06, 0, 0.6], [-1.28, 2.16, 0, 0.42], [1.32, 2.2, 0.05, 0.44], [0.06, 2.4, 0.56, 0.56], [-0.5, 2.6, -0.5, 0.55], [0.56, 2.6, -0.5, 0.55]];
  d.rope([[0.06, 0, 0], [-0.04, 0.7, 0.02], [0.08, 1.4, 0], [0, 2.3, 0]], 0.2, C.nau, { taper: (u) => 1.35 - 0.6 * u, ord: 0 }).rope([[0, 1.2, 0], [-0.44, 1.72, 0.08], [-0.86, 2.2, 0.1]], 0.12, C.nau, { ord: 0.1 }).rope([[0.05, 1.32, 0], [0.5, 1.8, 0], [0.92, 2.24, 0]], 0.12, C.nauDam, { ord: 0.1 });
  B.forEach(([x, y, z, r], i) => d.ball(r, i % 3 ? C.xanhLa : '#35b85c', { at: [x, y, z], s: [1.12, 0.8, 1], shade: C.laDam, lump: 0.045, d: 18, ord: 0.2 + i * 0.03 }));
  const n = Math.round(4 + 38 * Math.min(1, Math.max(0, bloom))); let k = 0, a = 1.2;
  while (k < n) { a += 2.399963; const [x, y, z, r] = B[(k * 7) % B.length]; const u = 0.02 + ((k * 0.618) % 1) * 0.86; const s = Math.sqrt(1 - u * u); const nx = Math.cos(a) * s, nz = Math.abs(Math.sin(a) * s) * (k % 5 ? 1 : -1), ny = u; const cx = x + nx * r * 1.12, cy = y + ny * r * 0.8, cz = z + nz * r; const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(nx, ny, nz).normalize()); const o = 0.55 + (k / n) * 0.45;
    for (let i = 0; i < 5; i++) { const t = (i / 5) * PI * 2 + k; const v = new T.Vector3(Math.cos(t) * 0.09, Math.sin(t) * 0.09, 0.03).applyQuaternion(q); d.add(g.ball(0.075, 7), i % 2 ? '#ff4a30' : C.do, { at: [cx + v.x, cy + v.y, cz + v.z], lump: 0, ord: o }); } const v = new T.Vector3(0, 0, 0.07).applyQuaternion(q); d.add(g.ball(0.045, 6), C.vang, { at: [cx + v.x, cy + v.y, cz + v.z], lump: 0, ord: o }); k++; }
  return d;
}
/** Bãi cỏ, lối đi, bụi hoa và vành mẹt tre. */
export function groundDough() {
  const d = D(); d.add(g.disc(4.42, 0.42, 64), '#43bf5f', { at: [0, 0.1, 0], lump: 0.02, ord: 0 }); d.rope([[0.7, 0.3, -0.6], [0.3, 0.3, 0.4], [0.9, 0.3, 1.6], [0.3, 0.3, 2.9], [0.1, 0.3, 4.15]], 0.36, '#ffe3ae', { ord: 0.2, side: 10, seg: 40 });
  for (let i = 0; i < 26; i++) { const a = i * 2.399963, r = 3.5 + ((i * 0.37) % 1) * 0.7; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 0 && Math.abs(x - 0.2) < 0.8) continue; if (i % 3) [-0.09, 0, 0.09].forEach((q, j) => d.add(g.cone(0.004, 0.05, 0.24 + (j % 2) * 0.1, 6), C.laNon, { at: [x + q, 0.4, z], rot: [0, 0, -q * 3], lump: 0, ord: 0.4 + (i / 26) * 0.4 })); else { const c = [C.hong, C.vang, C.trang, C.cam][i % 4]; for (let j = 0; j < 5; j++) d.add(g.ball(0.06, 7), c, { at: [x + Math.cos(j * 1.256) * 0.08, 0.42, z + Math.sin(j * 1.256) * 0.08], lump: 0, ord: 0.5 + (i / 26) * 0.4 }); d.add(g.ball(0.05, 7), c === C.vang ? C.cam : C.vang, { at: [x, 0.45, z], lump: 0, ord: 0.9 }); } }
  return d;
}
export const rimDough = () => D().twist(arc(4.86, 0, PI * 2, 40).slice(0, -1).map(([x, z]) => [x, 0.1, z]), 0.27, [C.tre, '#d79a43', C.treDam], { turns: 34, closed: true, seg: 204 });
/** Chuồn chuồn tre bay quanh sân. */
export function dragonflyParts() { const body = D().rope([[0, 0, 0.5], [0, 0.04, 0.1], [0, 0, -0.7]], 0.1, C.do, { taper: (u) => 1.1 - 0.75 * u }).ball(0.15, C.vang, { at: [0, 0.02, 0.56] }); [-1, 1].forEach((q) => body.ball(0.08, C.xanhDam, { at: [q * 0.11, 0.08, 0.62] })); const wing = () => D().ball(0.3, '#c4f1ff', { at: [0.42, 0, 0], s: [1.4, 0.08, 0.42] }).ball(0.28, '#e0f9ff', { at: [0.38, 0, -0.26], s: [1.3, 0.08, 0.4] }); return { body, wing }; }

// Bộ "nặn bột" 3D: ghép các viên bột màu thành một hình tò he.
//  - Mỗi hình gộp thành một khối duy nhất (một lần vẽ) nên nhẹ cho điện thoại.
//  - Bề mặt hơi gồ như nặn tay, cạnh ánh lên như bột nếp còn ẩm.
//  - Mỗi viên bột nhớ tâm của mình: khi mở trang, viên tròn hiện ra rồi được nặn thành hình (biến uN chạy 0 → 1).
import * as T from '../vendor/three.min.js';

/** Màu bột tò he: bảy màu phẩm truyền thống và vài màu trộn. */
export const C = {
  do: '#ea2f2a', doDam: '#b81c22', cam: '#ff7a1f', vang: '#ffc414', vangDam: '#ee9a00', xanhLa: '#27a94f', laNon: '#7fd04a', laDam: '#127a3a',
  xanh: '#1f8cf0', xanhDam: '#1257b8', troi: '#7fd0ff', ngoc: '#10b9a6', ngocDam: '#0a7f78', tim: '#8a5cf6', timDam: '#5a2fd0', hong: '#ff6fae', hongNhat: '#ffb3d2',
  nep: '#fff4e0', trang: '#ffffff', muc: '#21134f', tre: '#e3b260', treDam: '#b97f33', nau: '#8a4a22', nauDam: '#5f2f16', xam: '#a9b0cf', xamDam: '#6b7299'
};
const V = (a) => new T.Vector3(a[0], a[1], a[2]);

// ---------- Các viên bột cơ bản (trả về BufferGeometry) ----------
export const g = {
  ball: (r = 1, d = 20) => new T.SphereGeometry(r, d, Math.max(5, Math.round(d * 0.7))),
  cap: (r, len, d = 14) => new T.CapsuleGeometry(r, len, 4, d),
  box: (w, h, d, r = 0.08) => new T.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)),
  disc: (r, h = 0.2, d = 32) => { // đĩa tròn, mép vê tròn
    const e = h / 2; const p = [new T.Vector2(0, -e)]; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI; p.push(new T.Vector2(r - e + Math.cos(a) * e, Math.sin(a) * e)); } p.push(new T.Vector2(0, e));
    return new T.LatheGeometry(p, d);
  },
  cone: (r1, r2, h, d = 20) => new T.CylinderGeometry(r1, r2, h, d),
  ring: (r, t, d = 36, arc = Math.PI * 2) => new T.TorusGeometry(r, t, 10, d, arc),
  /** Sợi bột vê: pts là các điểm; taper(u) là tỉ lệ độ to dọc sợi. */
  rope(pts, r, { seg = 0, side = 8, closed = false, taper = null } = {}) {
    const curve = new T.CatmullRomCurve3(pts.map(V), closed); const n = seg || Math.max(8, pts.length * 5);
    const geo = new T.TubeGeometry(curve, n, r, side, closed); const pos = geo.attributes.position; const c = new T.Vector3(), p = new T.Vector3();
    for (let i = 0; i <= n; i++) {
      const u = i / n; curve.getPointAt(closed ? u % 1 : u, c);
      let k = taper ? taper(u) : 1; if (!closed) { const e = Math.min(u, 1 - u) * n; if (e < 1) k *= 0.02; else if (e < 2) k *= 0.82; } // hai đầu vê tròn
      if (k !== 1) for (let j = 0; j <= side; j++) { const id = i * (side + 1) + j; p.fromBufferAttribute(pos, id).sub(c).multiplyScalar(k).add(c); pos.setXYZ(id, p.x, p.y, p.z); }
    }
    return geo;
  },
  /** Khối dày cắt theo hình phẳng, cạnh vê tròn. */
  puff(shape, depth = 0.2, bevel = 0.07, seg = 10) {
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel * 0.4, bevelSegments: 3, curveSegments: seg });
    geo.translate(0, 0, -depth / 2); return geo;
  }
};
export const poly = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
export function starShape(R, r = R * 0.5, n = 5) { const p = []; for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + (i * Math.PI) / n; const k = i % 2 ? r : R; p.push([Math.cos(a) * k, Math.sin(a) * k]); } return poly(p); }
export function heartShape(k = 1) {
  const s = new T.Shape(); s.moveTo(0, -0.95 * k); s.bezierCurveTo(-0.35 * k, -0.6 * k, -1.05 * k, -0.2 * k, -1.02 * k, 0.32 * k); s.bezierCurveTo(-1 * k, 0.86 * k, -0.3 * k, 1 * k, 0, 0.48 * k); s.bezierCurveTo(0.3 * k, 1 * k, 1 * k, 0.86 * k, 1.02 * k, 0.32 * k); s.bezierCurveTo(1.05 * k, -0.2 * k, 0.35 * k, -0.6 * k, 0, -0.95 * k); return s;
}
/** Điểm của một cuộn xoắn ốc (kiểu cuộn bột đặc trưng của tò he). */
export function spiral(r0, r1, turns, { z = 0, start = 0, n = 0, flat = 1 } = {}) {
  const k = n || Math.round(turns * 12); return Array.from({ length: k + 1 }, (_, i) => { const u = i / k; const a = start + u * turns * Math.PI * 2; const r = r0 + (r1 - r0) * u; return [Math.cos(a) * r, Math.sin(a) * r * flat, z]; });
}

// ---------- Ghép viên bột ----------
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S3 = new T.Vector3(), P3 = new T.Vector3(), N3 = new T.Vector3(), G3 = new T.Vector3(), NM = new T.Matrix4();
const WAVES = [[2.1, 3.3, 1.7], [-3.1, 1.9, 2.6], [4.7, -2.8, 3.9], [1.2, 5.1, -4.4]];

export class Dough {
  constructor() { this.parts = []; this.n = 0; }
  /** at: vị trí, rot: góc xoay, s: tỉ lệ (số hoặc [x,y,z]), lump: độ gồ, ord: thứ tự nặn 0–1 */
  add(geo, color, { at = [0, 0, 0], rot = [0, 0, 0], s = 1, lump = 0.018, ord = null, shade = null } = {}) {
    Q.setFromEuler(E.set(rot[0], rot[1], rot[2])); S3.set(...(Array.isArray(s) ? s : [s, s, s])); M.compose(P3.set(at[0], at[1], at[2]), Q, S3);
    this.parts.push({ geo, color: new T.Color(color), m: M.clone(), lump, ord, shade: shade && new T.Color(shade) }); return this;
  }
  // Viên nhỏ, sợi mảnh thì vết nặn cũng phải nhỏ theo, nếu không mắt và miệng sẽ méo.
  ball(r, color, o = {}) { return this.add(g.ball(r, o.d), color, { ...o, lump: Math.min(o.lump ?? 0.018, r * 0.09) }); }
  rope(pts, r, color, o = {}) { return this.add(g.rope(pts, r, o), color, { ...o, lump: Math.min(o.lump ?? 0.018, r * 0.09) }); }
  /** Hai (hay ba) sợi bột màu xoắn vào nhau. */
  twist(pts, r, colors, { turns = 6, seg = 0, closed = false, ...o } = {}) {
    const curve = new T.CatmullRomCurve3(pts.map(V), closed); const n = seg || Math.round(turns * 7); const f = curve.computeFrenetFrames(n, closed); const off = r * 0.62;
    colors.forEach((c, k) => {
      const p = []; for (let i = 0; i < n + (closed ? 0 : 1); i++) { const u = i / n; const a = (k / colors.length + u * turns) * Math.PI * 2; const q = curve.getPointAt(u); const x = Math.cos(a) * off, y = Math.sin(a) * off; p.push([q.x + f.normals[i].x * x + f.binormals[i].x * y, q.y + f.normals[i].y * x + f.binormals[i].y * y, q.z + f.normals[i].z * x + f.binormals[i].z * y]); }
      this.add(g.rope(p, r * 0.6, { seg: Math.round(n * 1.5), side: 6, closed }), c, { lump: 0, ...o });
    }); return this;
  }
  /** Ghép hình khác vào hình này. */
  put(other, { at = [0, 0, 0], rot = [0, 0, 0], s = 1, ord = null } = {}) {
    Q.setFromEuler(E.set(rot[0], rot[1], rot[2])); S3.set(...(Array.isArray(s) ? s : [s, s, s])); const m = new T.Matrix4().compose(new T.Vector3(...at), Q.clone(), S3.clone());
    other.parts.forEach((p) => this.parts.push({ ...p, m: m.clone().multiply(p.m), ord: ord ?? p.ord })); return this;
  }
  build() {
    let nv = 0, ni = 0; this.parts.forEach((p) => { nv += p.geo.attributes.position.count; ni += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; });
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), lump = new Float32Array(nv * 4), ord = new Float32Array(nv); const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, q = 0;
    const count = this.parts.length;
    this.parts.forEach((p, k) => {
      const a = p.geo.attributes.position, b = p.geo.attributes.normal; const start = v; const c = new T.Vector3(); NM.copy(p.m).invert().transpose();
      for (let i = 0; i < a.count; i++, v++) {
        P3.fromBufferAttribute(a, i).applyMatrix4(p.m); N3.fromBufferAttribute(b, i).transformDirection(NM);
        if (p.lump) { // gồ nhẹ theo sóng, pháp tuyến nghiêng theo để ánh sáng bắt vào vết nặn
          let f = 0; G3.set(0, 0, 0); for (const [x, y, z] of WAVES) { const t = P3.x * x + P3.y * y + P3.z * z + k * 1.7; f += Math.sin(t); const d = Math.cos(t); G3.x += d * x; G3.y += d * y; G3.z += d * z; }
          const amp = p.lump; P3.addScaledVector(N3, f * amp * 0.5); const gn = G3.dot(N3); G3.addScaledVector(N3, -gn); N3.addScaledVector(G3, -amp * 1.25).normalize();
        }
        pos.set([P3.x, P3.y, P3.z], v * 3); nor.set([N3.x, N3.y, N3.z], v * 3); c.add(P3);
      }
      c.divideScalar(a.count); let r = 0; for (let i = start; i < v; i++) { P3.fromArray(pos, i * 3); r += P3.distanceTo(c); } r = Math.min(0.62, (r / a.count) * 0.72);
      const o = p.ord ?? (count > 1 ? k / (count - 1) : 0); let lo = Infinity, hi = -Infinity; if (p.shade) for (let i = start; i < v; i++) { lo = Math.min(lo, pos[i * 3 + 1]); hi = Math.max(hi, pos[i * 3 + 1]); }
      for (let i = start; i < v; i++) { const w = p.shade ? (pos[i * 3 + 1] - lo) / (hi - lo || 1) : 1; const s = p.shade; col.set(s ? [s.r + (p.color.r - s.r) * w, s.g + (p.color.g - s.g) * w, s.b + (p.color.b - s.b) * w] : [p.color.r, p.color.g, p.color.b], i * 3); lump.set([c.x, c.y, c.z, r], i * 4); ord[i] = o; }
      const flip = p.m.determinant() < 0; const ix = p.geo.index; const m = ix ? ix.count : a.count;
      for (let i = 0; i < m; i += 3) { const [x, y, z] = ix ? [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)] : [i, i + 1, i + 2]; idx[q++] = start + x; idx[q++] = start + (flip ? z : y); idx[q++] = start + (flip ? y : z); }
    });
    const out = new T.BufferGeometry(); const at = (n, arr, s) => out.setAttribute(n, new T.BufferAttribute(arr, s)); at('position', pos, 3); at('normal', nor, 3); at('color', col, 3); at('aLump', lump, 4); at('aOrd', ord, 1); out.setIndex(new T.BufferAttribute(idx, 1)); out.computeBoundingSphere();
    new Set(this.parts.map((p) => p.geo)).forEach((x) => x.dispose()); this.parts = []; return out;
  }
  /** Khối bột hoàn chỉnh. mesh.nan(0…1): mức độ đã nặn xong. */
  mesh({ rough = 0.46, shadow = true, glow = 0 } = {}) {
    const mat = doughMaterial(rough, glow); const m = new T.Mesh(this.build(), mat); m.castShadow = shadow; m.receiveShadow = shadow;
    if (shadow) m.customDepthMaterial = depthMaterial(mat.userData.u);
    m.nan = (k) => { mat.userData.u.uN.value = k; }; return m;
  }
}

// ---------- Chất bột ----------
const HEAD = 'attribute vec4 aLump; attribute float aOrd; uniform float uN;\nfloat nanK() { return clamp((uN - aOrd * .6) / .4, 0., 1.); }\nfloat nanE(float k) { float x = clamp((k - .3) / .7, 0., 1.) - 1.; return 1. + 2.4 * x * x * x + 1.4 * x * x; }\n';
const POS = '#include <begin_vertex>\nif (uN < 1.) { float k = nanK(); vec3 d = normalize(position - aLump.xyz + vec3(1e-4)); transformed = mix(aLump.xyz + d * aLump.w * smoothstep(0., .38, k), position, nanE(k)); if (k <= 0.) transformed = aLump.xyz; }';
const NOR = '#include <beginnormal_vertex>\nif (uN < 1.) { float k = nanK(); objectNormal = normalize(mix(normalize(position - aLump.xyz + vec3(1e-4)), objectNormal, clamp(nanE(k), 0., 1.))); }';
function doughMaterial(rough, glow) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, envMapIntensity: 1 }); const u = m.userData.u = { uN: { value: 1 }, uGlow: { value: glow } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', POS).replace('#include <beginnormal_vertex>', NOR);
    // Rìa hơi trong và ấm như bột nếp có ánh sáng xuyên qua.
    s.fragmentShader = 'uniform float uGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat rim = pow(1. - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.6); totalEmissiveRadiance += diffuseColor.rgb * (rim * .42 + .05 + uGlow);');
  };
  m.customProgramCacheKey = () => 'bot-to-he'; return m;
}
function depthMaterial(u) {
  const m = new T.MeshDepthMaterial(); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', POS); }; m.customProgramCacheKey = () => 'bong-to-he'; return m;
}
export { T };

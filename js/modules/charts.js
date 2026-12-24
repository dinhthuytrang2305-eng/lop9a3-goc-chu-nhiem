// Biểu đồ SVG thuần (không thư viện ngoài): cột, đường, cột chồng, radar.
// Quy ước: cột ≤ 24px, bo 4px ở đầu dữ liệu, đường 2px, lưới mảnh; ≥ 2 chuỗi luôn có chú thích;
// mọi biểu đồ có tooltip (rê chuột/chạm) và bảng số liệu đi kèm.
import { html, raw, esc } from './ui.js';

export const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)', 'var(--series-5)', 'var(--series-6)'];
export const MOOD_COLORS = { 5: 'var(--mood-5)', 4: 'var(--mood-4)', 3: 'var(--mood-3)', 2: 'var(--mood-2)', 1: 'var(--mood-1)' };

const fmt = (v, unit = '') => (v == null || Number.isNaN(v) ? '–' : `${Math.round(v * 10) / 10}${unit}`.replace('-', '−'));
const W = () => (window.innerWidth < 600 ? 360 : 560);

// ---------- Vẽ lại theo bề rộng thật của khung (chữ luôn đúng cỡ, không bị phóng/thu) ----------
const pending = new Map(); let seq = 0;
function responsive(opts, svgFn) {
  const id = `c${++seq}`;
  if (opts.width == null) pending.set(id, { opts, svgFn });
  return raw(`<div class="chart-box" data-cid="${id}">${svgFn(opts)}</div>`);
}
function fit(box) {
  const spec = box._spec;
  if (!spec) return;
  if (!box.isConnected) { ro?.unobserve(box); return; }
  const w = Math.round(box.clientWidth);
  if (!w || Math.abs(w - (box._w || 0)) < 6) return;
  box._w = w;
  box.innerHTML = spec.svgFn({ ...spec.opts, width: Math.max(260, w) });
}
const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver((entries) => entries.forEach((e) => fit(e.target))) : null;
if (typeof MutationObserver !== 'undefined') {
  new MutationObserver((muts) => {
    for (const m of muts) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      const boxes = n.matches?.('.chart-box[data-cid]') ? [n] : n.querySelectorAll?.('.chart-box[data-cid]') || [];
      for (const b of boxes) {
        const spec = pending.get(b.dataset.cid);
        if (!spec || b._spec) continue;
        pending.delete(b.dataset.cid); b._spec = spec;
        if (ro) ro.observe(b); else fit(b);
      }
    }
    if (pending.size > 200) pending.clear();
  }).observe(document.documentElement, { childList: true, subtree: true });
}

function niceScale(min, max, ticks = 4) {
  if (min === max) { max = min + 1; }
  const span = max - min;
  const step0 = span / ticks;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) || step0;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const out = [];
  for (let v = lo; v <= hi + step / 2; v += step) out.push(Math.round(v * 100) / 100);
  return { lo, hi, ticks: out };
}
function roundedBar(x, y0, y1, w, r = 4) {
  // y0: đường gốc, y1: đầu dữ liệu. Bo góc ở đầu dữ liệu, vuông ở gốc.
  const h = Math.abs(y1 - y0);
  r = Math.min(r, h, w / 2);
  if (y1 <= y0) return `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 + r}V${y0}Z`;
  return `M${x},${y0}V${y1 - r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 - r}V${y0}Z`;
}

export function legend(series) {
  if (!series || series.length < 2) return '';
  return html`<div class="legend">${series.map((s, i) => html`<span><i style="background:${s.color || SERIES[i]}"></i>${s.name}</span>`)}</div>`;
}
/** Bảng số liệu (thay thế cho người không xem được màu / khi in). */
export function dataTable(labels, series, unit = '', title = 'Xem bảng số liệu') {
  return html`<details class="data-table"><summary>${title}</summary><div class="table-wrap"><table class="table">
    <thead><tr><th></th>${series.map((s) => html`<th class="num">${s.name}</th>`)}</tr></thead>
    <tbody>${labels.map((l, i) => html`<tr><td>${l}</td>${series.map((s) => html`<td class="num">${fmt(s.values[i], unit)}</td>`)}</tr>`)}</tbody>
  </table></div></details>`;
}

/** Biểu đồ cột (1 hoặc nhiều chuỗi, cho phép giá trị âm). */
export function barChart(opts) {
  const { labels, series, unit = '', table = true } = opts;
  return html`${responsive(opts, barSvg)}${legend(series)}${table ? dataTable(labels, series, unit) : ''}`;
}
function barSvg({ labels, series, height = 220, unit = '', showValues = true, ref = null, width = W() }) {
  const m = { l: 34, r: 8, t: 16, b: 34 };
  const vals = series.flatMap((s) => s.values.filter((v) => v != null));
  const sc = niceScale(Math.min(0, ...vals, ref?.value ?? 0), Math.max(0, ...vals, ref?.value ?? 0));
  const iw = width - m.l - m.r; const ih = height - m.t - m.b;
  const y = (v) => m.t + ih - ((v - sc.lo) / (sc.hi - sc.lo)) * ih;
  const band = iw / Math.max(1, labels.length);
  const gw = Math.min(band * 0.7, 24 * series.length + 2 * (series.length - 1));
  const bw = Math.min(24, (gw - 2 * (series.length - 1)) / series.length);
  let out = '';
  for (const t of sc.ticks) out += `<line class="c-grid" x1="${m.l}" x2="${width - m.r}" y1="${y(t)}" y2="${y(t)}"/><text x="${m.l - 6}" y="${y(t) + 4}" text-anchor="end">${esc(fmt(t))}</text>`;
  const step = labels.length > 12 ? Math.ceil(labels.length / 8) : 1;
  labels.forEach((lab, i) => {
    const cx = m.l + band * i + band / 2;
    const totalW = bw * series.length + 2 * (series.length - 1);
    series.forEach((s, j) => {
      const v = s.values[i];
      if (v == null) return;
      const x = cx - totalW / 2 + j * (bw + 2);
      const tip = `${lab}${series.length > 1 ? ' · ' + s.name : ''}: ${fmt(v, unit)}`;
      out += `<rect class="c-hit" x="${cx - band / 2}" y="${m.t}" width="${band}" height="${ih}" data-tip="${esc(tip)}"/>`;
      if (v !== 0) out += `<path class="c-mark" d="${roundedBar(x, y(0), y(v), bw)}" fill="${s.color || SERIES[j]}" data-tip="${esc(tip)}"/>`;
      if (showValues && series.length === 1) out += `<text class="c-label" x="${x + bw / 2}" y="${v >= 0 ? y(v) - 5 : y(v) + 13}" text-anchor="middle">${esc(fmt(v, unit))}</text>`;
    });
    if (i % step === 0) out += `<text x="${cx}" y="${height - m.b + 16}" text-anchor="middle">${esc(lab)}</text>`;
  });
  out += `<line class="c-axis" x1="${m.l}" x2="${width - m.r}" y1="${y(0)}" y2="${y(0)}"/>`;
  if (ref) out += `<line class="c-ref" x1="${m.l}" x2="${width - m.r}" y1="${y(ref.value)}" y2="${y(ref.value)}"/><text x="${width - m.r}" y="${y(ref.value) - 5}" text-anchor="end">${esc(`${ref.label}: ${fmt(ref.value, unit)}`)}</text>`;
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Biểu đồ cột">${out}</svg>`;
}

/** Biểu đồ đường (nhiều chuỗi), nhãn giá trị ở cuối đường. */
export function lineChart(opts) {
  const { labels, series, unit = '', table = true } = opts;
  return html`${responsive(opts, lineSvg)}${legend(series)}${table ? dataTable(labels, series, unit) : ''}`;
}
function lineSvg({ labels, series, height = 230, unit = '', yMin = null, yMax = null, width = W(), endLabels = true }) {
  const m = { l: 34, r: endLabels ? 74 : 12, t: 14, b: 34 };
  const vals = series.flatMap((s) => s.values.filter((v) => v != null));
  if (!vals.length) vals.push(0);
  const sc = niceScale(yMin ?? Math.min(0, ...vals), yMax ?? Math.max(...vals));
  const iw = width - m.l - m.r; const ih = height - m.t - m.b;
  const x = (i) => m.l + (labels.length < 2 ? iw / 2 : (i / (labels.length - 1)) * iw);
  const y = (v) => m.t + ih - ((v - sc.lo) / (sc.hi - sc.lo)) * ih;
  let out = '';
  for (const t of sc.ticks) out += `<line class="c-grid" x1="${m.l}" x2="${m.l + iw}" y1="${y(t)}" y2="${y(t)}"/><text x="${m.l - 6}" y="${y(t) + 4}" text-anchor="end">${esc(fmt(t))}</text>`;
  const step = labels.length > 10 ? Math.ceil(labels.length / 7) : 1;
  labels.forEach((l, i) => { if (i % step === 0 || i === labels.length - 1) out += `<text x="${x(i)}" y="${height - m.b + 16}" text-anchor="middle">${esc(l)}</text>`; });
  const ends = [];
  series.forEach((s, j) => {
    const color = s.color || SERIES[j];
    let d = ''; let pen = false;
    s.values.forEach((v, i) => {
      if (v == null) { pen = false; return; }
      d += `${pen ? 'L' : 'M'}${x(i)},${y(v)}`; pen = true;
    });
    out += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    s.values.forEach((v, i) => {
      if (v == null) return;
      out += `<circle cx="${x(i)}" cy="${y(v)}" r="10" class="c-hit" data-tip="${esc(`${labels[i]}${series.length > 1 ? ' · ' + s.name : ''}: ${fmt(v, unit)}`)}"/>`;
    });
    const li = s.values.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0).pop();
    if (li != null && li >= 0) {
      out += `<circle cx="${x(li)}" cy="${y(s.values[li])}" r="4" fill="${color}" stroke="var(--surface)" stroke-width="2"/>`;
      ends.push({ y: y(s.values[li]), x: x(li), text: `${series.length > 1 ? s.name + ' ' : ''}${fmt(s.values[li], unit)}`, color });
    }
  });
  if (endLabels && series.length <= 4) {
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].ly = (ends[i - 1].ly ?? ends[i - 1].y) + 13;
    for (const e of ends) {
      const ly = e.ly ?? e.y;
      if (ly !== e.y) out += `<line x1="${e.x + 5}" y1="${e.y}" x2="${m.l + iw + 4}" y2="${ly}" stroke="var(--chart-axis)" stroke-width="1"/>`;
      out += `<text class="c-label" x="${m.l + iw + 6}" y="${ly + 4}">${esc(e.text)}</text>`;
    }
  }
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Biểu đồ đường">${out}</svg>`;
}

/** Cột chồng 100% hoặc theo số lượng (dùng cho biểu đồ cảm xúc lớp). */
export function stackedBar(opts) {
  const { labels, series, unit = '', table = true } = opts;
  return html`${responsive(opts, stackSvg)}${legend(series)}${table ? dataTable(labels, series, unit) : ''}`;
}
function stackSvg({ labels, series, height = 220, width = W(), unit = '' }) {
  const m = { l: 30, r: 8, t: 12, b: 34 };
  const totals = labels.map((_, i) => series.reduce((s, se) => s + (se.values[i] || 0), 0));
  const sc = niceScale(0, Math.max(1, ...totals));
  const iw = width - m.l - m.r; const ih = height - m.t - m.b;
  const y = (v) => m.t + ih - (v / sc.hi) * ih;
  const band = iw / Math.max(1, labels.length);
  const bw = Math.min(24, band * 0.6);
  let out = '';
  for (const t of sc.ticks) out += `<line class="c-grid" x1="${m.l}" x2="${width - m.r}" y1="${y(t)}" y2="${y(t)}"/><text x="${m.l - 6}" y="${y(t) + 4}" text-anchor="end">${t}</text>`;
  labels.forEach((lab, i) => {
    const cx = m.l + band * i + band / 2; const x = cx - bw / 2;
    let acc = 0;
    const segs = series.map((s, j) => ({ v: s.values[i] || 0, s, j })).filter((g) => g.v > 0);
    segs.forEach((g, k) => {
      const yTop = y(acc + g.v); const yBot = y(acc) - (k > 0 ? 2 : 0);
      const isTop = k === segs.length - 1;
      const tip = `${lab} · ${g.s.name}: ${g.v}${unit}`;
      if (yBot - yTop > 0.5) out += isTop
        ? `<path d="${roundedBar(x, yBot, yTop, bw)}" fill="${g.s.color}" data-tip="${esc(tip)}"/>`
        : `<rect x="${x}" y="${yTop}" width="${bw}" height="${yBot - yTop}" fill="${g.s.color}" data-tip="${esc(tip)}"/>`;
      acc += g.v;
    });
    // Cột hẹp: tách "T2 21/12" thành hai dòng để nhãn không đè lên nhau.
    const parts = band < 58 ? String(lab).split(' ') : [lab];
    parts.slice(0, 2).forEach((p, k) => { out += `<text x="${cx}" y="${height - m.b + 15 + k * 13}" text-anchor="middle">${esc(p)}</text>`; });
  });
  out += `<line class="c-axis" x1="${m.l}" x2="${width - m.r}" y1="${y(0)}" y2="${y(0)}"/>`;
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Biểu đồ cột chồng">${out}</svg>`;
}

/** Biểu đồ radar (một chuỗi) – dùng cho kết quả Holland RIASEC. */
export function radarChart({ axes, max, size = 300, color = 'var(--series-1)', table = true, unit = '' }) {
  const c = size / 2; const r = size / 2 - 54; const n = axes.length;
  const pt = (i, v) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [c + Math.cos(a) * r * (v / max), c + Math.sin(a) * r * (v / max)];
  };
  let out = '';
  for (const lv of [0.25, 0.5, 0.75, 1]) out += `<polygon class="c-grid" fill="none" points="${axes.map((_, i) => pt(i, max * lv).join(',')).join(' ')}"/>`;
  axes.forEach((a, i) => {
    const [x, y] = pt(i, max);
    out += `<line class="c-grid" x1="${c}" y1="${c}" x2="${x}" y2="${y}"/>`;
    const [lx, ly] = pt(i, max * 1.2);
    const anchor = Math.abs(lx - c) < 8 ? 'middle' : lx > c ? 'start' : 'end';
    out += `<text class="c-label" x="${lx}" y="${ly}" text-anchor="${anchor}">${esc(a.label)}</text><text x="${lx}" y="${ly + 13}" text-anchor="${anchor}">${esc(fmt(a.value, unit))}</text>`;
  });
  const poly = axes.map((a, i) => pt(i, a.value).join(',')).join(' ');
  out += `<polygon points="${poly}" fill="${color}" fill-opacity=".12" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`;
  axes.forEach((a, i) => { const [x, y] = pt(i, a.value); out += `<circle cx="${x}" cy="${y}" r="4" fill="${color}" stroke="var(--surface)" stroke-width="2" data-tip="${esc(`${a.label}: ${fmt(a.value, unit)}`)}"/>`; });
  return html`<svg class="chart" viewBox="-34 0 ${size + 68} ${size}" style="max-width:${size + 60}px;margin:auto" role="img" aria-label="Biểu đồ radar">${raw(out)}</svg>${table ? dataTable(axes.map((a) => a.label), [{ name: 'Điểm', values: axes.map((a) => a.value) }], unit) : ''}`;
}

// ---------- Tooltip dùng chung (chuột, bàn phím, chạm) ----------
let tipEl;
function showTip(target, x, y) {
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'chart-tip'; document.body.append(tipEl); }
  tipEl.textContent = target.getAttribute('data-tip');
  tipEl.hidden = false;
  const r = tipEl.getBoundingClientRect();
  tipEl.style.left = `${Math.min(window.innerWidth - r.width - 8, Math.max(8, x + 12))}px`;
  tipEl.style.top = `${Math.max(8, y - r.height - 10)}px`;
}
const hideTip = () => { if (tipEl) tipEl.hidden = true; };
document.addEventListener('pointermove', (e) => {
  const t = e.target.closest?.('.chart [data-tip]');
  if (t) showTip(t, e.clientX, e.clientY); else hideTip();
});
document.addEventListener('pointerdown', (e) => {
  const t = e.target.closest?.('.chart [data-tip]');
  if (t) showTip(t, e.clientX, e.clientY); else hideTip();
});
window.addEventListener('scroll', hideTip, { passive: true });

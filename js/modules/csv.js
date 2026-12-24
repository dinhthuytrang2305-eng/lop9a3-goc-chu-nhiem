// Đọc/ghi CSV. Xuất kèm BOM UTF-8 để Excel hiển thị đúng tiếng Việt.
export const BOM = '﻿';

const cell = (v) => {
  const s = v == null ? '' : String(v);
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** rows: mảng các mảng. Trả về chuỗi CSV có BOM. */
export function toCSV(rows) {
  return BOM + rows.map((r) => r.map(cell).join(',')).join('\r\n');
}

/** Đọc CSV (tự nhận dấu phân cách , ; hoặc tab). Trả về mảng các mảng. */
export function parseCSV(text) {
  text = String(text || '').replace(/^﻿/, '');
  const first = text.split(/\r?\n/)[0] || '';
  const delim = [',', ';', '\t'].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = []; let field = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((x) => String(x).trim() !== ''));
}

/** Đổi CSV thành mảng đối tượng theo dòng tiêu đề (so khớp không dấu, không phân biệt hoa thường). */
export function csvObjects(text, mapping) {
  const rows = parseCSV(text);
  if (!rows.length) return [];
  const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');
  const head = rows[0].map(norm);
  const idx = {};
  for (const [key, names] of Object.entries(mapping)) {
    idx[key] = head.findIndex((h) => names.map(norm).includes(h));
  }
  return rows.slice(1).map((r) => {
    const o = {};
    for (const [key, i] of Object.entries(idx)) o[key] = i >= 0 ? String(r[i] ?? '').trim() : '';
    return o;
  });
}

/** Chuyển ngày dạng dd/mm/yyyy hoặc yyyy-mm-dd về yyyy-mm-dd. */
export function toDateKey(s) {
  s = String(s || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return '';
}

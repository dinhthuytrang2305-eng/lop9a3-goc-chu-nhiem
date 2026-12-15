// 4.4 Lịch tháng: họp phụ huynh, kiểm tra, hoạt động, hạn nộp.
import { db, collection, addDoc, updateDoc, deleteDoc, where } from '../firebase.js';
import {
  html, setHTML, $, on, toast, showError, confirmDelete, formDialog, emptyState, todayKey, dateKey, parseKey, addDays,
  monthOf, fmtMonth, addMonths, fmtDate, weekdayName, WD_SHORT, pad
} from './ui.js';
import { list, ref, EVENT_TYPES } from './store.js';

export async function upcomingEvents(days = 30, type = null) {
  const t = todayKey();
  const evs = await list('events', where('date', '>=', t), where('date', '<=', addDays(t, days)));
  return evs.filter((e) => !type || e.type === type).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
}
export const eventLine = (e) => html`<div class="list-item"><span style="font-size:22px">${EVENT_TYPES[e.type]?.emoji || '📌'}</span>
  <div class="li-main"><div class="li-title">${e.title}</div><div class="li-sub">${weekdayName(e.date)}, ${fmtDate(e.date)}${e.time ? ' · ' + e.time : ''}${e.note ? ' · ' + e.note : ''}</div></div></div>`;

export async function render(ctx) {
  const { el, query, isAdmin } = ctx;
  const mk = query.get('m') || monthOf(todayKey());
  let sel = query.get('d') || (monthOf(todayKey()) === mk ? todayKey() : `${mk}-01`);
  const first = parseKey(`${mk}-01`);
  const start = addDays(`${mk}-01`, -((first.getDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  let events = await list('events', where('date', '>=', days[0]), where('date', '<=', days[41]));
  const draw = () => {
    const by = {};
    events.forEach((e) => (by[e.date] ||= []).push(e));
    Object.values(by).forEach((arr) => arr.sort((a, b) => (a.time || '').localeCompare(b.time || '')));
    const dayEvents = by[sel] || [];
    setHTML($('#calBody', el), html`
      <div class="grid">
        <div class="card span-2">
          <div class="cal">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => html`<div class="cal-h">${d}</div>`)}
          ${days.map((d) => html`<div class="cal-d ${monthOf(d) !== mk ? 'other' : ''} ${d === todayKey() ? 'today' : ''} ${d === sel ? 'sel' : ''}" data-day="${d}" role="button" tabindex="0" aria-label="${fmtDate(d)}: ${(by[d] || []).length} sự kiện">
            <span class="cal-n">${Number(d.slice(8))}</span>${(by[d] || []).slice(0, 3).map((e) => html`<span class="cal-ev">${EVENT_TYPES[e.type]?.emoji || '📌'}<span class="ev-text"> ${e.title}</span></span>`)}${(by[d] || []).length > 3 ? html`<small>+${by[d].length - 3}</small>` : ''}</div>`)}
          </div>
          <div class="legend" style="margin-top:10px">${Object.values(EVENT_TYPES).map((t) => html`<span>${t.emoji} ${t.label}</span>`)}</div>
        </div>
        <div class="card"><div class="card-head"><h3>${weekdayName(sel)}, ${fmtDate(sel)}</h3>${isAdmin ? html`<button class="btn btn-sm btn-primary" data-act="add">＋ Thêm</button>` : ''}</div>
          ${dayEvents.length ? html`<div class="list">${dayEvents.map((e) => html`<div class="list-item"><span style="font-size:22px">${EVENT_TYPES[e.type]?.emoji}</span>
            <div class="li-main"><div class="li-title">${e.title}</div><div class="li-sub">${EVENT_TYPES[e.type]?.label}${e.time ? ' · ' + e.time : ''}${e.note ? ' · ' + e.note : ''}</div></div>
            ${isAdmin ? html`<button class="icon-btn" data-edit="${e.id}" aria-label="Sửa">✏️</button><button class="icon-btn" data-del="${e.id}" aria-label="Xóa">🗑️</button>` : ''}</div>`)}</div>`
            : html`<p class="muted">Không có sự kiện.</p>`}
        </div>
      </div>`);
  };
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>🗓️ Lịch lớp</h2><p>Họp phụ huynh, kiểm tra, hoạt động và các hạn nộp.</p></div>
      <div class="week-pick"><a class="icon-btn" href="#/lich?m=${addMonths(mk, -1)}" aria-label="Tháng trước">‹</a><span>${fmtMonth(mk)}</span><a class="icon-btn" href="#/lich?m=${addMonths(mk, 1)}" aria-label="Tháng sau">›</a>
      ${mk !== monthOf(todayKey()) ? html`<a class="btn btn-sm btn-ghost" href="#/lich">Hôm nay</a>` : ''}</div></div>
    <div id="calBody"></div></div>`);
  draw();
  const pick = (t) => { sel = t.dataset.day; draw(); };
  on(el, 'click', '[data-day]', (e, t) => pick(t));
  on(el, 'keydown', '[data-day]', (e, t) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(t); } });
  if (!isAdmin) return;
  const form = (ev = {}) => formDialog({
    title: ev.id ? 'Sửa sự kiện' : 'Thêm sự kiện',
    fields: [
      { name: 'title', label: 'Tên sự kiện', value: ev.title, required: true, max: 150 },
      { name: 'date', label: 'Ngày', type: 'date', value: ev.date || sel, required: true, half: true },
      { name: 'time', label: 'Giờ', type: 'time', value: ev.time, half: true },
      { name: 'type', label: 'Loại', type: 'select', value: ev.type || 'hoat_dong', options: Object.entries(EVENT_TYPES).map(([k, v]) => [k, `${v.emoji} ${v.label}`]) },
      { name: 'note', label: 'Ghi chú', value: ev.note, max: 300, placeholder: 'Địa điểm, cần chuẩn bị gì…' }
    ]
  });
  on(el, 'click', '[data-act="add"]', async () => {
    const v = await form(); if (!v) return;
    try { const r = await addDoc(collection(db, 'events'), v); events.push({ id: r.id, ...v }); sel = v.date; draw(); toast('Đã thêm vào lịch.'); } catch (err) { showError(err); }
  });
  on(el, 'click', '[data-edit]', async (e, t) => {
    const ev = events.find((x) => x.id === t.dataset.edit);
    const v = await form(ev); if (!v) return;
    try { await updateDoc(ref('events', ev.id), v); Object.assign(ev, v); draw(); toast('Đã lưu.'); } catch (err) { showError(err); }
  });
  on(el, 'click', '[data-del]', async (e, t) => {
    if (!(await confirmDelete('sự kiện này'))) return;
    try { await deleteDoc(ref('events', t.dataset.del)); events = events.filter((x) => x.id !== t.dataset.del); draw(); toast('Đã xóa.'); } catch (err) { showError(err); }
  });
}
export { dateKey, pad, WD_SHORT };

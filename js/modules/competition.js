// 4.2 Thi đua nề nếp: tiêu chí, chấm nhanh, duyệt điểm cán sự, xếp hạng, biểu đồ tiến bộ.
import { db, doc, collection, addDoc, deleteDoc, updateDoc, writeBatch, where, serverTimestamp } from '../firebase.js';
import {
  html, setHTML, on, $, $$, modal, toast, showError, confirmDelete, formDialog, tabBar, emptyState, loadingBlock,
  todayKey, weekOf, addDays, fmtDate, fmtDM, fmtPoints, avatar, firstName, sum, groupBy, monthOf, fmtMonth, addMonths
} from './ui.js';
import {
  state, list, ref, getStudents, getCriteria, groupName, groupList, weekLabel, weekNumber, currentWeek, semesterOf, OFFICER_LABEL, OFFICER_KINDS
} from './store.js';
import { queueRecompute, recomputeAll, getBoard, getTotals, rankGroups, studentNet, medal, DEFAULT_CRITERIA } from './scoring.js';
import { barChart, lineChart, SERIES } from './charts.js';
import { burst, originOf } from './fx.js';

const isOfficer = (u) => u.role === 'student' && OFFICER_KINDS.includes(u.officer);

export async function render(ctx) {
  const { el, user, query } = ctx;
  const tabs = user.role === 'admin'
    ? [['cham', '⚡ Chấm nhanh'], ['duyet', '✅ Duyệt điểm'], ['xep-hang', '📊 Xếp hạng'], ['tieu-chi', '📋 Tiêu chí']]
    : [['xep-hang', '📊 Xếp hạng tổ'], ['cua-em', '🙋 Điểm của em'], isOfficer(user) && ['nhap', '✍️ Nhập điểm tổ']].filter(Boolean);
  const tab = tabs.some((t) => t[0] === query.get('tab')) ? query.get('tab') : tabs[0][0];
  let pendingCount = 0;
  if (user.role === 'admin') {
    try { pendingCount = (await list('scores', where('status', '==', 'pending'))).length; } catch { /* bỏ qua */ }
  }
  setHTML(el, html`<div class="page">
    <div class="page-head"><div><h2>🏆 Thi đua nề nếp</h2><p>Cùng nhau rèn nề nếp – mỗi ngày tiến bộ một chút.</p></div>
      <a class="btn btn-accent" href="#/vinh-danh">🌟 Vinh danh</a></div>
    ${tabBar(tabs.map(([id, label]) => ({ id, label, href: `#/thi-dua?tab=${id}`, badge: id === 'duyet' ? pendingCount : 0 })), tab)}
    <div id="tabBody">${loadingBlock()}</div></div>`);
  const body = $('#tabBody', el);
  if (tab === 'cham') return viewScoring(ctx, body, 'admin');
  if (tab === 'nhap') return viewScoring(ctx, body, 'officer');
  if (tab === 'duyet') return viewApprove(ctx, body);
  if (tab === 'tieu-chi') return viewCriteria(ctx, body);
  if (tab === 'cua-em') return viewMine(ctx, body);
  return viewRanking(ctx, body);
}

// ---------- Chọn tuần ----------
function weekPicker(wk, tab) {
  return html`<div class="week-pick">
    <a class="icon-btn" href="#/thi-dua?tab=${tab}&w=${addDays(wk, -7)}" aria-label="Tuần trước">‹</a>
    <span>${weekLabel(wk)}</span>
    <a class="icon-btn" href="#/thi-dua?tab=${tab}&w=${addDays(wk, 7)}" aria-label="Tuần sau">›</a>
    ${wk !== currentWeek() ? html`<a class="btn btn-sm btn-ghost" href="#/thi-dua?tab=${tab}">Tuần này</a>` : ''}
  </div>`;
}

// ---------- Chấm nhanh (GVCN) / Nhập điểm (cán sự) ----------
async function viewScoring(ctx, body, mode) {
  const { user, query } = ctx;
  const tab = mode === 'admin' ? 'cham' : 'nhap';
  const wk = weekOf(query.get('w') || todayKey());
  const [students, criteria] = await Promise.all([getStudents(), getCriteria()]);
  let entries = mode === 'admin'
    ? await list('scores', where('week', '==', wk))
    : (await list('scores', where('createdBy', '==', user.uid))).filter((e) => e.week === wk);
  let scope = students;
  if (mode === 'officer' && user.officer === 'to_truong') {
    const myGroup = students.find((s) => s.id === user.studentId)?.group;
    scope = students.filter((s) => s.group === myGroup);
  }
  if (!criteria.length) {
    setHTML(body, html`<div class="card">${emptyState('📋', 'Chưa có tiêu chí thi đua.', mode === 'admin' ? 'Hãy tạo danh mục tiêu chí trước khi chấm.' : 'Cô chủ nhiệm chưa tạo tiêu chí.')}
      ${mode === 'admin' ? html`<div class="center"><a class="btn btn-primary" href="#/thi-dua?tab=tieu-chi">Tạo tiêu chí</a></div>` : ''}</div>`);
    return;
  }
  if (!students.length) { setHTML(body, html`<div class="card">${emptyState('🧑‍🎓', 'Chưa có danh sách học sinh.', 'Thêm học sinh ở trang Hồ sơ học sinh hoặc tạo dữ liệu mẫu.')}</div>`); return; }
  const selected = new Set();
  let multi = false;
  // GVCN: tổng điểm đã duyệt của em. Cán sự: tổng điểm chính mình đã nhập cho bạn (không xem được điểm người khác nhập).
  const netOf = (sid) => sum(entries.filter((e) => e.studentId === sid && (mode === 'officer' ? e.status !== 'rejected' : e.status === 'approved')), (e) => e.points);
  const draw = () => {
    const byGroup = groupBy(scope, (s) => s.group || 0);
    setHTML(body, html`
      <div class="row-between" style="margin-bottom:10px">
        ${weekPicker(wk, tab)}
        <div class="row">
          <button class="btn ${multi ? 'btn-primary' : ''}" data-act="multi">${multi ? `✔ Đang chọn (${selected.size})` : '☑️ Chọn nhiều em'}</button>
          ${multi && selected.size ? html`<button class="btn btn-accent" data-act="score-multi">Chấm cho ${selected.size} em</button>` : ''}
        </div>
      </div>
      ${mode === 'admin' && scope.some((s) => !Number(s.group)) ? html`<p class="note">Có em chưa chia tổ: điểm chấm lúc này không được cộng cho tổ nào. <a href="#/hoc-sinh">Chia tổ</a> trước khi chấm.</p>` : ''}
      ${mode === 'officer' ? html`<p class="note blue">Điểm em nhập sẽ ở trạng thái <b>chờ duyệt</b> cho đến khi cô xác nhận. ${user.officer === 'to_truong' ? 'Tổ trưởng nhập điểm cho các bạn trong tổ mình; điểm em tự chấm cho mình sẽ được đánh dấu để cô xem lại.' : `${OFFICER_LABEL[user.officer]} nhập được cho cả lớp.`}</p>` : ''}
      ${[...byGroup.keys()].sort().map((g) => html`
        <div class="group-title"><span class="group-dot" style="background:${SERIES[(g - 1) % SERIES.length]}"></span>${groupName(g)} <span class="muted small">· ${byGroup.get(g).length} em</span></div>
        <div class="student-grid">${byGroup.get(g).map((s) => {
          const n = netOf(s.id);
          return html`<button class="st-tile ${selected.has(s.id) ? 'selected' : ''}" data-sid="${s.id}">
            ${avatar(s.name, 'sm')}<span class="grow"><span class="st-name">${s.name}</span>
            <span class="st-sub">${mode === 'officer' && !entries.some((e) => e.studentId === s.id) ? 'Chưa nhập' : html`${mode === 'officer' ? 'Đã nhập' : 'Tuần'}: <b class="${n > 0 ? 'pts-plus' : n < 0 ? 'pts-minus' : ''}">${fmtPoints(n)}</b>`}</span></span></button>`;
        })}</div>`)}
    `);
  };
  draw();
  on(body, 'click', '[data-act="multi"]', () => { multi = !multi; selected.clear(); draw(); });
  on(body, 'click', '[data-act="score-multi"]', () => openSheet(scope.filter((s) => selected.has(s.id))));
  on(body, 'click', '[data-sid]', (e, t) => {
    const s = scope.find((x) => x.id === t.dataset.sid);
    if (multi) { selected.has(s.id) ? selected.delete(s.id) : selected.add(s.id); draw(); return; }
    openSheet([s]);
  });

  // Thứ tự các em như đang hiện trên màn hình, để "Ghi, sang em tiếp" đi lần lượt.
  const ordered = () => { const g = groupBy(scope, (s) => s.group || 0); return [...g.keys()].sort().flatMap((k) => g.get(k)); };

  function openSheet(targets, startDate = null) {
    const single = targets.length === 1 ? targets[0] : null;
    const defaultDate = startDate || (todayKey() >= wk && todayKey() <= addDays(wk, 6) ? todayKey() : wk);
    const line = single ? ordered() : [];
    const next = single ? line[line.findIndex((s) => s.id === single.id) + 1] : null;
    const typing = matchMedia('(pointer: fine)').matches; // máy tính: con trỏ đặt sẵn vào ô số; điện thoại: không bật bàn phím
    const plus = criteria.filter((c) => c.points > 0); const minus = criteria.filter((c) => c.points <= 0);
    const critBtn = (c) => html`<button class="crit-btn ${c.points > 0 ? 'plus' : 'minus'}" data-cid="${c.id}"><span class="crit-emoji">${c.emoji || (c.points > 0 ? '⭐' : '⚠️')}</span><span>${c.name}</span><span class="crit-pts ${c.points > 0 ? 'pts-plus' : 'pts-minus'}">${fmtPoints(c.points)}</span></button>`;
    const m = modal({
      title: single ? `Chấm điểm · ${single.name}` : `Chấm điểm · ${targets.length} em`, wide: true,
      body: html`
        ${single ? '' : html`<p class="muted small">${targets.map((t) => t.name).join(', ')}</p>`}
        <div class="form-grid sc-meta">
          <div class="field half"><label for="scDate">Ngày</label><input type="date" id="scDate" value="${defaultDate}" min="${wk}" max="${addDays(wk, 6)}"></div>
          <div class="field half"><label for="scNote">Ghi chú <span class="opt">(không bắt buộc)</span></label><input id="scNote" maxlength="300" placeholder="VD: tiết Toán"></div>
        </div>
        <section class="fast" id="fast">
          <div class="fast-head"><h4>⚡ Ghi nhanh tổng điểm</h4><div class="fast-total" id="fsTotal" aria-live="polite"></div></div>
          <div class="fast-row">
            <div class="seg fast-sign" role="group" aria-label="Cộng hay trừ"><button class="seg-btn" type="button" data-sign="1">＋ Cộng</button><button class="seg-btn" type="button" data-sign="-1">− Trừ</button></div>
            <input id="fsNum" class="fast-num" inputmode="numeric" autocomplete="off" placeholder="0" aria-label="Số điểm" ${typing ? 'autofocus' : ''}>
            <div class="fast-go"><button class="btn btn-primary" type="button" data-fast="save">Ghi điểm</button>
            ${next ? html`<button class="btn" type="button" data-fast="next">Ghi, sang em tiếp ›</button>` : ''}</div>
          </div>
          <div class="fast-chips">${[1, 2, 5, 10, 20].map((n) => html`<button class="fast-chip" type="button" data-add="${n}">+${n}</button>`)}<button class="fast-chip clear" type="button" data-add="0" aria-label="Đưa số điểm về 0" title="Về 0">↺</button><span class="muted small">Bấm nhiều lần để cộng dồn</span></div>
        </section>
        <p class="fast-or"><span>hoặc bấm theo từng tiêu chí</span></p>
        <h4>Điểm cộng</h4><div class="crit-grid">${plus.map(critBtn)}</div>
        <h4 style="margin-top:14px">Điểm trừ</h4><div class="crit-grid">${minus.map(critBtn)}</div>
        ${single ? html`<h4 style="margin-top:16px">Đã ghi trong tuần</h4><div id="scList" class="list"></div>` : ''}`
    });
    const drawList = () => {
      const box = $('#scList', m.el); if (!box) return;
      const mine = entries.filter((e) => e.studentId === single.id).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      setHTML(box, mine.length ? mine.map((e) => html`<div class="list-item"><div class="li-main"><div class="li-title">${e.criterionName} <span class="${e.points > 0 ? 'pts-plus' : 'pts-minus'}">${fmtPoints(e.points)}</span></div>
        <div class="li-sub">${fmtDM(e.date)}${e.note ? ' · ' + e.note : ''}${e.status === 'pending' ? ' · ⏳ chờ duyệt' : e.status === 'rejected' ? ' · ✖ không duyệt' : ''}${mode === 'admin' && e.createdByName && e.status !== 'approved' ? ' · ' + e.createdByName : ''}</div></div>
        ${mode === 'admin' || e.status === 'pending' ? html`<button class="icon-btn" data-del="${e.id}" aria-label="Xóa">🗑️</button>` : ''}</div>`) : html`<p class="muted small">Chưa có.</p>`);
    };
    drawList();

    // --- Ghi nhanh ---
    let sign = 1; const num = $('#fsNum', m.el);
    const amount = () => sign * (Number(num.value) || 0);
    const drawFast = () => {
      const v = amount(); const cls = (n) => (n > 0 ? 'pts-plus' : n < 0 ? 'pts-minus' : '');
      const box = $('#fast', m.el); box.classList.toggle('minus', sign < 0);
      $$('[data-sign]', box).forEach((b) => { const a = Number(b.dataset.sign) === sign; b.classList.toggle('active', a); b.setAttribute('aria-pressed', a); });
      const now = single ? netOf(single.id) : 0;
      setHTML($('#fsTotal', box), single
        ? html`${mode === 'admin' ? 'Tổng tuần này' : 'Em đã nhập tuần này'}: <b class="${cls(now)}">${fmtPoints(now)}</b>${v ? html` <span aria-label="thành">→</span> <b class="${cls(now + v)}">${fmtPoints(now + v)}</b>` : ''}`
        : html`Mỗi em: <b class="${cls(v)}">${fmtPoints(v)}</b>`);
      $$('[data-add]', box).forEach((b) => { const n = Number(b.dataset.add); if (n) b.textContent = fmtPoints(sign * n); else b.disabled = !v; });
      $('[data-fast="save"]', box).textContent = v ? `Ghi ${fmtPoints(v)} điểm` : 'Ghi điểm';
      $$('[data-fast]', box).forEach((b) => { b.disabled = !v; });
    };
    drawFast();
    num.addEventListener('input', () => {
      if (/[-−–]/.test(num.value)) sign = -1; else if (num.value.includes('+')) sign = 1; // gõ thẳng -5 hoặc +5 cũng được
      num.value = num.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 3);
      drawFast();
    });
    num.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('[data-fast="save"]', m.el).click(); } });
    on(m.el, 'click', '[data-sign]', (e, t) => { sign = Number(t.dataset.sign); drawFast(); if (typing) num.focus(); });
    on(m.el, 'click', '[data-add]', (e, t) => { const n = Number(t.dataset.add); num.value = n ? Math.min(999, (Number(num.value) || 0) + n) : ''; drawFast(); if (typing) num.focus(); });
    on(m.el, 'click', '[data-fast]', async (e, t) => {
      const v = amount(); if (!v) return;
      // Tên phải trùng với validPoints() trong firestore.rules.
      const ok = await save({ id: '', name: v > 0 ? 'Điểm cộng tổng hợp' : 'Điểm trừ tổng hợp', points: v }, t);
      if (!ok || !single) return;
      if (t.dataset.fast === 'next') { const d = $('#scDate', m.el).value; m.close(); openSheet([next], d); return; }
      num.value = ''; $('#scNote', m.el).value = ''; drawFast(); if (typing) num.focus();
    });
    on(m.el, 'click', '[data-del]', async (e, t) => {
      const id = t.dataset.del;
      try {
        await deleteDoc(ref('scores', id));
        entries = entries.filter((x) => x.id !== id);
        if (mode === 'admin') queueRecompute(wk);
        drawList(); drawFast(); draw(); toast('Đã xóa.');
      } catch (err) { showError(err); }
    });
    on(m.el, 'click', '[data-cid]', (e, t) => save(criteria.find((x) => x.id === t.dataset.cid), t));
    let saving = false; // chặn bấm đúp ghi hai lần
    // Ghi một mức điểm c {id, name, points} cho các em đang chọn. Trả về true nếu đã lưu.
    async function save(c, t) {
      if (saving) return false;
      const date = $('#scDate', m.el).value || defaultDate;
      if (weekOf(date) !== wk) { toast('Ngày phải nằm trong tuần đang chọn.', 'err'); return false; }
      const note = $('#scNote', m.el).value.trim().slice(0, 300);
      saving = true; t.disabled = true;
      try {
        const created = [];
        const make = (s) => {
          const r = doc(collection(db, 'scores'));
          const data = {
            studentId: s.id, group: Number(s.group) || 0, criterionId: c.id, criterionName: c.name, points: c.points, note, week: wk, date,
            status: mode === 'admin' ? 'approved' : 'pending', createdBy: user.uid, createdByName: user.displayName, createdAt: serverTimestamp()
          };
          return { r, data };
        };
        const at = originOf(t);
        // Quy tắc bảo mật phải tra hồ sơ từng em; Firebase chỉ cho tra 20 lần mỗi lượt ghi nên chia nhóm 10 em.
        try {
          for (let i = 0; i < targets.length; i += 10) {
            const batch = writeBatch(db); const part = targets.slice(i, i + 10).map(make);
            part.forEach(({ r, data }) => batch.set(r, data));
            await batch.commit();
            created.push(...part.map(({ r, data }) => ({ id: r.id, ...data })));
          }
        } catch (err) {
          if (!created.length) throw err;
          console.warn(err);
          toast(`Mới lưu được ${created.length}/${targets.length} em. Còn lại: ${targets.slice(created.length).map((s) => s.name).join(', ')}.`, 'err');
        }
        entries.push(...created);
        if (mode === 'admin') queueRecompute(wk);
        drawList(); drawFast(); draw();
        if (c.points > 0) burst(at, [fmtPoints(c.points), '⭐'], { count: 6, spread: 60 }); // chỉ mừng điểm cộng
        toast(`${c.name} ${fmtPoints(c.points)} → ${single ? firstName(single.name) : created.length + ' em'}${mode === 'officer' ? ' (chờ duyệt)' : ''}`, 'ok', {
          action: { label: 'Hoàn tác', run: async () => {
            const b = writeBatch(db); created.forEach((x) => b.delete(ref('scores', x.id)));
            await b.commit(); entries = entries.filter((x) => !created.some((y) => y.id === x.id));
            if (mode === 'admin') queueRecompute(wk);
            drawList(); drawFast(); draw();
          } }
        });
        if (!single) { m.close(); selected.clear(); multi = false; draw(); }
        return true;
      } catch (err) {
        if (mode === 'officer' && err.code === 'permission-denied') { console.warn(err); toast('Web chưa cho phép em ghi điểm này. Em báo cô chủ nhiệm nhé (cô cần cập nhật quy tắc trên Firebase).', 'err'); }
        else showError(err, 'Chưa lưu được');
        return false;
      } finally { saving = false; t.disabled = false; }
    }
  }
}

// ---------- Duyệt điểm cán sự ----------
async function viewApprove(ctx, body) {
  let [items, officers] = await Promise.all([
    list('scores', where('status', '==', 'pending')), list('users', where('officer', 'in', OFFICER_KINDS)), getStudents()
  ]);
  const nameOf = (sid) => state.students.find((s) => s.id === sid)?.name || '(?)';
  const groupOf = (sid) => state.students.find((s) => s.id === sid)?.group;
  const leaders = groupList().map((g) => ({ g, names: officers.filter((u) => u.status === 'active' && u.officer === 'to_truong' && groupOf(u.studentId) === g).map((u) => nameOf(u.studentId)) }));
  const others = OFFICER_KINDS.filter((k) => k !== 'to_truong').map((k) => ({ k, names: officers.filter((u) => u.status === 'active' && u.officer === k).map((u) => nameOf(u.studentId)) })).filter((x) => x.names.length);
  const kindOf = (e) => OFFICER_LABEL[officers.find((u) => u.id === e.createdBy)?.officer];
  const selfScored = (e) => officers.some((u) => u.id === e.createdBy && u.studentId === e.studentId);
  const draw = () => {
    items.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const byGroup = groupBy(items, (e) => e.group || 0);
    setHTML(body, html`
      <div class="note blue" style="margin-bottom:12px">🎖️ <b>Tổ trưởng nhập điểm:</b> ${leaders.map((l, i) => html`${i ? ' · ' : ''}${groupName(l.g)}: ${l.names.length ? l.names.join(', ') : html`<b>chưa giao</b>`}`)}.${others.length ? html` <b>Chấm cả lớp:</b> ${others.map((x, i) => html`${i ? ' · ' : ''}${OFFICER_LABEL[x.k]}: ${x.names.join(', ')}`)}.` : ''} <a href="#/tai-khoan">Giao hoặc đổi cán sự</a></div>
      ${items.length ? html`
      <div class="row-between" style="margin-bottom:10px"><p class="muted" style="margin:0">${items.length} lượt điểm do cán sự nhập đang chờ cô duyệt.</p>
        <button class="btn btn-primary" data-act="all">✅ Duyệt tất cả</button></div>
      ${[...byGroup.keys()].sort((a, b) => a - b).map((g) => html`
      <div class="row-between" style="margin:14px 0 8px"><div class="group-title" style="margin:0"><span class="group-dot" style="background:${SERIES[(g - 1) % SERIES.length]}"></span>${groupName(g)} <span class="muted small">· ${byGroup.get(g).length} lượt</span></div>
        <button class="btn btn-sm" data-okgroup="${g}">✅ Duyệt ${groupName(g)}</button></div>
      <div class="list">${byGroup.get(g).map((e) => html`<div class="list-item">
        <div class="li-main"><div class="li-title">${nameOf(e.studentId)} · ${e.criterionName} <span class="${e.points > 0 ? 'pts-plus' : 'pts-minus'}">${fmtPoints(e.points)}</span>${selfScored(e) ? html` <span class="chip chip-yellow">⚠️ tự chấm cho mình</span>` : ''}</div>
        <div class="li-sub">${fmtDate(e.date)} · nhập bởi ${e.createdByName || 'cán sự'}${kindOf(e) ? ` (${kindOf(e).toLowerCase()})` : ''}${e.note ? ' · “' + e.note + '”' : ''}</div></div>
        <button class="btn btn-sm btn-primary" data-ok="${e.id}">Duyệt</button><button class="btn btn-sm btn-danger-ghost" data-no="${e.id}">Không duyệt</button></div>`)}</div>`)}`
      : html`<div class="card">${emptyState('🎉', 'Không có điểm nào chờ duyệt.')}</div>`}`);
  };
  draw();
  const decide = async (ids, status) => {
    try {
      const b = writeBatch(db);
      ids.forEach((id) => b.update(ref('scores', id), { status, reviewedAt: serverTimestamp() }));
      await b.commit();
      const weeks = new Set(items.filter((e) => ids.includes(e.id)).map((e) => e.week));
      items = items.filter((e) => !ids.includes(e.id));
      if (status === 'approved') weeks.forEach((w) => queueRecompute(w));
      draw();
      toast(status === 'approved' ? `Đã duyệt ${ids.length} lượt.` : 'Đã từ chối.');
      window.dispatchEvent(new CustomEvent('app:badges'));
    } catch (err) { showError(err); }
  };
  on(body, 'click', '[data-ok]', (e, t) => decide([t.dataset.ok], 'approved'));
  on(body, 'click', '[data-no]', (e, t) => decide([t.dataset.no], 'rejected'));
  on(body, 'click', '[data-okgroup]', (e, t) => decide(items.filter((x) => (x.group || 0) === Number(t.dataset.okgroup)).map((x) => x.id), 'approved'));
  on(body, 'click', '[data-act="all"]', () => decide(items.map((e) => e.id), 'approved'));
}

// ---------- Tiêu chí ----------
async function viewCriteria(ctx, body) {
  let crit = await getCriteria(true);
  const draw = () => setHTML(body, html`
    <div class="row-between" style="margin-bottom:10px"><p class="muted" style="margin:0">Cô tự đặt tiêu chí cộng/trừ và số điểm. Học sinh xem được danh mục này.</p>
      <div class="row">${!crit.length ? html`<button class="btn" data-act="sample">✨ Dùng bộ tiêu chí gợi ý</button>` : ''}<button class="btn btn-primary" data-act="add">${'＋'} Thêm tiêu chí</button></div></div>
    ${crit.length ? html`<div class="table-wrap"><table class="table"><thead><tr><th></th><th>Tiêu chí</th><th class="num">Điểm</th><th></th></tr></thead><tbody>
      ${crit.map((c) => html`<tr><td>${c.emoji || ''}</td><td>${c.name}</td><td class="num ${c.points > 0 ? 'pts-plus' : 'pts-minus'}">${fmtPoints(c.points)}</td>
      <td class="nowrap"><button class="btn btn-sm" data-edit="${c.id}">Sửa</button> <button class="btn btn-sm btn-danger-ghost" data-del="${c.id}">Xóa</button></td></tr>`)}
    </tbody></table></div>` : html`<div class="card">${emptyState('📋', 'Chưa có tiêu chí nào.')}</div>`}`);
  draw();
  const form = (c = {}) => formDialog({
    title: c.id ? 'Sửa tiêu chí' : 'Thêm tiêu chí',
    fields: [
      { name: 'name', label: 'Tên tiêu chí', value: c.name, required: true, max: 100, placeholder: 'VD: Phát biểu xây dựng bài' },
      { name: 'points', label: 'Số điểm (âm là điểm trừ)', type: 'number', value: c.points ?? 2, required: true, half: true, min: -50, maxv: 50, step: 1 },
      { name: 'emoji', label: 'Biểu tượng', value: c.emoji || '⭐', half: true, max: 4 }
    ],
    validate: (v) => (!Number.isInteger(v.points) || v.points === 0 || Math.abs(v.points) > 50 ? 'Số điểm phải là số nguyên khác 0, từ −50 đến 50.' : null)
  });
  on(body, 'click', '[data-act="add"]', async () => {
    const v = await form(); if (!v) return;
    try { await addDoc(collection(db, 'criteria'), { ...v, order: crit.length }); crit = await getCriteria(true); draw(); toast('Đã thêm tiêu chí.'); } catch (err) { showError(err); }
  });
  on(body, 'click', '[data-act="sample"]', async () => {
    try {
      const b = writeBatch(db);
      DEFAULT_CRITERIA.forEach((c, i) => b.set(doc(collection(db, 'criteria')), { ...c, order: i }));
      await b.commit(); crit = await getCriteria(true); draw(); toast('Đã tạo bộ tiêu chí gợi ý. Cô có thể sửa lại cho phù hợp.');
    } catch (err) { showError(err); }
  });
  on(body, 'click', '[data-edit]', async (e, t) => {
    const c = crit.find((x) => x.id === t.dataset.edit);
    const v = await form(c); if (!v) return;
    try { await updateDoc(ref('criteria', c.id), v); crit = await getCriteria(true); draw(); toast('Đã lưu.'); } catch (err) { showError(err); }
  });
  on(body, 'click', '[data-del]', async (e, t) => {
    const c = crit.find((x) => x.id === t.dataset.del);
    if (!(await confirmDelete(`tiêu chí “${c.name}”`))) return;
    try { await deleteDoc(ref('criteria', c.id)); crit = await getCriteria(true); draw(); toast('Đã xóa. Các điểm đã chấm trước đó vẫn giữ nguyên.'); } catch (err) { showError(err); }
  });
}

// ---------- Xếp hạng ----------
function periodWeeks(period, value, allWeeks, s) {
  if (period === 'tuan') return [value];
  if (period === 'thang') return allWeeks.filter((w) => monthOf(w) === value);
  return allWeeks.filter((w) => semesterOf(w, s) === Number(value));
}
async function viewRanking(ctx, body) {
  const { query, user } = ctx;
  const s = state.settings;
  const [board, students] = await Promise.all([getBoard(), getStudents()]);
  const allWeeks = Object.keys(board.weeks || {}).sort();
  const period = ['tuan', 'thang', 'hk'].includes(query.get('p')) ? query.get('p') : 'tuan';
  const defVal = period === 'tuan' ? currentWeek() : period === 'thang' ? monthOf(todayKey()) : String(semesterOf(todayKey(), s) || 1);
  const value = query.get('v') || defVal;
  const weeks = periodWeeks(period, value, allWeeks, s);
  const ranked = rankGroups(board.weeks || {}, weeks);
  const maxAbs = Math.max(1, ...ranked.map((r) => Math.abs(r.points)));
  const myGroup = students.find((x) => x.id === user.studentId)?.group;
  const link = (p, v) => `#/thi-dua?tab=xep-hang&p=${p}&v=${v}`;
  const nav = period === 'tuan'
    ? html`<a class="icon-btn" href="${link('tuan', addDays(value, -7))}" aria-label="Trước">‹</a><span>${weekLabel(value)}</span><a class="icon-btn" href="${link('tuan', addDays(value, 7))}" aria-label="Sau">›</a>`
    : period === 'thang'
      ? html`<a class="icon-btn" href="${link('thang', addMonths(value, -1))}" aria-label="Trước">‹</a><span>${fmtMonth(value)}</span><a class="icon-btn" href="${link('thang', addMonths(value, 1))}" aria-label="Sau">›</a>`
      : html`<a class="btn btn-sm ${value === '1' ? 'btn-primary' : ''}" href="${link('hk', 1)}">Học kì I</a><a class="btn btn-sm ${value === '2' ? 'btn-primary' : ''}" href="${link('hk', 2)}">Học kì II</a>`;
  const recent = allWeeks.slice(-10);
  const groups = groupList();
  let studentTable = '';
  let totals = null;
  if (user.role === 'admin') {
    totals = await getTotals();
    const net = studentNet(totals.weeks || {}, weeks);
    const plusMinus = (sid) => weeks.reduce((acc, w) => { const v = totals.weeks?.[w]?.s?.[sid]; if (v) { acc[0] += v[0]; acc[1] += v[1]; } return acc; }, [0, 0]);
    const rows = students.map((st) => ({ st, net: net[st.id] || 0, pm: plusMinus(st.id) })).sort((a, b) => b.net - a.net);
    studentTable = html`<div class="card span-2"><div class="card-head"><h3>🧑‍🎓 Xếp hạng học sinh <span class="chip pv-hide">chỉ cô xem</span></h3><button class="btn btn-sm" data-act="recompute">🔄 Tính lại</button></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>#</th><th>Học sinh</th><th>Tổ</th><th class="num">Cộng</th><th class="num">Trừ</th><th class="num">Tổng</th><th></th></tr></thead><tbody>
      ${rows.map((r, i) => html`<tr><td>${medal(i)}</td><td>${r.st.name}</td><td>${groupName(r.st.group)}</td><td class="num pts-plus pv">${fmtPoints(r.pm[0])}</td><td class="num pts-minus pv">${fmtPoints(r.pm[1])}</td><td class="num"><b>${fmtPoints(r.net)}</b></td>
      <td><button class="btn btn-sm btn-ghost" data-prog="${r.st.id}">📈</button></td></tr>`)}
      </tbody></table></div></div>`;
  }
  setHTML(body, html`
    <div class="row-between" style="margin-bottom:12px">
      <div class="seg" style="min-width:260px">${[['tuan', 'Tuần'], ['thang', 'Tháng'], ['hk', 'Học kì']].map(([p, l]) => html`<a class="seg-btn ${p === period ? 'active' : ''}" style="text-align:center;text-decoration:none" href="#/thi-dua?tab=xep-hang&p=${p}">${l}</a>`)}</div>
      <div class="week-pick">${nav}</div>
    </div>
    <div class="grid">
      <div class="card"><div class="card-head"><h3>🏅 Bảng xếp hạng tổ</h3></div>
        ${weeks.length && ranked.some((r) => r.points !== 0) ? html`<div class="rank-list">${ranked.map((r, i) => html`<div class="rank-row ${r.group === myGroup ? 'me' : ''}">
          <span class="rank-medal">${medal(i)}</span>
          <div><b>${groupName(r.group)}</b>${r.group === myGroup ? html` <span class="chip chip-yellow">Tổ của em</span>` : ''}
            <div class="rank-bar"><span style="width:${Math.max(4, (Math.abs(r.points) / maxAbs) * 100)}%;background:${SERIES[(r.group - 1) % SERIES.length]}"></span></div></div>
          <b class="num">${fmtPoints(r.points)}</b></div>`)}</div>` : emptyState('📭', 'Chưa có điểm thi đua trong khoảng thời gian này.')}
      </div>
      <div class="card"><div class="card-head"><h3>📊 So sánh các tổ</h3></div>
        ${barChart({ labels: groups.map((g) => groupName(g)), series: [{ name: 'Điểm', values: groups.map((g) => ranked.find((r) => r.group === g)?.points || 0), color: 'var(--series-1)' }], height: 200 })}
      </div>
      <div class="card span-2"><div class="card-head"><h3>📈 Tiến bộ của các tổ qua các tuần</h3></div>
        ${recent.length ? lineChart({
          labels: recent.map((w) => `T${weekNumber(w)}`),
          series: groups.map((g, i) => ({ name: groupName(g), values: recent.map((w) => board.weeks[w]?.[g] ?? 0), color: SERIES[i % SERIES.length] })),
          height: 240
        }) : emptyState('📈', 'Chưa đủ dữ liệu để vẽ biểu đồ.')}
      </div>
      ${studentTable}
    </div>`);
  on(body, 'click', '[data-act="recompute"]', async (e, t) => {
    t.disabled = true; t.textContent = 'Đang tính…';
    try { await recomputeAll(); toast('Đã tính lại toàn bộ điểm thi đua.'); ctx.rerender(); } catch (err) { showError(err); t.disabled = false; }
  });
  on(body, 'click', '[data-prog]', (e, t) => {
    const st = students.find((x) => x.id === t.dataset.prog);
    const wks = Object.keys(totals.weeks || {}).sort().slice(-12);
    modal({ title: `📈 ${st.name}`, wide: true, body: wks.length ? lineChart({ labels: wks.map((w) => `T${weekNumber(w)}`), series: [{ name: 'Điểm tuần', values: wks.map((w) => { const v = totals.weeks[w]?.s?.[st.id]; return v ? v[0] + v[1] : 0; }) }], endLabels: true }) : emptyState('📈', 'Chưa có dữ liệu.') });
  });
}

// ---------- Điểm của em / của con ----------
async function viewMine(ctx, body) {
  const { user } = ctx;
  const sid = user.studentId;
  const all = (await list('scores', where('studentId', '==', sid))).filter((e) => e.status !== 'rejected');
  const approved = all.filter((e) => e.status === 'approved');
  const byWeek = groupBy(approved, (e) => e.week);
  const weeks = [...byWeek.keys()].sort();
  const recent = weeks.slice(-12);
  const cw = currentWeek();
  const thisWeek = byWeek.get(cw) || [];
  const plus = sum(thisWeek.filter((e) => e.points > 0), (e) => e.points);
  const minus = sum(thisWeek.filter((e) => e.points < 0), (e) => e.points);
  const sorted = [...all].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  setHTML(body, html`
    <p class="note blue">🔒 Chi tiết điểm cộng/trừ chỉ em và cô chủ nhiệm xem được.</p>
    <div class="stats" style="margin:12px 0">
      <div class="stat"><span class="stat-emoji">➕</span><div class="stat-label">Điểm cộng tuần này</div><div class="stat-value pts-plus">${fmtPoints(plus)}</div></div>
      <div class="stat"><span class="stat-emoji">➖</span><div class="stat-label">Điểm trừ tuần này</div><div class="stat-value pts-minus">${fmtPoints(minus)}</div></div>
      <div class="stat"><span class="stat-emoji">🧮</span><div class="stat-label">Tổng tuần này</div><div class="stat-value">${fmtPoints(plus + minus)}</div></div>
      <div class="stat"><span class="stat-emoji">📅</span><div class="stat-label">Tổng cả năm</div><div class="stat-value">${fmtPoints(sum(approved, (e) => e.points))}</div></div>
    </div>
    <div class="grid">
      <div class="card"><div class="card-head"><h3>📈 Điểm của em qua các tuần</h3></div>
        ${recent.length ? lineChart({ labels: recent.map((w) => `T${weekNumber(w)}`), series: [{ name: 'Điểm tuần', values: recent.map((w) => sum(byWeek.get(w), (e) => e.points)) }] }) : emptyState('📈', 'Chưa có dữ liệu.')}
      </div>
      <div class="card"><div class="card-head"><h3>🧾 Chi tiết</h3></div>
        ${sorted.length ? html`<div class="list">${sorted.slice(0, 60).map((e) => html`<div class="list-item"><div class="li-main">
          <div class="li-title">${e.criterionName} <span class="${e.points > 0 ? 'pts-plus' : 'pts-minus'}">${fmtPoints(e.points)}</span></div>
          <div class="li-sub">${fmtDate(e.date)}${e.note ? ' · ' + e.note : ''}${e.status === 'pending' ? ' · ⏳ chờ cô duyệt' : ''}</div></div></div>`)}</div>`
          : emptyState('🌱', 'Chưa có ghi nhận nào.')}
      </div>
    </div>`);
}
export { OFFICER_LABEL };

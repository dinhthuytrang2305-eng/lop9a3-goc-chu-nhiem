// Trang "Giới thiệu sáng kiến" – GVCN tự nhập tên đề tài, mục tiêu, biện pháp; kèm số liệu minh chứng tự động.
import { setDoc } from '../firebase.js';
import { html, setHTML, $, on, toast, showError, formDialog, todayKey, addDays, fmtDate } from './ui.js';
import { state, getOne, ref } from './store.js';
import { loadAll, metrics, METRICS, firstDataDate, defaultPeriods, overlapNote } from './stats.js';

export const DEFAULT_SKKN = {
  title: 'Ứng dụng web “Góc chủ nhiệm” trong công tác chủ nhiệm lớp 9 nhằm tăng cường gắn kết cô trò và chăm sóc sức khỏe tinh thần học sinh',
  author: '', field: 'Công tác chủ nhiệm lớp – THCS',
  problem: 'Học sinh lớp 9 chịu nhiều áp lực thi cử, tâm lí lứa tuổi biến động, nhiều em ngại chia sẻ trực tiếp với giáo viên; việc theo dõi thi đua còn thủ công, tốn thời gian và khó tổng hợp minh chứng.',
  goals: [
    'Theo dõi thi đua minh bạch, kịp thời; học sinh tự giác điều chỉnh.',
    'Tăng gắn kết giữa giáo viên chủ nhiệm với học sinh và giữa các bạn trong lớp.',
    'Tạo kênh an toàn để học sinh chia sẻ khó khăn, phát hiện sớm học sinh cần hỗ trợ.',
    'Hỗ trợ học sinh định hướng nghề nghiệp và lựa chọn con đường sau lớp 9.'
  ],
  measures: [
    { title: 'Thi đua minh bạch theo tổ', desc: 'Tiêu chí rõ ràng, cán sự nhập điểm – GVCN duyệt, xếp hạng tự động theo tuần/tháng/học kì, vinh danh trên lớp.' },
    { title: 'Bảng tin & lịch lớp', desc: 'Thông báo có nhãn, ghim và đếm lượt đọc; lịch kiểm tra, hoạt động, hạn nộp dùng chung cho cả lớp.' },
    { title: 'Hộp thư “Khi em cần”', desc: 'Học sinh gửi tín hiệu một chạm, thư có tên hoặc ẩn danh, có gợi ý mở lời và biết khi nào cô đã đọc; hệ thống đánh dấu thư khẩn, hiển thị đường dây nóng 111; chỉ GVCN đọc được.' },
    { title: 'Nhiệt kế cảm xúc & góc tự chăm sóc', desc: 'Check-in cảm xúc hằng ngày, cảnh báo khi học sinh buồn nhiều ngày liền; trạm sạc với các bài tập 1–5 phút, tình huống “Nếu là em”, bài viết kĩ năng, đặt lịch gặp riêng.' },
    { title: 'Hướng nghiệp lớp 9', desc: 'Hộ chiếu nghề nghiệp 8 chặng: trắc nghiệm Holland, thẻ nghề, thử một ngày làm nghề, la bàn chọn đường sau lớp 9, trắc nghiệm chọn môn lớp 10, phỏng vấn người lớn, ước mơ và kế hoạch ôn tập.' }
  ],
  results: '',
  beforeFrom: '', beforeTo: '', afterFrom: '', afterTo: ''
};

export async function render(ctx) {
  const { el } = ctx;
  const s = state.settings;
  let data = { ...DEFAULT_SKKN, ...((await getOne('adminData', 'skkn')) || {}) };
  const start = s.yearStart || addDays(todayKey(), -270);
  const D = await loadAll(start);
  if (!ctx.alive()) return;
  const draw = () => {
    const P = defaultPeriods(firstDataDate(D, start), todayKey());
    const A1 = data.beforeFrom || P.a1; const A2 = data.beforeTo || P.a2;
    const B1 = data.afterFrom || P.b1; const B2 = data.afterTo || P.b2;
    const before = metrics(D, A1, A2); const after = metrics(D, B1, B2);
    const fmtV = (v, u) => (v == null ? '—' : `${String(v).replace('.', ',')}${u}`);
    setHTML(el, html`<div class="page skkn">
      <div class="row-between no-print" style="margin-bottom:10px"><span class="chip">🎓 Giới thiệu sáng kiến kinh nghiệm</span>
        <div class="row"><button class="btn" data-act="edit">✏️ Sửa nội dung</button><button class="btn" data-act="print">🖨️ In</button></div></div>
      <div class="hero"><p class="small" style="opacity:.85">${s.schoolName || ''} · Năm học ${s.schoolYear || ''}</p><h2 style="font-size:1.5rem">${data.title}</h2>
        <p>${data.author || s.teacherName ? `Tác giả: ${data.author || s.teacherName}` : ''}${data.field ? ` · Lĩnh vực: ${data.field}` : ''}</p></div>
      <div class="grid" style="margin-top:14px">
        <div class="card"><h3>❓ Thực trạng</h3><p style="white-space:pre-wrap">${data.problem}</p></div>
        <div class="card warm"><h3>🎯 Mục tiêu</h3><ol>${data.goals.map((g) => html`<li>${g}</li>`)}</ol></div>
      </div>
      <h3 style="margin:18px 0 8px">🛠️ Các biện pháp</h3>
      <div class="grid">${data.measures.map((m, i) => html`<div class="card"><h3><span class="chip chip-blue">Biện pháp ${i + 1}</span> ${m.title}</h3><p>${m.desc}</p></div>`)}</div>
      <h3 style="margin:18px 0 8px">📈 Kết quả (số liệu tự động từ web)</h3>
      <div class="card">${overlapNote(A1, A2, B1, B2)}<div class="table-wrap"><table class="table metrics"><thead><tr><th>Chỉ số</th><th class="num">Trước (${fmtDate(A1)}–${fmtDate(A2)})</th><th class="num">Sau (${fmtDate(B1)}–${fmtDate(B2)})</th></tr></thead><tbody>
        ${METRICS.map(([k, n, u]) => html`<tr><td>${n}</td><td class="num">${fmtV(before[k], u)}</td><td class="num"><b>${fmtV(after[k], u)}</b></td></tr>`)}</tbody></table></div>
        ${data.results ? html`<p style="white-space:pre-wrap;margin-top:10px">${data.results}</p>` : ''}
        <p class="small muted no-print">Xem biểu đồ chi tiết và xuất CSV ở trang <a href="#/thong-ke">Thống kê & minh chứng</a>.</p></div>
    </div>`);
  };
  draw();
  on(el, 'click', '[data-act="print"]', () => window.print());
  on(el, 'click', '[data-act="edit"]', async () => {
    const v = await formDialog({ title: 'Nội dung giới thiệu sáng kiến', wide: true, fields: [
      { name: 'title', label: 'Tên đề tài', type: 'textarea', rows: 2, value: data.title, required: true, max: 400 },
      { name: 'author', label: 'Tác giả', value: data.author, half: true, max: 100, placeholder: s.teacherName },
      { name: 'field', label: 'Lĩnh vực', value: data.field, half: true, max: 150 },
      { name: 'problem', label: 'Thực trạng', type: 'textarea', rows: 3, value: data.problem, max: 3000 },
      { name: 'goals', label: 'Mục tiêu (mỗi dòng một mục tiêu)', type: 'textarea', rows: 4, value: data.goals.join('\n'), max: 3000 },
      { name: 'measures', label: 'Biện pháp (mỗi dòng: Tên biện pháp | Mô tả)', type: 'textarea', rows: 6, value: data.measures.map((m) => `${m.title} | ${m.desc}`).join('\n'), max: 6000 },
      { name: 'results', label: 'Nhận xét kết quả (thêm vào dưới bảng số liệu)', type: 'textarea', rows: 3, value: data.results, max: 3000 },
      { name: 'beforeFrom', label: 'Giai đoạn “trước”: từ ngày', type: 'date', value: data.beforeFrom, half: true },
      { name: 'beforeTo', label: 'đến ngày', type: 'date', value: data.beforeTo, half: true },
      { name: 'afterFrom', label: 'Giai đoạn “sau”: từ ngày', type: 'date', value: data.afterFrom, half: true },
      { name: 'afterTo', label: 'đến ngày', type: 'date', value: data.afterTo, half: true }] });
    if (!v) return;
    const lines = (x) => x.split('\n').map((t) => t.trim()).filter(Boolean);
    data = { ...data, ...v, goals: lines(v.goals), measures: lines(v.measures).map((l) => { const [title, ...rest] = l.split('|'); return { title: title.trim(), desc: rest.join('|').trim() }; }) };
    try { await setDoc(ref('adminData', 'skkn'), data); toast('Đã lưu.'); draw(); } catch (err) { showError(err); }
  });
}

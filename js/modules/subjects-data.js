// Nội dung và cách tính của trắc nghiệm "Chọn môn lớp 10". Sửa chữ thì sửa ở đây.
// Căn cứ: Thông tư 32/2018 và 13/2022 của Bộ GD&ĐT (8 môn, hoạt động bắt buộc; chọn 4 trong 9 môn lựa chọn).
// Nếu Bộ đổi quy định, GVCN bấm chọn quy định mới ngay trên web (mục Hướng nghiệp → Chọn môn), không phải sửa mã.
import { CAREERS } from './careers-data.js';

/**
 * Chín môn lựa chọn. KHÔNG đổi thứ tự và mã, vì bài làm của học sinh lưu theo thứ tự này.
 * now: phần tương ứng em đang học ở THCS; learn: lên THPT học gì; exam: có trong danh sách môn thi tốt nghiệp THPT.
 */
export const SUBJECTS = [
  { id: 'li', emoji: '⚡', name: 'Vật lí', short: 'Lí', now: 'Phần lực, điện, ánh sáng trong môn KHTN', learn: 'Chuyển động, lực, điện, sóng, hạt nhân. Nhiều bài tính.', exam: true },
  { id: 'hoa', emoji: '🧪', name: 'Hóa học', short: 'Hóa', now: 'Phần chất và phản ứng trong môn KHTN', learn: 'Cấu tạo chất, phản ứng, hóa hữu cơ. Vừa cần hiểu, vừa cần tính.', exam: true },
  { id: 'sinh', emoji: '🧬', name: 'Sinh học', short: 'Sinh', now: 'Phần cơ thể, cây, con vật, di truyền trong môn KHTN', learn: 'Tế bào, vi sinh vật, cơ thể, di truyền, sinh thái.', exam: true },
  { id: 'dia', emoji: '🗺️', name: 'Địa lí', short: 'Địa', now: 'Phần Địa lí', learn: 'Tự nhiên, dân cư, kinh tế thế giới và Việt Nam. Hay đọc bản đồ, biểu đồ.', exam: true },
  { id: 'ktpl', emoji: '⚖️', name: 'Giáo dục kinh tế và pháp luật', short: 'KT&PL', now: 'Môn Giáo dục công dân', learn: 'Thị trường, kinh doanh, tiền bạc, quyền và nghĩa vụ theo pháp luật.', exam: true },
  { id: 'tin', emoji: '💻', name: 'Tin học', short: 'Tin', now: 'Môn Tin học', learn: 'Dữ liệu, mạng, phần mềm, lập trình. Có hướng Khoa học máy tính và hướng Tin học ứng dụng.', exam: true },
  { id: 'cn', emoji: '🔧', name: 'Công nghệ', short: 'C.nghệ', now: 'Môn Công nghệ', learn: 'Có hai hướng: công nghiệp (thiết kế, cơ khí, điện) và nông nghiệp (trồng trọt, chăn nuôi, thủy sản).', exam: true },
  { id: 'nhac', emoji: '🎵', name: 'Âm nhạc', short: 'Nhạc', now: 'Phần Âm nhạc trong môn Nghệ thuật', learn: 'Hát, nhạc cụ, nghe nhạc, lí thuyết âm nhạc.', exam: false },
  { id: 'mt', emoji: '🎨', name: 'Mĩ thuật', short: 'M.thuật', now: 'Phần Mĩ thuật trong môn Nghệ thuật', learn: 'Hội họa, đồ họa, thiết kế, tìm hiểu lịch sử mĩ thuật.', exam: false }
];
export const IDS = SUBJECTS.map((s) => s.id);

/** Quy định chọn môn. forced: môn trong chín môn trên trở thành bắt buộc. */
export const RULES = {
  nay: { label: 'Đang áp dụng: chọn 4 trong 9 môn', n: 4, forced: [] },
  moi3: { label: 'Theo dự thảo: Tin học, GDCD bắt buộc; chọn 3 trong 7 môn', n: 3, forced: ['tin', 'ktpl'] },
  moi4: { label: 'Theo dự thảo: Tin học, GDCD bắt buộc; chọn 4 trong 7 môn', n: 4, forced: ['tin', 'ktpl'] }
};
export const DEFAULT_SETUP = {
  rule: 'nay', combos: [],
  note: 'Bộ GD&ĐT đang lấy ý kiến dự thảo sửa chương trình (tháng 12/2026): Tin học và Giáo dục công dân có thể thành môn bắt buộc, số môn em tự chọn còn 3 hoặc 4. Chưa có quyết định cuối cùng. Khi có thay đổi, cô cập nhật và web tự tính lại, em không phải làm lại bài.'
};
export const ruleOf = (setup) => RULES[setup?.rule] || RULES.nay;
export const poolOf = (rule) => SUBJECTS.filter((s) => !rule.forced.includes(s.id));
export const subjectOf = (id, rule) => { const s = SUBJECTS.find((x) => x.id === id); return s && id === 'ktpl' && rule?.forced.length ? { ...s, name: 'Giáo dục công dân', short: 'GDCD' } : s; };
export const COMMON = ['Ngữ văn', 'Toán', 'Ngoại ngữ', 'Lịch sử', 'Giáo dục thể chất', 'Giáo dục quốc phòng và an ninh', 'Hoạt động trải nghiệm, hướng nghiệp', 'Giáo dục địa phương'];

/** Bước 1: 18 câu, mỗi môn 2 câu. KHÔNG đổi thứ tự môn. */
export const LIKES = [
  ['li', 'Tìm hiểu vì sao nam châm hút được sắt, vì sao cầu chì lại đứt.'],
  ['mt', 'Vẽ, phối màu, làm áp phích hay trang trí góc học tập.'],
  ['ktpl', 'Tính xem một quán trà sữa lời hay lỗ, nên bán giá bao nhiêu.'],
  ['sinh', 'Tìm hiểu cơ thể mình: vì sao bị sốt, vắc-xin hoạt động thế nào.'],
  ['tin', 'Viết vài dòng lệnh để máy tính làm theo ý mình.'],
  ['dia', 'Xem bản đồ, số liệu rồi đoán vì sao nơi này đông dân, nơi kia hay lũ.'],
  ['hoa', 'Trộn hai chất, thấy đổi màu, sủi bọt và đoán vì sao.'],
  ['nhac', 'Tập đi tập lại một bài hát hay một bản nhạc cho thật đúng.'],
  ['cn', 'Tháo một món đồ hỏng ra xem bên trong rồi thử sửa.'],
  ['sinh', 'Đọc về gen, di truyền, cây cối và các loài vật.'],
  ['li', 'Ngồi giải một bài về vận tốc, lực hay mạch điện tới khi ra đáp số.'],
  ['ktpl', 'Tranh luận một vụ việc xem ai đúng, ai sai theo luật.'],
  ['nhac', 'Nghe một bài nhạc và để ý nhịp, giai điệu, cách phối nhạc cụ.'],
  ['tin', 'Dùng bảng tính hay phần mềm để làm nhanh một việc lặp đi lặp lại.'],
  ['dia', 'Tìm hiểu người dân nước khác sống bằng nghề gì, khí hậu ra sao.'],
  ['cn', 'Vẽ bản thiết kế, lắp mô hình, hoặc trồng và chăm cây theo đúng quy trình.'],
  ['hoa', 'Tính xem cần bao nhiêu gam chất cho một phản ứng.'],
  ['mt', 'Ngắm tranh, ảnh, tòa nhà và nghĩ xem vì sao nó đẹp.']
];
export const LIKE_OPTS = [[2, '😍', 'Rất thích'], [1, '🙂', 'Bình thường'], [0, '😐', 'Không thích']];
export const ABLE_OPTS = [[0, '😓', 'Vất vả'], [1, '🙂', 'Tạm ổn'], [2, '💪', 'Học tốt']];

/**
 * Bước 3 và "cánh cửa ngành học".
 * core: các nhóm môn nhiều trường hay xét (mỗi nhóm cần ít nhất một môn); help: môn có ích thêm;
 * base: vẫn còn lối khác nhờ các môn ai cũng học (Toán, Văn, Ngoại ngữ, Sử) hoặc thi năng khiếu.
 */
export const DOORS = [
  { id: 'y', emoji: '🩺', name: 'Y, Dược, Điều dưỡng', core: [['hoa'], ['sinh']], help: ['li'], sets: ['Toán – Hóa – Sinh (B00)', 'Toán – Lí – Hóa (A00)'], jobs: ['bac-si', 'duoc', 'dieu-duong', 'xet-nghiem', 'phuc-hoi'] },
  { id: 'kt', emoji: '⚙️', name: 'Kĩ thuật, điện, ô tô, xây dựng', core: [['li']], help: ['hoa', 'tin', 'cn'], sets: ['Toán – Lí – Hóa (A00)', 'Toán – Lí – Anh (A01)'], jobs: ['oto', 'dien', 'xay-dung', 'robot'] },
  { id: 'it', emoji: '💻', name: 'Công nghệ thông tin, AI', core: [['tin', 'li']], help: ['tin', 'li', 'hoa'], sets: ['Toán – Lí – Anh (A01)', 'Toán – Lí – Hóa (A00)', 'Toán – Văn – Tin', 'Toán – Văn – Anh (D01)'], jobs: ['lap-trinh', 'ai', 'an-ninh-mang', 'kiem-thu', 'game'], base: true },
  { id: 'nn', emoji: '🌱', name: 'Nông nghiệp, thú y, thực phẩm, môi trường', core: [['hoa', 'sinh']], help: ['hoa', 'sinh', 'cn', 'dia'], sets: ['Toán – Hóa – Sinh (B00)', 'Toán – Lí – Hóa (A00)'], jobs: ['nong-nghiep', 'thu-y', 'moi-truong', 'nha-khoa-hoc', 'dau-bep'] },
  { id: 'kd', emoji: '📊', name: 'Kinh tế, tài chính, marketing', core: [], help: ['ktpl', 'tin', 'li', 'dia'], sets: ['Toán – Văn – Anh (D01)', 'Toán – Lí – Anh (A01)', 'Toán – Lí – Hóa (A00)'], jobs: ['kinh-doanh', 'marketing', 'ke-toan', 'ngan-hang', 'logistics', 'hai-quan', 'van-phong', 'su-kien'], base: true },
  { id: 'xh', emoji: '📰', name: 'Luật, báo chí, tâm lí, công tác xã hội', core: [['dia', 'ktpl']], help: ['dia', 'ktpl'], sets: ['Văn – Sử – Địa (C00)', 'Toán – Văn – Anh (D01)'], jobs: ['luat-su', 'nha-bao', 'tam-li', 'cong-tac-xa-hoi', 'noi-dung-so'], base: true },
  { id: 'ng', emoji: '🌐', name: 'Ngoại ngữ, du lịch, khách sạn', core: [], help: ['dia', 'ktpl'], sets: ['Toán – Văn – Anh (D01)', 'Văn – Sử – Anh (D14)', 'Văn – Địa – Anh (D15)'], jobs: ['phien-dich', 'du-lich', 'khach-san'], base: true },
  { id: 'sp', emoji: '👩‍🏫', name: 'Sư phạm', core: [], help: [], sets: ['Tùy môn em muốn dạy'], jobs: ['giao-vien', 'mam-non', 'hlv'], base: true, note: 'Muốn dạy môn nào thì nên chọn học môn đó. Dạy tiểu học, mầm non thì Toán, Văn là nền tảng.' },
  { id: 'tk', emoji: '🎨', name: 'Thiết kế, kiến trúc, thời trang', core: [['mt']], help: ['mt', 'li', 'tin'], sets: ['Toán – Lí – Vẽ (V00)', 'Toán – Văn – Vẽ (V01)'], jobs: ['do-hoa', 'kien-truc', 'thoi-trang', 'dung-phim', 'lam-dep'], base: true, note: 'Nhiều trường đại học thi thêm môn Vẽ. Nếu trường THPT không mở môn Mĩ thuật, em vẫn có thể học vẽ bên ngoài.' },
  { id: 'an', emoji: '🎤', name: 'Âm nhạc, sân khấu', core: [['nhac']], help: ['nhac', 'mt'], sets: ['Văn và các môn năng khiếu'], jobs: ['am-nhac'], base: true, note: 'Các trường nghệ thuật thi năng khiếu riêng. Trường THPT không mở môn Âm nhạc thì em vẫn có thể theo lớp bên ngoài.' },
  { id: 'ca', emoji: '🛡️', name: 'Quân đội, công an', core: [['li', 'hoa', 'dia']], help: ['li', 'hoa', 'dia'], sets: ['Toán – Lí – Hóa (A00)', 'Toán – Lí – Anh (A01)', 'Văn – Sử – Địa (C00)'], jobs: ['cong-an'], base: true, note: 'Có yêu cầu riêng về sức khỏe, tiêu chuẩn và cách tuyển. Hãy xem thông báo chính thức từng năm.' }
];
export const doorById = (id) => DOORS.find((d) => d.id === id);
export const LEVELS = {
  3: { emoji: '🟢', name: 'Rộng mở', text: 'Bộ môn này có những môn nhiều trường hay xét.' },
  2: { emoji: '🟡', name: 'Vẫn mở, cần xem kĩ trường', text: 'Em vẫn có cách vào, nhưng ít lựa chọn hơn.' },
  1: { emoji: '🔴', name: 'Hẹp lại', text: 'Đang thiếu môn mà nhiều trường hay xét.' }
};

/** Mức mở của một hướng ngành với bộ môn đang chọn (tính cả môn bắt buộc mới, nếu có). */
export function doorLevel(d, picked, rule) {
  const has = new Set([...picked, ...rule.forced]); const missing = d.core.filter((g) => !g.some((x) => has.has(x)));
  let level = 3;
  if (missing.length) level = d.base || missing.length < d.core.length ? 2 : 1;
  else if (!d.core.length && d.help.length && !d.help.some((x) => has.has(x))) level = 2;
  else if (!d.core.length && !d.help.length) level = 2;
  return { level, missing };
}

/** Bài làm: like (18 số 0–2), able (9 số 0–2), dirs (mã hướng, tối đa 2). Trả về các môn, xếp từ hợp nhất. */
export function scoreSubjects({ like, able, dirs }, rule = RULES.nay) {
  const doors = dirs.map(doorById).filter((d) => d && (d.core.length || d.help.length));
  const w = doors.length ? [0.45, 0.3, 0.25] : [0.6, 0.4, 0];
  return poolOf(rule).map((s) => {
    const k = IDS.indexOf(s.id); const mine = like.filter((_, i) => LIKES[i][0] === s.id);
    const a = mine.reduce((t, x) => t + x, 0) / (mine.length * 2); const b = able[k] / 2;
    const c = Math.max(0, ...doors.map((d) => (d.core.flat().includes(s.id) ? 1 : d.help.includes(s.id) ? 0.6 : 0)));
    const tags = [];
    if (a >= 0.75) tags.push('😍 Em thích'); else if (a <= 0.25) tags.push('😐 Chưa thích');
    if (b === 1) tags.push('💪 Học tốt'); else if (b === 0) tags.push('😓 Đang vất vả');
    if (c === 1) tags.push('🎯 Cần cho hướng của em'); else if (c > 0) tags.push('➕ Có ích cho hướng của em');
    return { ...s, pct: Math.round((a * w[0] + b * w[1] + c * w[2]) * 100), like: a, able: b, dir: c, tags };
  }).sort((x, y) => y.pct - x.pct || y.able - x.able || y.like - x.like);
}
export const suggest = (ranked, rule) => ranked.slice(0, rule.n).map((s) => s.id);
export const fitPct = (ranked, ids) => { const v = ids.map((id) => ranked.find((s) => s.id === id)?.pct).filter((x) => x != null); return v.length ? Math.round(v.reduce((t, x) => t + x, 0) / v.length) : 0; };

/** Đoán sẵn hướng ngành từ ước mơ và các thẻ nghề em đã thích (tối đa 2). */
export function guessDirs(c) {
  const n = new Map(); const add = (job, v) => { const d = DOORS.find((x) => x.jobs.includes(job)); if (d) n.set(d.id, (n.get(d.id) || 0) + v); };
  const low = (x) => String(x || '').normalize('NFC').toLowerCase().trim(); const dream = low(c?.dreamJob);
  const j = dream.length > 3 && CAREERS.find((x) => low(x.name).startsWith(dream) || dream.startsWith(low(x.name.split(/[,–(]/)[0]))); if (j) add(j.id, 100);
  (c?.saved || []).forEach((id) => add(id, 1));
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]);
}

// ---------- Lưu gọn trong danh sách "done" của hồ sơ hướng nghiệp ----------
// Nhờ vậy phần này chạy với quy tắc bảo mật đang có, cô không phải dán lại firestore.rules.
//   mon:<18 số>.<9 số>.<hướng,hướng>   bài trắc nghiệm        ghep:<môn,môn,…>   bộ môn em chọn
const isMine = (x) => typeof x === 'string' && (x.startsWith('mon:') || x.startsWith('ghep:'));
export function readPick(c) {
  const done = c?.done || []; const m = /^mon:([012]{18})\.([012]{9})\.([a-z,]*)$/.exec(done.find((x) => String(x).startsWith('mon:')) || '');
  const g = done.find((x) => String(x).startsWith('ghep:'));
  const digits = (s) => [...s].map(Number);
  return { ans: m ? { like: digits(m[1]), able: digits(m[2]), dirs: m[3].split(',').filter(doorById) } : null, picked: g ? g.slice(5).split(',').filter((x) => IDS.includes(x)) : [] };
}
export const writePick = (done, { ans, picked }) => [...(done || []).filter((x) => !isMine(x)),
  ...(ans ? [`mon:${ans.like.join('')}.${ans.able.join('')}.${ans.dirs.join(',')}`] : []), ...(picked?.length ? [`ghep:${picked.join(',')}`] : [])];
/** Môn em đã chọn, bỏ những môn không còn là môn lựa chọn nếu quy định đã đổi. */
export const pickedNames = (c, setup) => { const r = ruleOf(setup); return readPick(c).picked.filter((id) => !r.forced.includes(id)).map((id) => subjectOf(id, r)); };

export const ASK_SCHOOL = [
  'Năm nay trường mở những tổ hợp môn nào? Có mở Âm nhạc, Mĩ thuật không?',
  'Em đăng kí nguyện vọng tổ hợp thế nào? Nếu quá đông thì xét theo điểm gì?',
  'Môn Công nghệ dạy hướng công nghiệp hay nông nghiệp? Tin học dạy hướng nào?',
  'Ba chuyên đề học tập đi kèm mỗi tổ hợp là của môn nào?',
  'Học hết lớp 10 thấy không hợp thì có đổi môn được không, cần điều kiện gì?'
];

// Trắc nghiệm sở thích nghề nghiệp theo mô hình Holland (RIASEC) – 36 câu, 6 câu mỗi nhóm.
export const TYPES = {
  R: { name: 'Kỹ thuật', emoji: '🔧', desc: 'Thích làm việc với đồ vật, máy móc, cây cối, con vật; khéo tay, thực tế, thích vận động và thấy kết quả cụ thể.',
    jobs: ['Kỹ sư cơ khí, điện – điện tử, ô tô', 'Kỹ sư xây dựng', 'Kỹ thuật viên sửa chữa, lắp đặt', 'Nông nghiệp công nghệ cao', 'Thú y', 'Huấn luyện viên thể thao', 'Đầu bếp', 'Thợ điện, cơ khí, hàn (học nghề)'] },
  I: { name: 'Nghiên cứu', emoji: '🔬', desc: 'Thích tìm tòi, quan sát, phân tích và giải quyết vấn đề; tò mò về khoa học, thích suy nghĩ độc lập.',
    jobs: ['Bác sĩ, dược sĩ', 'Kỹ sư phần mềm, công nghệ thông tin', 'Trí tuệ nhân tạo, khoa học dữ liệu', 'Nhà khoa học (Toán, Lí, Hóa, Sinh)', 'Công nghệ sinh học', 'Kỹ sư môi trường', 'Kỹ thuật viên xét nghiệm'] },
  A: { name: 'Nghệ thuật', emoji: '🎨', desc: 'Giàu trí tưởng tượng, sáng tạo, nhạy cảm; thích tự do thể hiện bản thân qua hình ảnh, âm thanh, ngôn từ.',
    jobs: ['Thiết kế đồ họa, thiết kế thời trang', 'Kiến trúc sư', 'Truyền thông đa phương tiện', 'Nhà báo, biên tập viên', 'Âm nhạc, biểu diễn', 'Quay phim, dựng phim, nhiếp ảnh', 'Thiết kế game, hoạt hình'] },
  S: { name: 'Xã hội', emoji: '🤝', desc: 'Thích giúp đỡ, chia sẻ, dạy dỗ, chăm sóc người khác; giao tiếp tốt và quan tâm đến cảm xúc của mọi người.',
    jobs: ['Giáo viên', 'Điều dưỡng, hộ sinh', 'Chuyên viên tâm lí, công tác xã hội', 'Hướng dẫn viên du lịch', 'Nhân sự, chăm sóc khách hàng', 'Y tế cộng đồng', 'Huấn luyện kĩ năng sống'] },
  E: { name: 'Quản lý', emoji: '🚀', desc: 'Năng động, tự tin, thích lãnh đạo, thuyết phục, kinh doanh và chấp nhận thử thách.',
    jobs: ['Quản trị kinh doanh, khởi nghiệp', 'Marketing, quảng cáo', 'Luật sư', 'Quan hệ công chúng', 'Quản lý nhà hàng – khách sạn', 'Thương mại điện tử', 'Ngoại giao, quan hệ quốc tế'] },
  C: { name: 'Nghiệp vụ', emoji: '📊', desc: 'Cẩn thận, ngăn nắp, chính xác; thích làm việc có quy trình rõ ràng, với số liệu, hồ sơ, giấy tờ.',
    jobs: ['Kế toán, kiểm toán', 'Tài chính – ngân hàng', 'Hành chính văn phòng, thư ký', 'Logistics, quản lý kho', 'Thư viện, lưu trữ', 'Nhập liệu, phân tích số liệu', 'Thuế, hải quan'] }
};
export const ORDER = ['R', 'I', 'A', 'S', 'E', 'C'];

const RAW = {
  R: ['Sửa chữa đồ dùng trong nhà như quạt, xe đạp, ổ điện.', 'Lắp ráp mô hình, đồ chơi kỹ thuật hoặc robot.', 'Trồng cây, chăm sóc vật nuôi.', 'Làm việc ngoài trời, vận động tay chân.', 'Sử dụng dụng cụ như búa, kìm, tua vít, máy khoan.', 'Chơi thể thao hoặc tham gia hoạt động cần sức bền.'],
  I: ['Tìm hiểu vì sao các hiện tượng tự nhiên xảy ra.', 'Giải các bài toán khó, câu đố logic.', 'Làm thí nghiệm Vật lí, Hóa học, Sinh học.', 'Đọc sách, xem phim tài liệu về khoa học, vũ trụ.', 'Phân tích số liệu để tìm ra quy luật.', 'Tìm hiểu cách máy tính, phần mềm hoạt động.'],
  A: ['Vẽ tranh, thiết kế, trang trí.', 'Viết truyện, làm thơ, viết blog.', 'Ca hát, chơi nhạc cụ, nhảy múa.', 'Chụp ảnh, quay và dựng video.', 'Nghĩ ra những ý tưởng mới lạ, khác biệt.', 'Diễn kịch, dẫn chương trình.'],
  S: ['Giảng bài, giúp đỡ bạn học chưa tốt.', 'Lắng nghe và an ủi khi bạn bè có chuyện buồn.', 'Tham gia hoạt động tình nguyện, từ thiện.', 'Chăm sóc em nhỏ, ông bà hoặc người ốm.', 'Làm việc nhóm, kết nối mọi người với nhau.', 'Tìm hiểu về tâm lí, cảm xúc con người.'],
  E: ['Làm lớp trưởng, trưởng nhóm, chỉ huy một hoạt động.', 'Thuyết phục người khác đồng ý với ý kiến của mình.', 'Bán hàng, kinh doanh nhỏ, tổ chức gian hàng hội chợ.', 'Lên kế hoạch và tổ chức sự kiện.', 'Tranh luận, hùng biện trước đám đông.', 'Đặt mục tiêu cao và cạnh tranh để chiến thắng.'],
  C: ['Sắp xếp sách vở, đồ đạc ngăn nắp, gọn gàng.', 'Ghi chép, lập bảng biểu, theo dõi chi tiêu.', 'Làm việc theo quy trình, hướng dẫn rõ ràng.', 'Kiểm tra lỗi chính tả, số liệu thật cẩn thận.', 'Nhập liệu, làm việc với bảng tính trên máy tính.', 'Giữ quỹ lớp, quản lý giấy tờ, sổ sách.']
};
/** 36 câu, xen kẽ các nhóm để học sinh không đoán được. */
export const QUESTIONS = Array.from({ length: 6 }, (_, i) => ORDER.map((t) => ({ type: t, text: RAW[t][i] }))).flat();
export const LIKERT = [[0, '😐 Không thích'], [1, '🙂 Bình thường'], [2, '😍 Rất thích']];
export const MAX = 12;

export function score(answers) {
  const s = Object.fromEntries(ORDER.map((t) => [t, 0]));
  QUESTIONS.forEach((q, i) => { s[q.type] += Number(answers[i]) || 0; });
  return s;
}
export const topCode = (s) => ORDER.slice().sort((a, b) => s[b] - s[a] || ORDER.indexOf(a) - ORDER.indexOf(b)).slice(0, 3).join('');

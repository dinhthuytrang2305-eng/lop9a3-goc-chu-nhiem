// Nội dung cho mục Hướng nghiệp: thẻ nghề, "Thử một ngày làm nghề", la bàn chọn đường, câu hỏi phỏng vấn.
// Sửa nội dung thì sửa trực tiếp ở đây. Mã nghề (id) đã dùng thì không đổi, vì bộ sưu tập của học sinh lưu theo mã này.

/** Đường học: tc = học nghề ngay sau lớp 9; cd = cao đẳng; dh = đại học. */
export const ROUTES = {
  tc: { emoji: '🛠️', label: 'Học nghề ngay sau lớp 9', short: 'Sau lớp 9' },
  cd: { emoji: '📘', label: 'Cao đẳng', short: 'Cao đẳng' },
  dh: { emoji: '🎓', label: 'Đại học', short: 'Đại học' }
};

/**
 * [id, biểu tượng, tên, mã Holland (chính + phụ), công việc, phần con người làm tốt nhất, nhiệm vụ thử ngay, đường học]
 */
const RAW = [
  // Kỹ thuật
  ['dien', '⚡', 'Thợ điện – điện tử', 'RC', 'Lắp đặt, kiểm tra và sửa hệ thống điện, thiết bị điện trong nhà, nhà máy, tòa nhà.', 'Tìm ra chỗ hỏng khi mỗi ngôi nhà một kiểu dây.', 'Đếm xem nhà em có bao nhiêu thiết bị điện, thiết bị nào dùng nhiều điện nhất.', 'tc,cd'],
  ['oto', '🚗', 'Kĩ thuật viên ô tô', 'RI', 'Bảo dưỡng, chẩn đoán lỗi và sửa xe, trong đó có xe điện.', 'Nghe tiếng máy, hỏi chủ xe rồi suy luận ra nguyên nhân.', 'Xem một video tháo lắp động cơ và kể lại 3 bộ phận em nhớ.', 'tc,cd'],
  ['dau-bep', '👨‍🍳', 'Đầu bếp', 'RA', 'Lên thực đơn, chế biến, trình bày món ăn và giữ bếp sạch, an toàn.', 'Nếm, cảm nhận và nghĩ ra vị mới.', 'Tự nấu một món cho gia đình, chụp ảnh và xin mỗi người một lời nhận xét.', 'tc,cd'],
  ['xay-dung', '🏗️', 'Kĩ sư xây dựng', 'RI', 'Tính toán, thiết kế kết cấu và giám sát thi công nhà, cầu, đường.', 'Quyết định tại công trường khi thực tế khác bản vẽ.', 'Dùng giấy và băng dính làm cây cầu chịu được một quyển sách.', 'dh'],
  ['nong-nghiep', '🌾', 'Nông nghiệp công nghệ cao', 'RI', 'Trồng trọt, chăn nuôi có dùng cảm biến, tưới tự động, nhà màng.', 'Hiểu đất, hiểu cây và chịu khó theo mùa vụ.', 'Gieo một hạt đậu, ghi nhật ký chiều cao mỗi ngày trong một tuần.', 'tc,cd,dh'],
  ['thu-y', '🐶', 'Thú y', 'RI', 'Khám, phòng bệnh và chăm sóc vật nuôi, thú cưng, đàn gia súc.', 'Dỗ dành con vật đang sợ và trấn an chủ của nó.', 'Quan sát một con vật 10 phút, ghi lại những hành vi em thấy.', 'tc,cd,dh'],
  ['hlv', '🏅', 'Huấn luyện viên thể thao', 'RS', 'Dạy kĩ thuật, lên giáo án tập và động viên vận động viên, người tập.', 'Nhìn ra lúc nào cần đẩy thêm, lúc nào cần cho nghỉ.', 'Hướng dẫn một người trong nhà tập đúng 3 động tác khởi động.', 'cd,dh'],
  ['robot', '🤖', 'Kĩ thuật robot – tự động hóa', 'RI', 'Lắp ráp, lập trình và bảo trì robot, dây chuyền tự động.', 'Nghĩ ra việc nào nên giao cho máy, việc nào không.', 'Vẽ sơ đồ một robot giúp việc trong nhà em: nó cần cảm biến gì?', 'tc,cd,dh'],
  ['cong-an', '🛡️', 'Công an, bộ đội', 'RE', 'Giữ gìn an ninh, bảo vệ Tổ quốc, cứu hộ và giúp dân khi có thiên tai.', 'Dũng cảm và tỉnh táo khi người khác hoảng sợ.', 'Lập kế hoạch thoát hiểm khi có cháy cho gia đình em.', 'dh'],
  // Nghiên cứu
  ['bac-si', '🩺', 'Bác sĩ', 'IS', 'Khám, chẩn đoán, điều trị và tư vấn sức khỏe cho người bệnh.', 'Lắng nghe người bệnh và đưa ra quyết định khó.', 'Học cách đo nhịp tim, đo cho 3 người lúc nghỉ và sau khi leo cầu thang.', 'dh'],
  ['duoc', '💊', 'Dược sĩ', 'IC', 'Nghiên cứu, bào chế, kiểm tra thuốc và hướng dẫn dùng thuốc an toàn.', 'Dặn dò sao cho người già cũng hiểu và uống đúng.', 'Đọc tờ hướng dẫn của một loại thuốc trong nhà, tìm mục “chống chỉ định”.', 'cd,dh'],
  ['lap-trinh', '💻', 'Lập trình viên', 'IC', 'Viết phần mềm, trang web, ứng dụng và sửa lỗi cho chúng.', 'Hiểu người dùng thật sự cần gì trước khi viết mã.', 'Làm một trò chơi nhỏ bằng Scratch hoặc viết 10 dòng Python đầu tiên.', 'cd,dh'],
  ['ai', '🧠', 'Kĩ sư AI – dữ liệu', 'IC', 'Thu thập, làm sạch dữ liệu và dạy máy nhận ra quy luật.', 'Đặt câu hỏi đúng và phát hiện khi máy trả lời sai.', 'Hỏi một công cụ AI 5 câu em biết chắc đáp án, đếm xem nó sai mấy câu.', 'dh'],
  ['an-ninh-mang', '🔐', 'Chuyên viên an ninh mạng', 'IR', 'Bảo vệ hệ thống máy tính, tìm lỗ hổng và xử lí khi bị tấn công.', 'Đoán được kẻ xấu đang nghĩ gì.', 'Kiểm tra mật khẩu các tài khoản của em: cái nào đang dùng trùng nhau?', 'cd,dh'],
  ['xet-nghiem', '🧪', 'Kĩ thuật viên xét nghiệm', 'IR', 'Lấy mẫu, chạy máy và đọc kết quả giúp bác sĩ chẩn đoán.', 'Cẩn thận tuyệt đối, vì mỗi ống mẫu là một con người.', 'Làm giấy chỉ thị màu từ bắp cải tím và thử với chanh, nước rửa bát.', 'cd,dh'],
  ['moi-truong', '🌍', 'Kĩ sư môi trường', 'IR', 'Xử lí nước thải, rác thải, đo chất lượng không khí và nước.', 'Thuyết phục mọi người thay đổi thói quen.', 'Cân lượng rác nhựa nhà em thải ra trong một ngày.', 'dh'],
  ['nha-khoa-hoc', '🔭', 'Nhà nghiên cứu khoa học', 'IA', 'Đặt câu hỏi mới, làm thí nghiệm và công bố phát hiện.', 'Tò mò và không bỏ cuộc sau nhiều lần sai.', 'Viết 5 câu hỏi “vì sao” em chưa biết đáp án, chọn một câu để tìm hiểu.', 'dh'],
  // Nghệ thuật
  ['do-hoa', '🎨', 'Thiết kế đồ họa', 'AE', 'Thiết kế logo, áp phích, bao bì, hình ảnh cho mạng xã hội.', 'Hiểu cảm xúc mà khách hàng muốn gửi đi.', 'Vẽ hoặc thiết kế một logo mới cho lớp 9A3.', 'tc,cd,dh'],
  ['kien-truc', '🏛️', 'Kiến trúc sư', 'AI', 'Thiết kế nhà ở, trường học, công viên vừa đẹp vừa tiện dụng.', 'Hình dung con người sẽ sống trong không gian đó ra sao.', 'Vẽ lại mặt bằng phòng em rồi sắp xếp lại cho rộng hơn.', 'dh'],
  ['dung-phim', '🎬', 'Quay phim – dựng phim', 'AR', 'Ghi hình, chọn cảnh, ghép âm thanh để kể một câu chuyện.', 'Chọn đúng khoảnh khắc làm người xem rung động.', 'Quay và dựng video 30 giây về một buổi sáng ở lớp (nhớ xin phép các bạn).', 'tc,cd,dh'],
  ['nha-bao', '📰', 'Nhà báo', 'AS', 'Tìm tin, phỏng vấn, kiểm chứng và viết bài, làm phóng sự.', 'Khiến người lạ tin tưởng kể chuyện thật.', 'Chọn một tin đang lan trên mạng và kiểm tra xem nguồn gốc ở đâu.', 'dh'],
  ['am-nhac', '🎤', 'Nghệ sĩ âm nhạc, biểu diễn', 'AS', 'Luyện tập, sáng tác, biểu diễn và thu âm.', 'Truyền cảm xúc thật tới người nghe.', 'Viết lời mới cho một đoạn nhạc quen thuộc, nói về lớp mình.', 'tc,cd,dh'],
  ['game', '🎮', 'Thiết kế trò chơi', 'AI', 'Nghĩ luật chơi, cốt truyện, nhân vật và cân bằng độ khó.', 'Biết điều gì làm người chơi thấy vui.', 'Tự nghĩ một trò chơi bằng giấy, cho 3 bạn chơi thử và sửa luật.', 'cd,dh'],
  ['thoi-trang', '👗', 'Thiết kế thời trang – may', 'AR', 'Vẽ mẫu, chọn vải, cắt may và chỉnh sửa trang phục.', 'Nhìn người mà biết kiểu nào làm họ tự tin.', 'Biến một chiếc áo cũ thành món đồ mới.', 'tc,cd,dh'],
  ['noi-dung-so', '📱', 'Sáng tạo nội dung số', 'AE', 'Lên ý tưởng, viết kịch bản, quay và quản lí kênh nội dung.', 'Có góc nhìn riêng và chịu trách nhiệm với điều mình đăng.', 'Viết kịch bản video 1 phút dạy một điều em giỏi nhất.', 'cd,dh'],
  // Xã hội
  ['giao-vien', '👩‍🏫', 'Giáo viên', 'SA', 'Soạn bài, dạy học, đồng hành cùng học sinh.', 'Nhận ra một học sinh đang cần được quan tâm.', 'Giảng lại một bài em hiểu rõ cho bạn, hỏi xem bạn hiểu mấy phần.', 'dh'],
  ['mam-non', '🧸', 'Giáo viên mầm non', 'SA', 'Chăm sóc, dạy trẻ nhỏ qua trò chơi, bài hát, câu chuyện.', 'Kiên nhẫn và yêu thương thật lòng.', 'Kể một câu chuyện cho em nhỏ và để ý lúc nào em cười.', 'cd,dh'],
  ['dieu-duong', '💉', 'Điều dưỡng, hộ sinh', 'SR', 'Theo dõi, tiêm thuốc, thay băng và chăm sóc người bệnh hằng ngày.', 'Một câu hỏi thăm đúng lúc làm người bệnh bớt sợ.', 'Học cách sơ cứu vết thương nhỏ: rửa, sát khuẩn, băng.', 'cd,dh'],
  ['tam-li', '🫂', 'Chuyên viên tâm lí', 'SI', 'Lắng nghe, đánh giá và giúp mọi người vượt qua khó khăn tinh thần.', 'Có mặt trọn vẹn cho một người đang buồn.', 'Lắng nghe một bạn 5 phút mà không ngắt lời, không khuyên.', 'dh'],
  ['du-lich', '🧳', 'Hướng dẫn viên du lịch', 'SE', 'Dẫn khách tham quan, kể chuyện văn hóa và xử lí việc bất ngờ.', 'Làm cả đoàn khách lạ trở nên thân thiết.', 'Thuyết minh 2 phút về một địa điểm ở quê em.', 'cd,dh'],
  ['cong-tac-xa-hoi', '🤲', 'Nhân viên công tác xã hội', 'SE', 'Hỗ trợ trẻ em, người già, người khuyết tật, gia đình khó khăn.', 'Kết nối đúng người cần giúp với đúng nơi giúp được.', 'Tìm hiểu ở phường, xã em có nơi nào giúp đỡ trẻ em khó khăn.', 'tc,cd,dh'],
  ['phuc-hoi', '🦾', 'Kĩ thuật viên phục hồi chức năng', 'SR', 'Hướng dẫn tập luyện giúp người bệnh đi lại, vận động trở lại.', 'Động viên người bệnh khi họ muốn bỏ cuộc.', 'Thử làm việc nhà bằng tay không thuận trong 15 phút và ghi lại cảm giác.', 'cd,dh'],
  ['lam-dep', '💇', 'Làm tóc – chăm sóc sắc đẹp', 'SA', 'Cắt, tạo kiểu tóc, chăm sóc da, trang điểm, tư vấn cho khách.', 'Lắng nghe xem khách muốn mình trông thế nào.', 'Học 3 kiểu tết tóc hoặc cách chăm sóc da đúng cho tuổi mới lớn.', 'tc,cd'],
  // Quản lý
  ['kinh-doanh', '🏪', 'Chủ cửa hàng, khởi nghiệp', 'EC', 'Tìm ý tưởng, bán hàng, quản lí tiền và con người.', 'Dám chịu trách nhiệm với quyết định của mình.', 'Tính thử: bán 30 cốc nước chanh thì vốn, lãi bao nhiêu?', 'tc,cd,dh'],
  ['marketing', '📣', 'Marketing, quảng cáo', 'EA', 'Tìm hiểu khách hàng và giới thiệu sản phẩm sao cho họ nhớ.', 'Nghĩ ra ý tưởng khiến người ta mỉm cười.', 'Viết 3 câu giới thiệu khác nhau cho cùng một chiếc bút.', 'cd,dh'],
  ['luat-su', '⚖️', 'Luật sư', 'EI', 'Tư vấn pháp luật, soạn hồ sơ, bảo vệ quyền lợi cho khách hàng.', 'Lập luận chặt chẽ mà vẫn hiểu tình người.', 'Chọn một chủ đề, viết 3 lí do ủng hộ và 3 lí do phản đối.', 'dh'],
  ['khach-san', '🏨', 'Quản lí nhà hàng – khách sạn', 'ES', 'Điều phối nhân viên, đón khách, giải quyết phàn nàn.', 'Biến một vị khách đang bực thành khách quen.', 'Lên kế hoạch một bữa tiệc cho 10 người: thực đơn, giờ giấc, phân công.', 'tc,cd,dh'],
  ['su-kien', '🎪', 'Tổ chức sự kiện', 'EA', 'Lên kịch bản, dự trù kinh phí, điều phối ngày diễn ra sự kiện.', 'Xử lí nhanh khi mọi thứ không theo kế hoạch.', 'Xung phong lo một tiết sinh hoạt lớp từ A đến Z.', 'cd,dh'],
  ['phien-dich', '🌐', 'Biên – phiên dịch', 'AS', 'Chuyển nội dung giữa hai ngôn ngữ trong cuộc họp, sách, phim.', 'Hiểu ý ngầm và văn hóa phía sau câu chữ.', 'Dịch lời một bài hát em thích, rồi so với bản dịch của máy.', 'cd,dh'],
  // Nghiệp vụ
  ['ke-toan', '🧾', 'Kế toán', 'CE', 'Ghi chép thu chi, lập sổ sách, tính thuế cho cơ quan, công ty.', 'Phát hiện con số “lạ” và dám hỏi lại.', 'Ghi chi tiêu của em trong 7 ngày rồi chia theo nhóm.', 'tc,cd,dh'],
  ['ngan-hang', '🏦', 'Nhân viên ngân hàng', 'CE', 'Giao dịch, tư vấn gửi tiền, vay vốn và kiểm tra hồ sơ.', 'Giữ chữ tín khi cầm tiền của người khác.', 'Tính: để dành 10.000 đồng mỗi ngày thì sau một năm có bao nhiêu?', 'cd,dh'],
  ['logistics', '🚚', 'Logistics – chuỗi cung ứng', 'CE', 'Sắp xếp kho, tuyến đường để hàng đến đúng nơi, đúng giờ.', 'Tìm cách khác khi đường bị tắc, tàu bị trễ.', 'Theo dõi một đơn hàng: nó đi qua những chặng nào mới tới nhà em?', 'tc,cd,dh'],
  ['hai-quan', '🛃', 'Thuế – hải quan', 'CI', 'Kiểm tra hồ sơ, hàng hóa và tính thuế theo quy định.', 'Công tâm và tỉnh táo trước cám dỗ.', 'Đọc nhãn 3 món đồ trong nhà xem được sản xuất ở nước nào.', 'dh'],
  ['kiem-thu', '🐞', 'Kiểm thử phần mềm', 'CI', 'Dùng thử phần mềm theo nhiều cách để tìm lỗi trước người dùng.', 'Nghĩ ra những tình huống không ai ngờ tới.', 'Tìm một lỗi trên trang web lớp mình và báo cho cô.', 'cd,dh'],
  ['van-phong', '🗂️', 'Hành chính – văn phòng', 'CS', 'Sắp lịch, soạn văn bản, lưu hồ sơ, hỗ trợ mọi người trong cơ quan.', 'Nhớ điều mà ai cũng quên và nhắc một cách dễ chịu.', 'Làm một thời khóa biểu tuần thật đẹp bằng Excel hoặc giấy.', 'tc,cd,dh']
];
export const CAREERS = RAW.map(([id, emoji, name, code, work, human, tryIt, r]) => ({ id, emoji, name, code, work, human, tryIt, routes: r.split(',') }));
export const careerOf = (id) => CAREERS.find((c) => c.id === id);
export const careerNames = (ids = []) => ids.map((id) => careerOf(id)).filter(Boolean);

/** Mức hợp với kết quả Holland: 0–1, hoặc null nếu chưa làm trắc nghiệm. */
export function fitOf(c, riasec, max = 12) {
  if (!riasec) return null;
  return ((riasec[c.code[0]] || 0) * 2 + (riasec[c.code[1]] || 0)) / (3 * max);
}
export const fitLabel = (f) => (f == null ? null : f >= 0.7 ? { emoji: '🔥', text: 'Rất hợp sở thích', cls: 'chip-orange' } : f >= 0.5 ? { emoji: '👍', text: 'Khá hợp sở thích', cls: 'chip-green' } : { emoji: '🔍', text: 'Khám phá thêm', cls: '' });

// ---------- Thử một ngày làm nghề ----------
// Mỗi cảnh có 3 lựa chọn: [câu chọn, chuyện gì xảy ra, tố chất thể hiện]. Không chấm đúng sai.
export const QUALITIES = {
  can_than: ['🔎', 'Cẩn thận'], dong_cam: ['💛', 'Đồng cảm'], sang_tao: ['💡', 'Sáng tạo'], binh_tinh: ['🧘', 'Bình tĩnh'],
  hop_tac: ['🤝', 'Hợp tác'], kien_tri: ['⛰️', 'Kiên trì'], tu_tin: ['🦁', 'Tự tin'], to_mo: ['❓', 'Tò mò']
};
export const DAYS = [
  { id: 'dieu-duong', title: 'Một ca trực của điều dưỡng', intro: 'Em là điều dưỡng khoa Nhi. Ca trực bắt đầu lúc 7 giờ sáng, khoa có 18 bệnh nhi.', scenes: [
    { time: '07:15', text: 'Bé Bin 5 tuổi khóc thét, không chịu cho tiêm. Mẹ bé cũng đang lo lắng.', opts: [
      ['Ngồi xuống ngang tầm bé, cho bé “khám” gấu bông trước', 'Bé tò mò, nín khóc và tự chìa tay ra. Mất thêm 3 phút, nhưng những lần sau bé không còn sợ em nữa.', 'dong_cam'],
      ['Giải thích từng bước cho mẹ để mẹ ôm bé giúp', 'Mẹ bình tĩnh lại nên bé cũng dịu theo. Người nhà là đồng đội rất quan trọng của điều dưỡng.', 'hop_tac'],
      ['Đổi sang chăm bé khác trước, 10 phút sau quay lại', 'Bé có thời gian nguôi. Em sắp xếp lại thứ tự công việc nên không bị trễ thuốc của ai.', 'binh_tinh']] },
    { time: '11:40', text: 'Em chuẩn bị phát thuốc thì thấy liều ghi trên phiếu cao hơn mọi khi.', opts: [
      ['Dừng lại, đối chiếu hồ sơ và gọi hỏi bác sĩ', 'Đúng là ghi nhầm! Nhờ em mà bé được an toàn. Trong y tế, “hỏi lại” là dũng cảm chứ không phải phiền phức.', 'can_than'],
      ['Nhờ chị điều dưỡng cùng ca kiểm tra chéo', 'Hai người cùng nhận ra điểm bất thường và báo bác sĩ. Kiểm tra chéo là quy tắc vàng của nghề.', 'hop_tac'],
      ['Tra lại liều chuẩn theo cân nặng của bé', 'Em phát hiện liều không khớp và báo bác sĩ sửa. Kiến thức của em vừa bảo vệ một em bé.', 'to_mo']] },
    { time: '18:30', text: 'Sắp hết ca, chân em mỏi nhừ. Một bà cụ hỏi đường tới phòng cháu, giọng run run.', opts: [
      ['Dắt bà tới tận phòng', 'Bà nắm tay em cảm ơn mãi. Có những việc không nằm trong bảng mô tả công việc nhưng làm nên nghề này.', 'dong_cam'],
      ['Chỉ đường rõ ràng và vẽ sơ đồ ra giấy', 'Bà tìm được phòng, còn giữ tờ giấy cho lần sau. Em vẫn kịp bàn giao ca đúng giờ.', 'sang_tao'],
      ['Nhờ bạn vừa vào ca đưa bà đi', 'Bà được giúp, em bàn giao ca đầy đủ. Biết chia việc giúp mình đi được đường dài với nghề.', 'hop_tac']] }],
    end: 'Điều dưỡng đi lại nhiều, trực đêm và chịu áp lực, nhưng mỗi ngày đều thấy mình có ích cho một con người cụ thể.' },
  { id: 'oto', title: 'Một ngày ở xưởng ô tô', intro: 'Em là kĩ thuật viên ở một xưởng dịch vụ. Hôm nay có 6 xe vào xưởng.', scenes: [
    { time: '08:00', text: 'Một chú kể xe “thỉnh thoảng kêu lạch cạch”, nhưng khi em lái thử thì xe chạy êm ru.', opts: [
      ['Hỏi kĩ: kêu lúc nào, đường gì, tốc độ bao nhiêu', 'Hóa ra chỉ kêu khi qua gờ giảm tốc. Em tìm ra ngay một khớp nối bị rơ. Hỏi đúng thì đỡ tháo nhầm.', 'to_mo'],
      ['Nâng xe lên, kiểm tra lần lượt từng chi tiết gầm', 'Mất 40 phút, nhưng em tìm ra khớp nối bị rơ và thêm một ống dầu sắp nứt.', 'can_than'],
      ['Lái thử lại nhiều cung đường khác nhau', 'Đến lần thứ ba thì tiếng kêu xuất hiện. Không vội kết luận chính là bản lĩnh nghề.', 'kien_tri']] },
    { time: '13:30', text: 'Một chiếc xe điện vào xưởng. Loại này em mới học lí thuyết, chưa tự sửa bao giờ.', opts: [
      ['Mở tài liệu hãng, làm đúng từng bước an toàn điện', 'Em ngắt nguồn cao áp đúng quy trình rồi mới làm. Với xe điện, an toàn luôn đứng trước tốc độ.', 'can_than'],
      ['Xin anh thợ cả cho làm cùng', 'Anh vừa làm vừa giảng. Sau buổi chiều, em tự tin hơn hẳn với xe điện.', 'hop_tac'],
      ['Nhận việc nhưng nói thật là mình cần thêm thời gian', 'Khách vui vẻ đợi vì em trung thực. Xe xong đúng hẹn mới.', 'tu_tin']] },
    { time: '16:45', text: 'Khách hỏi: “Có cần thay cả bộ phanh không cháu?” Thật ra phanh còn dùng tốt vài tháng nữa.', opts: [
      ['Nói thật là chưa cần, hẹn ngày kiểm tra lại', 'Khách bất ngờ rồi cười: “Từ nay chú chỉ mang xe tới đây.” Uy tín là thứ không mua được.', 'tu_tin'],
      ['Cho khách xem tận mắt độ mòn rồi để khách quyết', 'Khách hiểu và chọn thay sau. Ai cũng thích được tôn trọng như thế.', 'dong_cam'],
      ['Ghi lại số đo vào sổ theo dõi của xe', 'Lần sau chỉ cần nhìn sổ là biết phanh mòn nhanh hay chậm. Rất chuyên nghiệp!', 'can_than']] }],
    end: 'Nghề này cần khéo tay, chịu khó và học liên tục, vì xe ngày càng giống một chiếc máy tính có bánh. Em có thể bắt đầu học ngay sau lớp 9.' },
  { id: 'do-hoa', title: 'Một ngày của nhà thiết kế', intro: 'Em làm thiết kế ở một công ty nhỏ. Hôm nay khách cần áp phích cho hội chợ sách thiếu nhi.', scenes: [
    { time: '09:00', text: 'Khách chỉ nói: “Làm cho thật nổi bật và vui tươi nhé!” rồi cúp máy.', opts: [
      ['Gọi lại hỏi: ai sẽ xem, treo ở đâu, muốn họ làm gì', 'Khách nói thêm: treo ở cổng trường tiểu học. Nhờ thế em chọn chữ to, ít chữ. Hỏi rõ thì đỡ sửa mười lần.', 'to_mo'],
      ['Phác nhanh 3 ý tưởng khác hẳn nhau rồi gửi', 'Khách chọn ý tưởng chú voi đọc sách. Có hình để nhìn, ai cũng dễ nói điều mình muốn.', 'sang_tao'],
      ['Ra hiệu sách xem trẻ em thích bìa nào', 'Em nhận ra các bé mê nhân vật có mắt to. Quan sát người thật luôn cho ý tưởng thật.', 'dong_cam']] },
    { time: '14:00', text: 'Khách phản hồi: “Anh chưa thích lắm, nhưng không biết vì sao.” Đây là lần sửa thứ tư.', opts: [
      ['Hít sâu, đưa 2 bản khác nhau để khách so sánh', 'Khách chỉ ngay: “Bản này! Màu ấm hơn.” Em biến lời chê mơ hồ thành thông tin dùng được.', 'binh_tinh'],
      ['Nhờ đồng nghiệp nhìn giúp với con mắt mới', 'Bạn ấy phát hiện tiêu đề bị chìm. Sửa 5 phút, khách duyệt luôn.', 'hop_tac'],
      ['Giải thích lí do của từng lựa chọn thiết kế', 'Khách hiểu ra và chỉ xin đổi một chi tiết. Biết bảo vệ ý tưởng một cách lịch sự là kĩ năng lớn.', 'tu_tin']] },
    { time: '17:20', text: 'Sắp gửi in 500 tờ. Em mệt và muốn bấm gửi luôn cho xong.', opts: [
      ['Đọc to từng chữ một lần cuối', 'Em phát hiện ngày hội chợ bị sai! Hai phút kiểm tra cứu được 500 tờ giấy.', 'can_than'],
      ['In thử một tờ, dán lên tường nhìn từ xa', 'Chữ nhỏ quá, em phóng to thêm. Thứ đẹp trên màn hình chưa chắc đẹp trên tường.', 'sang_tao'],
      ['Nhờ một bạn chưa từng xem kiểm tra giúp', 'Bạn ấy thấy ngay lỗi chính tả em đã lướt qua mười lần.', 'hop_tac']] }],
    end: 'Thiết kế không chỉ là vẽ đẹp mà là giải quyết vấn đề bằng hình ảnh. AI vẽ nhanh, nhưng hiểu con người muốn gì thì vẫn cần em.' },
  { id: 'lap-trinh', title: 'Một ngày săn lỗi của lập trình viên', intro: 'Em viết ứng dụng đặt cơm cho học sinh. Sáng nay, 200 bạn không đặt được cơm.', scenes: [
    { time: '07:50', text: 'Tin nhắn phàn nàn đến dồn dập. Còn hai tiếng nữa là nhà bếp chốt suất.', opts: [
      ['Báo cho mọi người biết em đang xử lí, rồi mới tìm lỗi', 'Mọi người bớt lo và thôi gọi điện, em có khoảng lặng để suy nghĩ.', 'binh_tinh'],
      ['Xem lại: từ hôm qua tới nay có gì thay đổi?', 'Tối qua có một bản cập nhật. Em khoanh vùng được lỗi chỉ trong 10 phút.', 'to_mo'],
      ['Nhờ một bạn cùng nhóm lập danh sách đặt cơm tạm bằng tay', 'Nhà bếp vẫn đủ số suất. Giải quyết việc của con người trước, việc của máy sau.', 'hop_tac']] },
    { time: '09:10', text: 'Em tìm ra lỗi: ứng dụng bị treo với những bạn có tên chứa chữ “Đ”.', opts: [
      ['Viết bài kiểm tra với đủ loại tên trước khi sửa', 'Em phát hiện thêm lỗi với tên rất dài. Sửa một lần được cả hai.', 'can_than'],
      ['Tìm hiểu tận gốc vì sao chữ “Đ” gây lỗi', 'Em hiểu cách máy tính lưu tiếng Việt. Từ nay sẽ không gặp lại lỗi này.', 'to_mo'],
      ['Thử nhiều cách, cách thứ năm thì chạy được', 'Bốn lần hỏng không vô ích: mỗi lần loại đi một khả năng.', 'kien_tri']] },
    { time: '15:00', text: 'Ứng dụng đã ổn. Một bạn khiếm thị nhắn: “Mình không dùng được vì nút không có tên đọc.”', opts: [
      ['Gọi hỏi bạn ấy dùng điện thoại như thế nào', 'Em sững người khi nghe bạn dùng máy bằng âm thanh. Em thêm tên đọc cho mọi nút.', 'dong_cam'],
      ['Tự nhắm mắt dùng thử ứng dụng của mình', 'Em không đặt nổi một suất cơm! Từ đó em thiết kế khác hẳn.', 'sang_tao'],
      ['Đề xuất cả nhóm dành một ngày để sửa phần này', 'Cả nhóm đồng ý. Ứng dụng tốt là ứng dụng không bỏ ai lại phía sau.', 'tu_tin']] }],
    end: 'Lập trình viên dành nhiều thời gian đọc, nghĩ và sửa lỗi hơn là gõ phím. Ai thích giải đố và không ngại sai sẽ thấy vui với nghề này.' },
  { id: 'ke-toan', title: 'Một ngày cuối tháng của kế toán', intro: 'Em là kế toán của một công ty bánh kẹo. Hôm nay phải khóa sổ tháng.', scenes: [
    { time: '08:30', text: 'Tổng tiền trên sổ lệch với tiền trong ngân hàng đúng 270.000 đồng.', opts: [
      ['Dò lại từng dòng, vì 270 chia hết cho 9', 'Mẹo nghề đấy! Lệch chia hết cho 9 thường do gõ đảo số: 630 thành 360. Em tìm ra sau 15 phút.', 'can_than'],
      ['Chia việc với bạn, mỗi người dò một nửa tháng', 'Hai người bốn mắt, tìm ra nhanh gấp đôi.', 'hop_tac'],
      ['Nghỉ 5 phút uống nước rồi dò lại từ cuối lên', 'Đổi cách nhìn là thấy ngay dòng sai. Đầu óc tỉnh táo quan trọng hơn cố quá.', 'binh_tinh']] },
    { time: '11:00', text: 'Anh trưởng phòng bán hàng nhờ: “Em ghi doanh thu tháng này cao lên một chút cho đẹp nhé.”', opts: [
      ['Từ chối nhẹ nhàng nhưng dứt khoát', '“Em không ghi sai được, nhưng em giúp anh làm báo cáo cho rõ hơn.” Anh ấy ngượng rồi cảm ơn em.', 'tu_tin'],
      ['Giải thích hậu quả với cả công ty nếu bị kiểm tra', 'Anh ấy hiểu ra và rút lại lời nhờ. Trung thực là tài sản lớn nhất của kế toán.', 'binh_tinh'],
      ['Báo cho kế toán trưởng để xin ý kiến', 'Chị trưởng phòng ủng hộ em. Việc khó thì không cần gánh một mình.', 'hop_tac']] },
    { time: '16:00', text: 'Giám đốc hỏi: “Loại kẹo nào nên ngừng làm?” Em có trong tay cả bảng số liệu.', opts: [
      ['Vẽ biểu đồ lãi, lỗ của từng loại cho dễ nhìn', 'Giám đốc nhìn 10 giây là quyết được. Con số biết nói khi em kể đúng cách.', 'sang_tao'],
      ['Hỏi thêm người bán xem vì sao kẹo dừa bán chậm', 'Hóa ra do bao bì khó mở chứ không phải vị. Em vừa cứu được một sản phẩm!', 'to_mo'],
      ['Kiểm tra số liệu 6 tháng, không chỉ một tháng', 'Kẹo dừa chỉ bán chậm vào mùa hè. Nhìn dài hơn thì quyết định đúng hơn.', 'kien_tri']] }],
    end: 'Kế toán hợp với người ngăn nắp, trung thực. Máy tính cộng rất nhanh, nhưng hiểu ý nghĩa con số và dám nói “không” là việc của em.' },
  { id: 'kinh-doanh', title: 'Ngày khai trương quán trà', intro: 'Em 22 tuổi, vừa mở một quán trà nhỏ bằng tiền tiết kiệm. Hôm nay khai trương.', scenes: [
    { time: '09:00', text: 'Trời mưa to. Đã một tiếng mà chưa có khách nào.', opts: [
      ['Đổi biển: “Trời mưa – tặng thêm trà gừng nóng”', 'Người trú mưa ghé vào, chụp ảnh tấm biển đăng lên mạng. Mưa thành ra có lợi.', 'sang_tao'],
      ['Tranh thủ luyện lại quy trình pha chế với nhân viên', 'Khi khách kéo đến lúc tạnh mưa, cả quán chạy trơn tru.', 'binh_tinh'],
      ['Mang trà mời hàng xóm xung quanh nếm thử', 'Cô bán bánh mì bên cạnh gợi ý bán chung: mua bánh giảm giá trà. Em có đối tác đầu tiên!', 'tu_tin']] },
    { time: '14:00', text: 'Một khách phàn nàn trà quá ngọt, nói to trước mặt nhiều người.', opts: [
      ['Xin lỗi, pha lại ngay theo ý khách', 'Khách dịu lại và khen cốc thứ hai. Cả quán nhìn thấy cách em cư xử.', 'binh_tinh'],
      ['Hỏi khách thích độ ngọt nào và ghi lại', 'Em nhận ra nhiều người cũng thích ít ngọt, liền thêm mục chọn độ ngọt vào thực đơn.', 'to_mo'],
      ['Mời khách ngồi, lắng nghe hết rồi mới giải thích', 'Khách kể hôm nay có chuyện buồn. Họ quay lại vào hôm sau.', 'dong_cam']] },
    { time: '21:30', text: 'Đóng cửa. Doanh thu 1,8 triệu đồng. Bạn em reo: “Lãi to rồi!”', opts: [
      ['Trừ hết chi phí rồi mới tính lãi', 'Trừ nguyên liệu, tiền nhà, lương… hôm nay còn lỗ 200.000 đồng. Biết sự thật thì mới sửa được.', 'can_than'],
      ['Ghi lại món nào bán chạy để mai chuẩn bị', 'Trà đào hết từ 4 giờ chiều. Ngày mai em nhập gấp đôi, bớt món ít người gọi.', 'kien_tri'],
      ['Họp nhanh 10 phút, hỏi nhân viên hôm nay vướng gì', 'Bạn phục vụ đề xuất đổi lối đi, nhờ thế hôm sau nhanh hơn hẳn. Người làm luôn có ý hay.', 'hop_tac']] }],
    end: 'Kinh doanh nhiều rủi ro và có những tháng không có lãi. Nhưng nếu em thích tự quyết định và học từ thất bại, đây là một con đường đáng thử.' }
];

// ---------- La bàn chọn đường ----------
export const PATHS = {
  thpt: { emoji: '🏫', name: 'THPT', next: ['Tìm hiểu điểm chuẩn vài năm gần đây của 2–3 trường em thích', 'Đặt điểm mục tiêu trong mục Kế hoạch ôn tập', 'Chọn sẵn một phương án dự phòng'] },
  thn: { emoji: '🧰', name: 'Trung học nghề', next: ['Hỏi cô hoặc tra trang của Sở GD&ĐT xem gần nhà em có trường nào dạy', 'Hỏi trường: học nghề gì, học ở đâu, học phí ra sao', 'Xin đến xem xưởng thực hành một buổi'] },
  gdtx: { emoji: '📘', name: 'Giáo dục thường xuyên', next: ['Đến thăm trung tâm gần nhà cùng bố mẹ', 'Hỏi tỉ lệ đỗ tốt nghiệp THPT những năm trước', 'Lập thời gian biểu tự học, vì con đường này cần tính tự giác'] },
  tc: { emoji: '🛠️', name: 'Trung cấp / học nghề', next: ['Chọn 2 nghề trong bộ thẻ nghề có nhãn “Sau lớp 9”', 'Hỏi trường: ra trường làm ở đâu, lương khởi điểm bao nhiêu', 'Trò chuyện với một người đang làm nghề đó'] }
};
/** Mỗi câu: hai phía; điểm cộng cho từng đường. */
export const COMPASS = [
  { q: 'Em học vào nhất khi…', a: ['Nghe giảng, đọc, làm bài tập nhiều môn', { thpt: 2, gdtx: 1 }], b: ['Tự tay làm ra một thứ gì đó', { thn: 2, tc: 2 }] },
  { q: 'Em đã hình dung nghề mình thích chưa?', a: ['Chưa rõ, em cần thêm thời gian khám phá', { thpt: 2, gdtx: 1 }], b: ['Khá rõ rồi, em muốn học luôn', { thn: 2, tc: 2 }] },
  { q: 'Em muốn đi làm khi nào?', a: ['Muộn hơn cũng được, em muốn học lâu dài', { thpt: 2, thn: 1 }], b: ['Càng sớm càng tốt', { tc: 2, thn: 1 }] },
  { q: 'Nghĩ tới một kì thi cạnh tranh, em…', a: ['Sẵn sàng dốc sức thử', { thpt: 2 }], b: ['Muốn con đường ít áp lực thi cử hơn', { gdtx: 2, thn: 1, tc: 1 }] },
  { q: 'Ba năm nữa, em muốn có trong tay…', a: ['Bằng THPT và kiến thức rộng', { thpt: 2, gdtx: 2 }], b: ['Một nghề làm được việc ngay', { thn: 2, tc: 2 }] },
  { q: 'Thời gian của em và gia đình…', a: ['Em có thể tập trung học cả ngày', { thpt: 1, thn: 1 }], b: ['Em cần lịch linh hoạt để phụ giúp gia đình', { gdtx: 2, tc: 1 }] },
  { q: 'Em học tốt hơn khi…', a: ['Có thầy cô, bạn bè nhắc nhở mỗi ngày', { thpt: 1, thn: 1 }], b: ['Tự sắp xếp việc học của mình', { gdtx: 2, tc: 1 }] },
  { q: 'Với em, đại học là…', a: ['Mục tiêu em đang hướng tới', { thpt: 2, gdtx: 1, thn: 1 }], b: ['Có nghề trước, học lên sau cũng được', { tc: 2, thn: 1 }] }
];
/** answers: mảng 'a' | 'b' | 'm' (ở giữa). Trả về các đường xếp theo mức hợp, kèm lí do. */
export function compassResult(answers) {
  const keys = Object.keys(PATHS); const got = {}; const max = {}; const why = {};
  keys.forEach((k) => { got[k] = 0; max[k] = 0; why[k] = []; });
  COMPASS.forEach((c, i) => {
    const [ta, wa] = c.a; const [tb, wb] = c.b; const x = answers[i];
    keys.forEach((k) => {
      const a = wa[k] || 0; const b = wb[k] || 0; max[k] += Math.max(a, b);
      got[k] += x === 'a' ? a : x === 'b' ? b : (a + b) / 2;
      if (x === 'a' && a === 2) why[k].push(ta); if (x === 'b' && b === 2) why[k].push(tb);
    });
  });
  return keys.map((k) => ({ key: k, ...PATHS[k], pct: Math.round((got[k] / max[k]) * 100), why: why[k] })).sort((x, y) => y.pct - x.pct);
}

// ---------- Phóng viên nghề nghiệp ----------
export const INTERVIEW = [
  '🌱 Hồi bằng tuổi cháu, cô/chú ước mơ làm gì? Vì sao cuối cùng lại chọn nghề này?',
  '⏰ Một ngày làm việc bình thường của cô/chú diễn ra thế nào?',
  '😊 Điều gì trong nghề làm cô/chú vui nhất?',
  '😓 Điều gì khó khăn nhất mà người ngoài không biết?',
  '🤖 Vài năm nay công nghệ, AI làm nghề này thay đổi ra sao?',
  '💬 Nếu khuyên một học sinh lớp 9 thích nghề này, cô/chú sẽ nói gì?'
];

// ---------- Hộ chiếu ----------
/** Các con dấu; has(c) nhận dữ liệu hướng nghiệp của học sinh. */
export const STAMPS = [
  { id: 'hieu-minh', emoji: '🧩', name: 'Hiểu mình', hint: 'Làm trắc nghiệm Holland', tab: 'trac-nghiem', has: (c) => !!c.riasec },
  { id: 'suu-tam', emoji: '🃏', name: 'Sưu tầm nghề', hint: 'Thích ít nhất 5 thẻ nghề', tab: 'the-nghe', has: (c) => (c.saved || []).length >= 5 },
  { id: 'lam-thu', emoji: '🎬', name: 'Làm thử', hint: 'Sống thử một ngày trong nghề', tab: 'mot-ngay', has: (c) => (c.done || []).some((x) => x.startsWith('ngay:')) },
  { id: 'la-ban', emoji: '🧭', name: 'Có la bàn', hint: 'Dùng la bàn chọn đường', tab: 'con-duong', has: (c) => (c.done || []).includes('la-ban') },
  { id: 'phong-vien', emoji: '🎙️', name: 'Phóng viên', hint: 'Phỏng vấn một người về nghề của họ', tab: 'uoc-mo&o=phong-van', has: (c) => !!c.interview?.job },
  { id: 'uoc-mo', emoji: '💭', name: 'Dám ước mơ', hint: 'Viết ra nghề em mơ ước', tab: 'uoc-mo', has: (c) => !!c.dreamJob },
  { id: 'ke-hoach', emoji: '🎯', name: 'Có kế hoạch', hint: 'Đặt điểm mục tiêu hoặc thêm việc cần ôn', tab: 'ke-hoach', has: (c) => c.targetScore != null || (c.tasks || []).length > 0 },
  { id: 'tuong-lai', emoji: '💌', name: 'Hẹn tương lai', hint: 'Viết thư cho chính mình', tab: 'uoc-mo&o=thu', has: (c) => (c.done || []).includes('thu') }
];

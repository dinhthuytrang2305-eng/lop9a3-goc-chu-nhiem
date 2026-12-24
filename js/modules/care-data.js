// Nội dung cho mục Tư vấn tâm lí và Khi em cần: cảm xúc, công cụ, góc nhìn, tình huống, tín hiệu, gợi ý mở lời.
// Viết cho học sinh lớp 9: không phán xét, không hứa giữ bí mật tuyệt đối, chuyện nguy hiểm luôn hướng tới người lớn tin cậy và 111.

// ---------- Trạm sạc ----------
export const TOOLS = {
  tho: { emoji: '🫁', name: 'Thở hộp', time: '2 phút', desc: 'Thở theo quả bóng để tim đập chậm lại.', href: '#/tam-li?tab=hit-tho' },
  neo: { emoji: '⚓', name: 'Thả neo 5-4-3-2-1', time: '2 phút', desc: 'Dùng năm giác quan kéo mình về hiện tại.' },
  thuyen: { emoji: '⛵', name: 'Thả thuyền giấy', time: '1 phút', desc: 'Viết nỗi lo ra, gấp thành thuyền rồi thả trôi đi.' },
  goc: { emoji: '🔄', name: 'Đổi góc nhìn', time: '2 phút', desc: 'Lật một suy nghĩ nặng nề để xem mặt còn lại.' },
  hu: { emoji: '🫙', name: 'Hũ điều vui', time: '1 phút', desc: 'Cất điều vui nhỏ, hôm nào buồn thì lắc hũ lấy ra.' },
  phut5: { emoji: '⏱️', name: 'Gỡ rối 5 phút', time: '5 phút', desc: 'Việc chất đống? Chọn một việc, làm đúng 5 phút.' },
  gian: { emoji: '🙆', name: 'Giãn cơ 1 phút', time: '1 phút', desc: 'Sáu động tác ngay tại chỗ ngồi.' },
  the: { emoji: '🪪', name: 'Thẻ bình an', time: '3 phút', desc: 'Lập sẵn những điều giúp em ổn hơn khi khó khăn.' }
};
/** Cảm xúc → từ gọi tên cụ thể → công cụ phù hợp. */
export const FEELINGS = [
  { id: 'lo', emoji: '😰', name: 'Lo lắng', words: ['Hồi hộp', 'Sợ bị chê', 'Sợ làm người khác thất vọng', 'Bất an không rõ vì sao'], say: 'Lo lắng là chuông báo của não: nó thấy có chuyện quan trọng với em. Chuông kêu to không có nghĩa là chuyện xấu sẽ xảy ra.', tools: ['tho', 'neo', 'thuyen'] },
  { id: 'gian', emoji: '😡', name: 'Tức giận', words: ['Bực bội', 'Thấy bất công', 'Bị xúc phạm', 'Muốn bùng nổ'], say: 'Giận không xấu. Nó báo rằng có ranh giới của em vừa bị chạm tới. Mình để cơ thể nguội bớt rồi hãy nói hoặc nhắn tin.', tools: ['gian', 'tho', 'thuyen'] },
  { id: 'buon', emoji: '😢', name: 'Buồn', words: ['Thất vọng', 'Tủi thân', 'Nhớ một người', 'Trống rỗng'], say: 'Buồn cần được đi qua, không cần phải giấu. Khóc cũng là một cách cơ thể tự chăm sóc.', tools: ['hu', 'goc', 'the'] },
  { id: 'co-don', emoji: '🍂', name: 'Cô đơn', words: ['Bị bỏ rơi', 'Thấy mình khác mọi người', 'Không ai hiểu', 'Mất một người bạn'], say: 'Rất nhiều bạn cùng tuổi cũng thấy vậy nhưng không nói ra. Cảm giác này sẽ thay đổi, nhất là khi em kể với một người.', tools: ['the', 'hu', 'goc'] },
  { id: 'met', emoji: '🪫', name: 'Cạn pin', words: ['Thiếu ngủ', 'Mất tập trung', 'Chán, không muốn làm gì', 'Kiệt sức'], say: 'Điện thoại hết pin thì phải sạc, em cũng vậy. Nghỉ đúng cách không phải là lười.', tools: ['gian', 'tho', 'phut5'] },
  { id: 'ap-luc', emoji: '📚', name: 'Quá tải học tập', words: ['Sợ thi trượt', 'Bài chất đống', 'Bị so sánh', 'Không biết bắt đầu từ đâu'], say: 'Khi mọi việc dồn lại, não thấy chúng như một ngọn núi. Mình chỉ cần chọn một viên đá nhỏ để nhấc trước.', tools: ['phut5', 'goc', 'neo'] }
];
export const GROUND = [
  [5, '👀', 'thứ em NHÌN thấy', 'VD: cửa sổ, cái bút, đám mây…'], [4, '🖐️', 'thứ em CHẠM được', 'VD: mặt bàn mát, vải áo…'],
  [3, '👂', 'âm thanh em NGHE thấy', 'VD: tiếng quạt, tiếng xe…'], [2, '👃', 'mùi em NGỬI thấy', 'VD: mùi sách, mùi mưa…'], [1, '👅', 'vị em NẾM được', 'VD: ngụm nước, vị kẹo…']
];
export const STRETCH = [
  ['🙆', 'Vươn hai tay lên cao, hít thật sâu'], ['🙂', 'Nghiêng đầu nhẹ sang trái, rồi sang phải'], ['🤷', 'Nhún vai lên sát tai, thả xuống thật nhanh'],
  ['🤗', 'Tự ôm lấy mình, xoay người nhẹ hai bên'], ['✊', 'Nắm chặt hai bàn tay 5 giây rồi thả lỏng'], ['👀', 'Nhìn ra xa, chớp mắt chậm 10 lần']
];
/** [suy nghĩ nặng nề, câu hỏi để nghĩ lại, góc nhìn khác] */
export const THOUGHTS = [
  ['Thi trượt là hết đời mình.', 'Có ai em biết từng trượt một kì thi mà giờ vẫn ổn không?', 'Kì thi này quan trọng, nhưng nó là một ngã rẽ chứ không phải cửa cuối. Mình còn nhiều đường khác để đi tiếp.'],
  ['Mình dốt, học mãi không vào.', 'Có phần nào của môn này tháng trước em chưa biết mà nay đã biết?', 'Mình CHƯA giỏi phần này. Có thể cách học chưa hợp, mình thử hỏi thầy cô hoặc đổi cách ôn.'],
  ['Ai cũng giỏi hơn mình.', 'Em đang so với cả con người họ, hay chỉ với phần họ khoe ra?', 'Mỗi người đi một tốc độ. Mình so với chính mình tháng trước thì công bằng hơn.'],
  ['Bạn không trả lời tin nhắn, chắc bạn ghét mình.', 'Còn những lí do nào khác khiến bạn chưa trả lời?', 'Có thể bạn bận, hết pin hoặc đang mệt. Mai gặp mình hỏi thẳng một câu nhẹ nhàng.'],
  ['Bố mẹ mắng vì không thương mình.', 'Đằng sau lời mắng, bố mẹ đang lo điều gì?', 'Lời mắng làm mình đau, điều đó là thật. Có thể bố mẹ lo mà chưa biết cách nói. Mình có thể kể cho bố mẹ biết mình cảm thấy thế nào.'],
  ['Mình xấu, ai cũng để ý.', 'Hôm qua bạn ngồi cạnh em mặc gì? Em có nhớ không?', 'Mọi người bận lo cho bản thân họ hơn mình tưởng. Cơ thể tuổi này đang thay đổi, và nó vẫn đang giúp mình sống mỗi ngày.'],
  ['Mình phải làm mọi thứ thật hoàn hảo.', 'Nếu chỉ đạt 8 phần 10 thì chuyện gì thật sự xảy ra?', 'Làm xong ở mức tốt rồi nghỉ ngơi còn hơn cố hoàn hảo mà kiệt sức.'],
  ['Kể ra chỉ làm phiền người khác.', 'Nếu bạn thân gặp chuyện như em, em có thấy phiền khi bạn kể không?', 'Người thương mình muốn được biết. Nhờ giúp đỡ là một việc can đảm.']
];
/** Các phần của Thẻ bình an. */
export const SAFE_CARD = [
  ['signs', '🌧️ Dấu hiệu cho em biết mình sắp quá tải', 'VD: cáu với em, bỏ ăn, nằm lướt điện thoại mãi'],
  ['calm', '🌿 Những điều giúp em dịu lại', 'VD: nghe nhạc, tắm nước ấm, ra sân đá bóng'],
  ['people', '🧑‍🤝‍🧑 Người em có thể gọi (ghi cả số điện thoại)', 'VD: mẹ – 09…, cô chủ nhiệm, bạn Lan'],
  ['line', '💬 Một câu em muốn nhắc mình', 'VD: Chuyện này rồi sẽ qua, mình từng vượt qua rồi']
];
export const JOY_HINTS = ['Một món ngon hôm nay', 'Một câu nói dễ thương em nghe được', 'Một việc em làm được dù nhỏ', 'Người khiến em cười hôm nay', 'Một điều đẹp trên đường tới trường'];

// ---------- Nếu là em… ----------
// opts: [mức, em làm gì, điều có thể xảy ra]; mức: 2 nên làm, 1 tạm ổn, 0 coi chừng.
export const SCENES = [
  { id: 'nhom-chat', emoji: '💬', title: 'Bị nói xấu trong nhóm chat', text: 'Em được một bạn gửi ảnh chụp màn hình: trong một nhóm không có em, mấy bạn cùng lớp đang chế ảnh và cười nhạo em.', opts: [
    [2, 'Chụp lại làm bằng chứng, không cãi trong nhóm, kể với người lớn tin cậy', 'Em có bằng chứng và có người đứng về phía mình. Chuyện được giải quyết sớm, không lan rộng thêm.'],
    [1, 'Nhắn riêng cho một bạn trong nhóm: “Mình buồn vì chuyện đó, bạn gỡ giúp mình được không?”', 'Có khi bạn ấy nhận ra và gỡ xuống. Nếu không có tác dụng, em vẫn cần báo người lớn.'],
    [0, 'Lập nhóm khác để nói xấu lại', 'Em hả giận được một lúc, nhưng giờ cả hai bên đều sai và chuyện kéo dài hơn. Người thiệt nhất vẫn là em.']],
    say: '“Em bị các bạn chế ảnh trong nhóm chat. Em có ảnh chụp lại đây. Em cần cô giúp ạ.”', tip: 'Bị bắt nạt không phải lỗi của em.' },
  { id: 'thuoc-la', emoji: '🚭', title: 'Bạn đưa thuốc lá điện tử', text: 'Tan học, một nhóm bạn đưa em thuốc lá điện tử: “Thử một hơi đi, có mùi trái cây thôi mà. Không dám à?”', opts: [
    [2, 'Từ chối ngắn gọn rồi rời đi: “Không, tớ không thích. Tớ về đây.”', 'Không cần giải thích dài. Càng nói ít, càng khó bị cãi lại. Bạn thật sự sẽ tôn trọng em.'],
    [1, 'Lấy cớ: “Bố tớ đang đợi ngoài cổng.”', 'Em thoát được lần này, và như thế là ổn. Lần sau, thử nói thẳng để không bị rủ tiếp.'],
    [0, 'Thử một hơi cho khỏi bị chê', 'Thuốc lá điện tử có thể chứa nicotin gây nghiện và cả chất cấm trộn vào. Ở Việt Nam, sản phẩm này đã bị cấm từ năm 2025.']],
    say: '“Không, cảm ơn. Tớ không hút.” (nói một lần, nhìn thẳng, bước đi)', tip: 'Người ép em chứng minh lòng dũng cảm bằng điều có hại không phải là người dũng cảm.' },
  { id: 'diem-kem', emoji: '📉', title: 'Điểm kém, sợ về nhà', text: 'Bài kiểm tra Toán được 3 điểm. Bố mẹ từng nói điểm kém thì đừng về nhà nữa. Tan học, em cứ đứng mãi ở cổng trường.', opts: [
    [2, 'Tự kể với bố mẹ trước, kèm kế hoạch sửa', 'Bố mẹ có thể vẫn buồn, nhưng thấy em có trách nhiệm. Nghe từ em luôn dễ chịu hơn nghe từ người khác.'],
    [2, 'Nhờ cô nói chuyện với bố mẹ giúp', 'Cô có thể giúp bố mẹ hiểu em đang cố gắng thế nào. Nếu em sợ bị đánh, hãy nói rõ điều đó với cô.'],
    [0, 'Giấu bài hoặc không về nhà', 'Nỗi sợ sẽ lớn hơn mỗi ngày, còn ở ngoài một mình thì không an toàn. Nếu em không dám về, hãy gọi cho cô, người thân hoặc 111.']],
    say: '“Con được 3 điểm Toán. Con buồn lắm. Con sai ở phần này, con định mỗi tối ôn 20 phút. Bố mẹ giúp con nhé.”', tip: 'Điểm số đo một bài kiểm tra, không đo giá trị của em.' },
  { id: 'bi-mat', emoji: '🆘', title: 'Bí mật quá nặng của bạn', text: 'Đêm khuya, bạn thân nhắn cho em: “Tớ không muốn sống nữa. Cậu hứa đừng kể với ai nhé.”', opts: [
    [2, 'Ở bên bạn qua điện thoại và báo ngay cho người lớn', 'Em nói: “Tớ thương cậu nên tớ không giữ bí mật này được.” Bạn có thể giận một lúc, nhưng bạn được giúp. Đây là điều dũng cảm nhất em làm cho bạn.'],
    [1, 'Khuyên bạn tự gọi 111', 'Đúng hướng rồi, nhưng lúc này bạn có thể không đủ sức gọi. Em hãy gọi 111 hoặc báo người lớn thay bạn.'],
    [0, 'Giữ lời hứa và tự mình an ủi bạn', 'Chuyện này quá sức với một người, dù em thương bạn đến đâu. Bí mật liên quan đến tính mạng thì không cần giữ.']],
    say: '“Bạn em nhắn là không muốn sống nữa. Em lo lắm. Cô giúp bạn ngay với ạ.”', tip: 'Gọi 111 bất cứ lúc nào, kể cả nửa đêm. Nếu bạn đang nguy hiểm ngay lúc này, gọi 115.', urgent: true },
  { id: 'nguoi-la', emoji: '🎭', title: 'Người lạ xin ảnh riêng tư', text: 'Một người quen trên mạng nói chuyện rất dễ mến. Hôm nay người đó xin em ảnh riêng tư, rồi dọa: “Không gửi thì tao đăng mấy ảnh cũ của mày.”', opts: [
    [2, 'Không gửi thêm, chụp lại tin nhắn, chặn và kể ngay với người lớn', 'Kẻ dọa nạt sợ nhất là em kể ra. Bố mẹ, thầy cô, 111 và công an có thể giúp em. Em không có lỗi.'],
    [1, 'Chặn tài khoản rồi im lặng', 'Chặn là đúng. Nhưng nên kể với một người lớn, vì người đó có thể lập tài khoản khác hoặc đang dọa cả bạn khác.'],
    [0, 'Gửi ảnh hoặc chuyển tiền cho yên chuyện', 'Họ gần như luôn đòi thêm. Nếu em đã lỡ gửi, vẫn chưa muộn: dừng lại và kể ngay với người lớn.']],
    say: '“Có người trên mạng đang dọa em. Em sợ. Em cần người lớn giúp ngay ạ.”', tip: 'Dù em đã lỡ gửi gì, lỗi thuộc về người đe dọa em.', urgent: true },
  { id: 'so-sanh', emoji: '⚖️', title: '“Nhìn con nhà người ta kìa!”', text: 'Trong bữa cơm, bố lại nói: “Con bác Hai được giải tỉnh, còn mày suốt ngày cắm mặt vào điện thoại.” Em nghẹn, không nuốt nổi cơm.', opts: [
    [2, 'Đợi lúc bình tĩnh, nói cảm xúc của mình bằng câu bắt đầu với “Con…”', 'Câu “Con buồn khi…” dễ được lắng nghe hơn câu “Bố lúc nào cũng…”. Có thể cần vài lần, đừng nản.'],
    [1, 'Viết ra giấy hoặc nhắn tin cho bố mẹ', 'Có những điều viết dễ hơn nói. Đây là khởi đầu tốt.'],
    [0, 'Bỏ bát đứng dậy, sập cửa', 'Cơn giận là thật, nhưng bố mẹ chỉ nhìn thấy cánh cửa chứ không thấy nỗi buồn của em.']],
    say: '“Con biết bố muốn con tốt hơn. Nhưng khi bị so sánh, con thấy mình cố bao nhiêu cũng không đủ.”', tip: 'Mỗi cái cây ra hoa vào một mùa khác nhau.' },
  { id: 'chon-truong', emoji: '🧭', title: 'Bố mẹ chọn trường, em muốn đường khác', text: 'Bố mẹ muốn em thi trường THPT top đầu. Em lại thích học nghề bếp, nhưng sợ nói ra thì cả nhà cãi nhau.', opts: [
    [2, 'Chuẩn bị thông tin rồi mời bố mẹ nói chuyện', 'Em kể vì sao thích, học ở đâu, học bao lâu, sau này làm gì. Có thông tin, cuộc nói chuyện bớt cảm tính hẳn.'],
    [2, 'Nhờ cô cùng nói chuyện với gia đình', 'Có người thứ ba hiểu em và hiểu các con đường, bố mẹ dễ lắng nghe hơn.'],
    [0, 'Im lặng rồi cố tình làm bài thi kém', 'Bố mẹ chỉ thấy em thi trượt, không thấy ước mơ của em. Em mất đi lựa chọn chứ không có thêm.']],
    say: '“Con muốn bố mẹ nghe con nói hết đã, rồi mình cùng tính nhé.”', tip: 'Dùng mục Hướng nghiệp để chuẩn bị: thẻ nghề, la bàn và bài phỏng vấn sẽ giúp em có lí lẽ.' },
  { id: 'thich', emoji: '💘', title: 'Thích một bạn mà bạn không thích lại', text: 'Em nói với một bạn là em thích bạn ấy. Bạn trả lời: “Tớ chỉ coi cậu là bạn thôi.” Hôm sau em không muốn đến lớp.', opts: [
    [2, 'Tôn trọng câu trả lời, cho mình thời gian buồn', 'Em đã rất can đảm. Buồn vài tuần là bình thường. Giữ khoảng cách một chút sẽ dễ chịu hơn.'],
    [1, 'Kể với một người bạn kín miệng', 'Kể ra sẽ nhẹ lòng. Nhớ dặn bạn đừng kể tiếp, để cả hai không bị trêu.'],
    [0, 'Nhắn liên tục để bạn đổi ý', 'Dù em rất thích bạn ấy, nhắn dồn dập làm bạn thấy sợ. “Không” nghĩa là không.']],
    say: '“Cảm ơn cậu đã nói thật. Tớ hơi buồn, nhưng tớ tôn trọng cậu.”', tip: 'Bị từ chối tình cảm không có nghĩa là em không đáng được yêu mến.' }
];
export const LEVELS = { 2: ['✅', 'Cách này giúp được em', 'good'], 1: ['🟡', 'Tạm ổn, nhưng…', 'mid'], 0: ['⚠️', 'Coi chừng', 'bad'] };

// ---------- Khi em cần: tín hiệu một chạm ----------
export const SIGNALS = [
  { id: 'khong-on', emoji: '🌧️', title: 'Hôm nay em không ổn', text: 'Hôm nay em không ổn lắm. Em chỉ muốn cô biết, cô chưa cần trả lời ngay đâu ạ.', topic: 'ban_than', level: 'tam_su' },
  { id: '5-phut', emoji: '👂', title: 'Cho em xin 5 phút', text: 'Em cần được lắng nghe. Cô gặp riêng em 5 phút được không ạ?', topic: 'ban_than', level: 'gap_som' },
  { id: 'duoi-bai', emoji: '📚', title: 'Em đang đuối một môn', text: 'Em đang đuối một môn học mà ngại hỏi trên lớp. Cô giúp em với ạ.', topic: 'hoc_tap', level: 'tam_su' },
  { id: 'ban-be', emoji: '🤝', title: 'Chuyện bạn bè khó xử', text: 'Em với bạn đang có chuyện khó xử. Em cần cô góp ý ạ.', topic: 'ban_be', level: 'tam_su' },
  { id: 'o-nha', emoji: '🏠', title: 'Nhà em có chuyện', text: 'Nhà em đang có chuyện không vui. Mấy hôm tới có thể em sẽ ít tập trung, mong cô hiểu cho em.', topic: 'gia_dinh', level: 'tam_su' },
  { id: 'bi-lam-phien', emoji: '🛑', title: 'Em bị bắt nạt, làm phiền', text: 'Em đang bị bắt nạt hoặc bị làm phiền. Em cần cô giúp ạ.', topic: 'bat_nat', level: 'gap_som' },
  { id: 'lo-cho-ban', emoji: '👀', title: 'Em lo cho một bạn', text: 'Em thấy một bạn đang không ổn mà bạn ấy không dám nói. Em muốn kể với cô.', topic: 'ban_be', level: 'gap_som' },
  { id: 'chuyen-vui', emoji: '🌟', title: 'Em có chuyện vui', text: 'Hôm nay em có chuyện vui, em muốn khoe với cô ạ!', topic: 'khac', level: 'tam_su' }
];
/** Điều học sinh mong ở cô; được ghi ở đầu thư để cô biết cách trả lời. */
export const WISHES = [
  ['nghe', '👂 Chỉ lắng nghe em'], ['khuyen', '💡 Cho em lời khuyên'], ['gap', '🤝 Gặp riêng em'], ['noi', '🗣️ Nói chuyện giúp em với người khác'], ['kin', '🤫 Tạm chưa nói với ai']
];
export const OPENERS = {
  hoc_tap: ['Dạo này em học không vào, em thấy…', 'Em sợ kì thi sắp tới vì…', 'Có một môn em không theo kịp là…'],
  ban_be: ['Em với bạn từng rất thân, nhưng gần đây…', 'Ở lớp, em thấy mình bị…', 'Em không biết nên nói với bạn thế nào về…'],
  gia_dinh: ['Ở nhà em dạo này…', 'Em ước bố mẹ hiểu rằng…', 'Mỗi lần về nhà, em thấy…'],
  ban_than: ['Em không biết gọi cảm giác này là gì, nhưng…', 'Dạo này em hay nghĩ về…', 'Điều em chưa kể với ai là…'],
  bat_nat: ['Chuyện bắt đầu từ khi…', 'Người làm em sợ là…', 'Chuyện này đã xảy ra mấy lần rồi, lần gần nhất…'],
  khac: ['Em không biết bắt đầu từ đâu, nhưng…', 'Có một chuyện em muốn hỏi cô…', 'Cô ơi, nếu cô là em thì…']
};
/** Câu mở đầu gợi ý cho cô khi trả lời thư. */
export const REPLIES = [
  ['💛 Cảm ơn em', 'Cảm ơn em đã tin và kể với cô. Chuyện này chắc đã làm em nặng lòng lắm. '],
  ['⏰ Cô sẽ trả lời kĩ', 'Cô đã đọc thư của em rồi. Cô muốn trả lời em thật kĩ nên tối nay cô viết tiếp nhé. '],
  ['🤝 Hẹn gặp', 'Cô muốn gặp em để nghe kĩ hơn. Em thấy giờ ra chơi hay cuối buổi học thì thoải mái hơn? '],
  ['👂 Hỏi thêm', 'Em kể thêm cho cô được không: chuyện này bắt đầu từ khi nào, và lúc nào em thấy khó chịu nhất? '],
  ['🛡️ An toàn', 'Điều quan trọng nhất với cô lúc này là em được an toàn. Hiện giờ em đang ở đâu, có ai ở cạnh em không? ']
];

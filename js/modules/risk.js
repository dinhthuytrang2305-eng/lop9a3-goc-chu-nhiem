// Nhận diện từ ngữ đáng lo trong thư "Khi em cần" và khung hỗ trợ "Em không một mình".
import { html, normalizeVN } from './ui.js';

// Mẫu có dấu (so khớp trên chữ thường).
const PATTERNS = {
  'Tự làm hại / ý nghĩ tự tử': [
    /tự\s*tử/, /tự\s*sát/, /tự\s*vẫn/, /muốn\s*chết/, /chết\s*đi\s*cho/, /không\s*muốn\s*sống/, /chán\s*sống/, /kết\s*thúc\s*(cuộc\s*đời|tất\s*cả|mọi\s*thứ)/,
    /tự\s*(làm\s*)?(hại|đau)/, /rạch\s*tay/, /cắt\s*tay/, /nhảy\s*(lầu|cầu|sông)/, /uống\s*thuốc\s*(ngủ|chuột|sâu)/, /treo\s*cổ/,
    /biến\s*mất\s*mãi\s*mãi/, /không\s*ai\s*cần\s*(mình|em|tớ)/, /sống\s*làm\s*gì/
  ],
  'Bị bạo lực': [/bị\s*(đánh(?!\s*giá)|đá|tát|đấm|bóp\s*cổ)/, /đánh\s*đập/, /bạo\s*(hành|lực)/, /hành\s*hạ/, /đe\s*d[ọo]a\s*(giết|đánh)/, /đánh\s*em/, /bị\s*nhốt/],
  'Bị xâm hại': [/xâm\s*hại/, /sờ\s*soạng/, /quấy\s*rối/, /hiếp/, /cưỡng\s*(bức|ép)/, /động\s*chạm\s*(vào\s*)?(người|chỗ)/, /bắt\s*(em\s*)?cởi/, /ảnh\s*nóng/, /chụp\s*ảnh\s*(khỏa|khoả)\s*thân/],
  'Bỏ nhà': [/bỏ\s*nhà/, /trốn\s*(khỏi\s*)?nhà/, /bỏ\s*đi\s*khỏi\s*nhà/, /không\s*muốn\s*về\s*nhà/],
  'Bị bắt nạt / đe dọa': [/bị\s*bắt\s*nạt/, /tống\s*tiền/, /bị\s*đe\s*d[ọo]a/, /tung\s*ảnh/, /phát\s*tán\s*ảnh/, /bị\s*cô\s*lập/]
};
// Mẫu không dấu (khi học sinh gõ không dấu) – chỉ dùng cụm từ ít nhầm lẫn.
const PLAIN = {
  'Tự làm hại / ý nghĩ tự tử': [/\bmuon chet\b/, /\btu sat\b/, /\bkhong muon song\b/, /\bchan song\b/, /\brach tay\b/, /\bnhay lau\b/, /\btreo co\b/, /\btu lam hai\b/, /\btu hai ban than\b/],
  'Bị bạo lực': [/\bdanh dap\b/, /\bbao hanh\b/, /\bhanh ha\b/],
  'Bị xâm hại': [/\bxam hai\b/, /\bso soang\b/, /\bhiep dam\b/, /\bquay roi\b/],
  'Bỏ nhà': [/\bbo nha di\b/, /\btron nha\b/, /\bkhong muon ve nha\b/],
  'Bị bắt nạt / đe dọa': [/\bbi bat nat\b/, /\btong tien\b/]
};

/** Trả về danh sách nhóm nguy cơ tìm thấy trong văn bản (rỗng nếu không có). */
export function riskCheck(text) {
  const lower = String(text || '').normalize('NFC').toLowerCase();
  const plain = normalizeVN(text).replace(/\s+/g, ' ');
  const found = new Set();
  for (const [cat, list] of Object.entries(PATTERNS)) if (list.some((r) => r.test(lower))) found.add(cat);
  for (const [cat, list] of Object.entries(PLAIN)) if (list.some((r) => r.test(plain))) found.add(cat);
  return [...found];
}

/** Khung hỗ trợ khẩn hiện ngay cho học sinh. */
export const safetyBox = (intro = 'Cô đã nhận được thư của em và sẽ đọc sớm nhất có thể.') => html`
  <div class="safe-box" role="alert">
    <h3>💛 Em không một mình</h3>
    <p>${intro} Ngay bây giờ, nếu em đang gặp nguy hiểm hoặc thấy quá sức chịu đựng, hãy gọi:</p>
    <a class="hotline" href="tel:111"><b>111</b><span><strong>Tổng đài quốc gia bảo vệ trẻ em</strong><br><small>Miễn phí · 24/7 · Không cần thẻ điện thoại</small></span></a>
    <a class="hotline" href="tel:115"><b>115</b><span><strong>Cấp cứu y tế</strong><br><small>Khi em hoặc ai đó bị thương, gặp nguy hiểm đến tính mạng</small></span></a>
    <p style="margin-top:12px"><b>Hãy tìm ngay một người lớn mà em tin tưởng</b> – bố mẹ, ông bà, thầy cô, cô tổng phụ trách, cô y tế – và nói: <i>“Con/em đang cần được giúp đỡ.”</i>
    Nếu em đang ở nơi không an toàn, hãy đi đến chỗ có đông người.</p>
  </div>`;

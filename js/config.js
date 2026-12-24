// =====================================================================
//  CẤU HÌNH – Lớp 9A3 – Góc chủ nhiệm
//  Cô chỉ cần sửa file này (và email trong firestore.rules).
// =====================================================================

// ⚠️ CẦN ĐIỀN (1): DÁN firebaseConfig VÀO ĐÂY
// Lấy ở Firebase Console → ⚙️ Project settings → General → Your apps → Web app
// → "SDK setup and configuration" → chọn "Config", rồi chép đè cả khối bên dưới.
export const firebaseConfig = {
  apiKey: 'DAN_API_KEY_VAO_DAY',
  authDomain: 'ten-du-an.firebaseapp.com',
  projectId: 'ten-du-an',
  storageBucket: 'ten-du-an.firebasestorage.app',
  messagingSenderId: '000000000000',
  appId: '1:000000000000:web:0000000000000000000000'
};

// ⚠️ CẦN ĐIỀN (2): GMAIL CỦA CÔ (tài khoản Google dùng làm quản trị – GVCN).
// Phải trùng tuyệt đối với email ghi trong file firestore.rules.
export const ADMIN_EMAIL = 'gmail-cua-co@gmail.com';

// Tên miền ảo để đổi mã đăng nhập (hs01, ph01…) thành email cho Firebase.
// Tên miền ".invalid" được dành riêng, không tồn tại thật nên không ai nhận được thư.
// Không cần sửa. Nếu sửa sau khi đã cấp tài khoản, các tài khoản cũ sẽ không đăng nhập được.
export const ACCOUNT_DOMAIN = 'lop9a3.invalid';

// Thông tin hiển thị mặc định (có thể đổi trong trang Cài đặt sau khi đăng nhập).
export const CLASS_NAME = '9A3';
export const APP_TITLE = 'Lớp 9A3 – Góc chủ nhiệm';

// Tiền tố mã đăng nhập: học sinh hs01, hs02…; phụ huynh ph01, ph02…
export const STUDENT_CODE_PREFIX = 'hs';
export const PARENT_CODE_PREFIX = 'ph';

/** true nếu cô chưa dán firebaseConfig thật. */
export const isConfigured = () =>
  !!firebaseConfig.apiKey && !/^DAN_|DÁN/.test(firebaseConfig.apiKey) && firebaseConfig.projectId !== 'ten-du-an';

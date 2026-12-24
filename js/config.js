// =====================================================================
//  CẤU HÌNH – Lớp 9A3 – Góc chủ nhiệm
//  Cô chỉ cần sửa file này (và email trong firestore.rules).
// =====================================================================

// (1) firebaseConfig của dự án – ĐÃ ĐIỀN. Chỉ sửa khi chuyển sang dự án Firebase khác.
// Lấy ở Firebase Console → ⚙️ Project settings → General → Your apps → Web app
// → "SDK setup and configuration" → chọn "Config", rồi chép đè cả khối bên dưới.
export const firebaseConfig = {
  apiKey: 'AIzaSyC17wfni1WCOGBfBzV312P9LxH4T8Sjcrg',
  authDomain: 'lop9a3-goc-chu-nhiem.firebaseapp.com',
  projectId: 'lop9a3-goc-chu-nhiem',
  storageBucket: 'lop9a3-goc-chu-nhiem.firebasestorage.app',
  messagingSenderId: '691632183392',
  appId: '1:691632183392:web:056fbeaebc52edc5c90b05'
};

// (2) Gmail quản trị (GVCN) – ĐÃ ĐIỀN.
// Phải trùng tuyệt đối với email ghi trong file firestore.rules.
export const ADMIN_EMAIL = 'dinhthuytrang2305@gmail.com';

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

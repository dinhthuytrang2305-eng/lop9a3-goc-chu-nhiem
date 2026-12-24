# Lớp 9A3 – Góc chủ nhiệm

Web quản lí lớp chủ nhiệm THCS dành cho **giáo viên chủ nhiệm (GVCN)**, **học sinh** và **phụ huynh**. Đây cũng là sản phẩm minh họa cho sáng kiến kinh nghiệm về công tác chủ nhiệm.

- Chạy hoàn toàn trên trình duyệt: HTML/CSS/JavaScript thuần (ES modules), không cần cài đặt hay build.
- Đăng tải miễn phí bằng **GitHub Pages**.
- Dữ liệu lưu trên **Firebase** gói **Spark (miễn phí)**: chỉ dùng *Authentication* và *Cloud Firestore*. Không dùng Cloud Storage, Cloud Functions hay dịch vụ nào cần gói trả phí (Blaze).
- Ảnh lớp được nén ngay trên máy (cạnh dài ≤ 1280px, JPEG ~0,7, < 300KB) rồi lưu vào Firestore, mỗi ảnh một tài liệu. Cô cũng có thể dán link ảnh Google Drive thay cho tải ảnh lên.

---

## Mục lục

1. [Chức năng](#1-chức-năng)
2. [Cấu trúc thư mục](#2-cấu-trúc-thư-mục)
3. [Cài đặt từng bước](#3-cài-đặt-từng-bước) (làm một lần, khoảng 30 phút)
4. [Bảng phân quyền: vai trò × dữ liệu × đọc/ghi](#4-bảng-phân-quyền-vai-trò--dữ-liệu--đọcghi)
5. [Bảo mật & quyền riêng tư](#5-bảo-mật--quyền-riêng-tư)
6. [Giới hạn của gói miễn phí, chỉ mục (index)](#6-giới-hạn-của-gói-miễn-phí-chỉ-mục-index)
7. [Hướng dẫn sử dụng (in được)](#7-hướng-dẫn-sử-dụng-in-được): GVCN · Học sinh · Phụ huynh
8. [Xử lí sự cố thường gặp](#8-xử-lí-sự-cố-thường-gặp)
9. [Dành cho người phát triển: chạy thử trên máy, kiểm thử](#9-dành-cho-người-phát-triển)

---

## 1. Chức năng

| Nhóm | Nội dung |
|---|---|
| **Trang chủ theo vai trò** | GVCN thấy việc cần làm hôm nay (vắng, thư mới, điểm chờ duyệt, đơn xin phép, cảnh báo cảm xúc…). Học sinh thấy nhiệt kế cảm xúc, bảng tin, thi đua, trực nhật, đếm ngược thi vào 10. Phụ huynh thấy tóm tắt tuần của con, lịch họp, nhận xét mới. |
| **Thi đua nề nếp** | Tiêu chí cộng/trừ; chấm nhanh; cán sự (lớp trưởng, tổ trưởng) nhập điểm ở trạng thái *chờ duyệt*; GVCN duyệt. Tự tính tổng; xếp hạng tuần/tháng/học kì; biểu đồ tiến bộ. Bảng xếp hạng **tổ** công khai; điểm trừ **từng em** chỉ em đó, phụ huynh em và GVCN xem được. |
| **Vinh danh** | Tự gợi ý Tổ xuất sắc tuần, Ngôi sao tháng, Học sinh tiến bộ; trình chiếu toàn màn hình có pháo giấy. |
| **Hồ sơ học sinh** | Thông tin chung, liên hệ phụ huynh, ghi chú riêng của GVCN (chỉ GVCN xem). |
| **Điểm danh** | Theo buổi: P (vắng có phép) / K (vắng không phép) / T (đi trễ), kèm lí do; thống kê tháng, cảnh báo vắng nhiều. |
| **Nhật ký chủ nhiệm** | Chỉ GVCN. |
| **Bảng tin** | Nhãn, đối tượng (cả lớp / học sinh / phụ huynh), ghim, đếm số người đã đọc. |
| **Lịch lớp** | Lịch tháng: kiểm tra, họp phụ huynh, hoạt động… |
| **Sổ liên lạc điện tử** | GVCN nhận xét, phụ huynh phản hồi. |
| **Đơn xin phép** | Phụ huynh gửi; GVCN duyệt thì **tự ghi vào điểm danh** (vắng có phép). |
| **Góc học sinh** | Hộp thư góp ý; Gương tốt việc tốt (đề cử → duyệt → thả tim); Bình chọn **ẩn danh**; Lớp mình: trực nhật, nội quy, ban cán sự, sinh nhật (chỉ ngày/tháng). |
| **Khi em cần** | Thư tâm sự theo chủ đề và mức độ. Gửi **có tên** (trò chuyện hai chiều) hoặc **ẩn danh** (nhận mã thư bí mật để quay lại xem cô trả lời). **Chỉ GVCN và người gửi đọc được**, cán sự lớp cũng không. Thư khẩn cấp hoặc có từ ngữ đáng lo được gắn **cờ đỏ** cho GVCN và hiện khung **"Em không một mình"** (111 – Tổng đài quốc gia bảo vệ trẻ em, miễn phí 24/7; 115 – cấp cứu; tìm người lớn tin cậy). |
| **Tư vấn tâm lí** | Nhiệt kế cảm xúc hằng ngày, biểu đồ cảm xúc cả lớp, cảnh báo khi một em buồn/lo lắng nhiều ngày liền; bài viết tự chăm sóc (áp lực thi cử, giấc ngủ, cơn giận, bắt nạt & bắt nạt qua mạng, an toàn trên mạng) – GVCN sửa được; bài thở 4-4-4-4; đặt lịch gặp tư vấn; danh bạ hỗ trợ. *Web không thay thế chuyên gia tâm lí.* |
| **Hướng nghiệp** | Trắc nghiệm Holland RIASEC (36 câu) → 3 nhóm nổi bật, biểu đồ radar, gợi ý nghề. Các con đường sau lớp 9 (THPT, GDTX, trung cấp/học nghề) – GVCN sửa được. Link tuyển sinh **chính thức của Sở GD&ĐT** do GVCN dán (web không ghi cứng ngày, chỉ tiêu). Đếm ngược thi vào 10 theo ngày GVCN đặt. Kế hoạch học tập cá nhân. "Ước mơ của em" + bảng tổng hợp cho GVCN. Phụ huynh xem được kết quả trắc nghiệm của con. |
| **Góc ảnh lớp** | Album; GVCN đăng thẳng, học sinh gửi ảnh chờ duyệt; xem lưới, phóng to, thả tim, bình luận ngắn, trình chiếu. Chỉ thành viên lớp xem được. |
| **Thống kê & minh chứng SKKN** | Biểu đồ theo tháng: điểm thi đua TB, tỉ lệ chuyên cần, số thư "Khi em cần" + thời gian phản hồi TB, tỉ lệ phụ huynh đọc thông báo, chỉ số cảm xúc lớp, tỉ lệ hoàn thành trắc nghiệm hướng nghiệp. So sánh **trước – sau** theo khoảng ngày chọn. Xuất CSV, in báo cáo. Trang **Giới thiệu sáng kiến** (tên, mục tiêu, biện pháp – GVCN tự nhập). |
| **Dữ liệu** | Nhập/xuất CSV (UTF-8 có BOM, mở được bằng Excel) cho danh sách học sinh, điểm thi đua, điểm danh. **Tạo dữ liệu mẫu** (40 học sinh ảo, 4 tổ, 8 tuần thi đua…) và **Xóa dữ liệu mẫu**. Sao lưu / khôi phục toàn bộ bằng tệp JSON. |
| **Góc âm nhạc** | Nút 🎵 trên đầu trang: 4 bài piano thư giãn, 3 bài truyền động lực, kèm lời nhắn ngắn. Chỉ phát khi bấm. Nhạc cổ điển dùng tự do, nguồn ghi ở `nhac/NGUON.md`. |
| **Giao diện** | Tiếng Việt, phông Be Vietnam Pro; điện thoại có thanh điều hướng dưới + menu "Thêm", máy tính có thanh bên trái; sáng/tối; **"Màu của em"** 🎨 để mỗi người tự chọn 1 trong 6 tông màu (lưu trên máy, không tốn dữ liệu Firebase); **chế độ trình chiếu** (chữ to, ẩn thông tin riêng tư) để chiếu lên màn hình lớp. |

---

## 2. Cấu trúc thư mục

```
index.html              Trang duy nhất (ứng dụng một trang, điều hướng bằng #/...)
css/style.css           Giao diện
css/effects.css         Màu theo từng khu vực, hiệu ứng (xóa dòng nạp tệp này trong index.html để về giao diện tối giản)
nhac/                   Nhạc thư giãn, truyền động lực (MP3) và ghi chú bản quyền
js/config.js            ⚠️ CẤU HÌNH – cô chỉ cần sửa file này
js/firebase.js          Nạp Firebase (Auth + Firestore) từ CDN gstatic
js/app.js               Khởi động, đăng nhập, khung giao diện, điều hướng
js/modules/*.js         Mỗi chức năng một file (competition.js, letters.js, career.js, gallery.js…)
firestore.rules         ⚠️ Quy tắc bảo mật – dán vào Firebase Console
firebase.json           Cấu hình emulator (chỉ dùng khi chạy thử trên máy)
tests/                  Bộ kiểm thử quy tắc bảo mật (không cần cho GitHub Pages)
```

---

## 3. Cài đặt từng bước

> Bảng điều khiển Firebase có thể hiện tiếng Anh hoặc tiếng Việt. Dưới đây ghi tên nút tiếng Anh in đậm, kèm giải thích.

### Bước 1. Tạo dự án Firebase (gói Spark miễn phí)

1. Vào <https://console.firebase.google.com>, đăng nhập bằng **Gmail của cô** (chính Gmail sẽ dùng làm quản trị).
2. Bấm **Create a project** (Tạo dự án), đặt tên, ví dụ `lop9a3-goc-chu-nhiem`.
3. Có thể tắt Google Analytics (không cần). Bấm **Create project**.
4. Dự án mới mặc định ở gói **Spark (miễn phí)**. Không cần nâng cấp, không cần thẻ thanh toán.

### Bước 2. Bật đăng nhập Google và Email/Password

1. Menu trái: **Build → Authentication** → **Get started**.
2. Thẻ **Sign-in method**:
   - Chọn **Google** → bật **Enable** → chọn email hỗ trợ (Gmail của cô) → **Save**.
   - Chọn **Email/Password** → bật dòng đầu **Email/Password** (KHÔNG cần bật "Email link") → **Save**.

> Học sinh/phụ huynh đăng nhập bằng **mã** (hs01, ph01…) + mật khẩu. Web tự đổi mã thành một email ảo dạng `hs01@lop9a3.invalid` để dùng kiểu đăng nhập Email/Password. Tên miền `.invalid` không tồn tại nên không ai nhận được thư.

### Bước 3. Tạo Cloud Firestore

1. Menu trái: **Build → Firestore Database** → **Create database**.
2. Giữ **Database ID** là `(default)`. Nếu được hỏi phiên bản, chọn **Standard edition**.
3. **Location**: chọn `asia-southeast1 (Singapore)` (gần Việt Nam; không đổi được về sau).
4. Chọn **Start in production mode** → **Create**.

### Bước 4. Dán quy tắc bảo mật

1. Mở file [`firestore.rules`](firestore.rules) trong kho mã này, tìm dòng:
   ```
   && request.auth.token.get('email', '') == 'gmail-cua-co@gmail.com'
   ```
   thay `gmail-cua-co@gmail.com` bằng **Gmail của cô** (viết thường, đúng từng kí tự).
2. Trong Firebase: **Firestore Database → Rules**, xóa hết nội dung cũ, dán **toàn bộ** nội dung file đã sửa → **Publish**.

> Cô có thể sửa thẳng trong ô Rules của Firebase rồi Publish, nhưng nhớ sửa cả file trong kho mã cho khớp để lần sau không dán nhầm bản cũ.

### Bước 5. Lấy `firebaseConfig` và điền `js/config.js`

1. Firebase: bấm ⚙️ cạnh **Project Overview** → **Project settings** → thẻ **General**.
2. Kéo xuống **Your apps** → bấm biểu tượng **Web** `</>` → đặt tên (ví dụ `web`) → **không** cần tick Firebase Hosting → **Register app**.
3. Firebase hiện một khối `const firebaseConfig = { apiKey: ..., authDomain: ..., ... }`. Chép phần trong ngoặc nhọn.
4. Mở [`js/config.js`](js/config.js) (trên GitHub: mở file → bấm biểu tượng ✏️ để sửa):
   - **`firebaseConfig`**: chỗ ghi `[DÁN firebaseConfig VÀO ĐÂY]` – thay các giá trị mẫu (`DAN_API_KEY_VAO_DAY`, `ten-du-an`…) bằng giá trị thật vừa chép.
   - **`ADMIN_EMAIL`**: chỗ ghi `[GMAIL CỦA CÔ]` – thay `gmail-cua-co@gmail.com` bằng Gmail của cô, **giống hệt** email đã ghi trong `firestore.rules`.
5. Bấm **Commit changes** để lưu.

> `firebaseConfig` **không phải mật khẩu**: Firebase thiết kế để nó nằm công khai trong trang web. Dữ liệu được bảo vệ bằng quy tắc bảo mật ở Bước 4.

### Bước 6. Bật GitHub Pages

1. Nếu code đang nằm ở một pull request, gộp (merge) vào nhánh `main` trước: mở thẻ **Pull requests** → chọn pull request → **Merge pull request** → **Confirm merge**.
2. Trong kho mã: **Settings → Pages**.
3. **Build and deployment → Source**: chọn **Deploy from a branch**. **Branch**: chọn `main` và thư mục `/ (root)` → **Save**.
4. Chờ 1–3 phút, trang sẽ hiện địa chỉ dạng:
   `https://ten-tai-khoan.github.io/lop9a3-goc-chu-nhiem/`

> Tài khoản GitHub miễn phí chỉ bật được Pages cho kho **Public** (công khai). Kho công khai vẫn an toàn: trong mã không có dữ liệu học sinh, chỉ có cấu hình Firebase và Gmail quản trị.

### Bước 7. Thêm tên miền GitHub Pages vào Authorized domains

1. Firebase: **Authentication → Settings → Authorized domains** → **Add domain**.
2. Nhập `ten-tai-khoan.github.io` (chỉ tên miền, **không** có `https://` và không có `/lop9a3-goc-chu-nhiem`) → **Add**.

Thiếu bước này thì nút "Đăng nhập bằng Google" sẽ báo lỗi *unauthorized-domain*.

### Bước 8. Đăng nhập lần đầu (GVCN)

1. Mở địa chỉ GitHub Pages ở Bước 6.
2. Bấm thẻ **👩‍🏫 Giáo viên** → **Đăng nhập bằng Google** → chọn đúng Gmail đã khai báo.
3. Vào **⚙️ Cài đặt lớp**: tên lớp, năm học, tên trường, tên GVCN, **địa chỉ web** (để in lên phiếu đăng nhập), ngày bắt đầu năm học, ngày kết thúc học kì, **ngày thi vào 10**, số tổ và tên tổ, các buổi học, ngưỡng cảnh báo vắng/cảm xúc → **Lưu**.

### Bước 9. Thử bằng dữ liệu mẫu (nên làm)

1. Vào **💾 Dữ liệu → Tạo dữ liệu mẫu**. Web tạo 40 học sinh ảo (mã `mau01`–`mau40`), 4 tổ, 8 tuần thi đua, điểm danh, bảng tin, thư mẫu, ảnh minh họa… và (nếu chọn) 1 cặp tài khoản thử **hs01 / ph01**, in phiếu ngay.
2. Đăng nhập thử bằng hs01, ph01 ở một trình duyệt khác (hoặc cửa sổ ẩn danh) để xem giao diện học sinh, phụ huynh.
3. Xem xong: **💾 Dữ liệu → Xóa dữ liệu mẫu**. Chỉ dữ liệu mẫu bị xóa, kể cả tài khoản thử.

### Bước 10. Nhập danh sách lớp và cấp tài khoản

1. **💾 Dữ liệu → Danh sách học sinh → Mẫu**: tải tệp CSV mẫu, mở bằng Excel, điền (STT, Họ và tên, Giới tính, Tổ, Chức vụ, Ngày sinh, Họ tên phụ huynh, SĐT phụ huynh, Địa chỉ, Sở thích, Năng khiếu), lưu dạng **CSV UTF-8** → **Nhập**.
2. **🔑 Tài khoản → Cấp tài khoản**: web tạo cho mỗi em 1 tài khoản học sinh (hs01, hs02… theo STT) và 1 tài khoản phụ huynh (ph01, ph02…), mật khẩu ngẫu nhiên 8 kí tự. Cô vẫn đăng nhập trong lúc tạo.
3. **In tất cả phiếu**: mỗi phiếu có địa chỉ web, mã, mật khẩu. Cắt phát cho học sinh; phiếu phụ huynh gửi về gia đình.
4. **🧑‍🎓 Hồ sơ học sinh → 👥 Chia tổ**: bấm số tổ cạnh tên từng em rồi **Lưu** (bỏ qua nếu tệp CSV đã có cột Tổ).
5. **🔑 Tài khoản → 🎖️ Tổ trưởng nhập điểm**: chọn tổ trưởng cho từng tổ. Mỗi em chỉ nhập được cho tổ mình; đổi người thì em cũ tự thôi quyền. Lớp trưởng chọn ở cột **Cán sự**.

> Nhập lại tệp CSV để bổ sung thông tin: web nhận ra em đã có theo **họ tên**, ô trống không xóa thông tin cũ.
>
> 🔒 Danh sách học sinh là thông tin riêng: chỉ giữ trên máy của cô, **không đưa lên kho GitHub** (kho này công khai).

> Firebase giới hạn khoảng **100 tài khoản mới mỗi giờ** trên một mạng. Lớp 40 em = 80 tài khoản, tạo một lượt là xong. Nếu báo *quá nhiều yêu cầu*, chờ khoảng 1 giờ rồi bấm **Cấp tài khoản** lại: web chỉ tạo tiếp các tài khoản còn thiếu.

---

## 4. Bảng phân quyền: vai trò × dữ liệu × đọc/ghi

Nguyên tắc chung trong `firestore.rules`:

- **GVCN (admin)** được xác định bằng `request.auth.token.email == ADMIN_EMAIL` **và** `email_verified == true` (đăng nhập Google).
- **Mặc định từ chối tất cả**, chỉ mở quyền theo từng collection.
- Học sinh/phụ huynh chỉ có quyền khi có hồ sơ `users/{uid}` với `status == 'active'`. **Tài khoản bị khóa (hoặc đã thay bằng tài khoản mới) không đọc, không ghi được gì.**
- Phụ huynh gắn với con qua `studentId`.

Kí hiệu: **Đ** = đọc, **G** = ghi (tạo/sửa/xóa), **–** = không có quyền.

| Dữ liệu (collection) | GVCN | Học sinh | Phụ huynh |
|---|---|---|---|
| Cài đặt lớp, nội dung trang (`settings`, `content`) | Đ, G | Đ | Đ |
| Tiêu chí thi đua, lịch, trực nhật, bài viết tự chăm sóc, album (`criteria`, `events`, `duty`, `articles`, `albums`) | Đ, G | Đ | Đ |
| Danh sách lớp: họ tên, tổ, chức vụ, sinh nhật ngày/tháng (`students`) | Đ, G | Đ | Đ |
| Thông tin riêng: ngày sinh đủ, SĐT, địa chỉ, sở thích (`studentPrivate`) | Đ, G | Đ của **mình** | Đ của **con** |
| Ghi chú riêng của GVCN (`adminNotes`), **nhật ký chủ nhiệm** (`journal`), số liệu tổng hợp (`adminData`), điểm danh theo buổi (`attendanceSessions`), phiếu tài khoản (`accountSlips`) | Đ, G | – | – |
| Bảng xếp hạng tổ & vinh danh (`boards`) | Đ, G | Đ | Đ |
| Điểm thi đua từng em (`scores`) | Đ, G, duyệt | Đ điểm của **mình**. Cán sự: tạo điểm **chờ duyệt** (tổ trưởng cho tổ mình, lớp trưởng cho cả lớp), đúng số điểm của tiêu chí; xóa điểm mình nhập khi còn chờ. **Không sửa được điểm.** | Đ điểm của **con** |
| Điểm danh từng em (`attendance`) | Đ, G | Đ của **mình** | Đ của **con** |
| Đơn xin phép (`leaveRequests`) | Đ, duyệt | – | Tạo; Đ đơn của **con**; xóa khi còn chờ duyệt |
| Bảng tin (`announcements`) | Đ, G | Đ tin gửi cả lớp / học sinh; chỉ đánh dấu "đã đọc" cho mình | Đ tin gửi cả lớp / phụ huynh; chỉ đánh dấu "đã đọc" cho mình |
| Sổ liên lạc (`contactBook`) | Đ, G | – | Đ của **con**; chỉ ghi phần phản hồi (≤ 2000 kí tự) |
| Góp ý (`suggestions`) | Đ, trả lời | Tạo (≤ 2000 kí tự); Đ góp ý của **mình** | Tạo; Đ góp ý của **mình** |
| Gương tốt việc tốt (`goodDeeds`) | Đ, G, duyệt | Đ tin đã duyệt; đề cử (chờ duyệt); thả tim | Đ tin đã duyệt; thả tim |
| Bình chọn (`polls`) | Đ, G | Đ; bỏ phiếu **một lần**, chỉ cộng tổng số phiếu, **không lưu ai chọn gì** | – |
| Thư **"Khi em cần"** và tin nhắn (`letters`, `letters/*/messages`) | Đ, trả lời, G | Tạo; Đ/G thư của **mình** (thư ẩn danh: chỉ mở được khi có mã thư bí mật); tin nhắn ≤ 5000 kí tự | – |
| **Cảm xúc từng em** (`moods`) | Đ, xóa | Tạo/sửa, Đ của **mình** | – |
| Khung giờ tư vấn (`slots`), lượt đặt (`bookings`) | Đ, G | Đ khung giờ; đặt/hủy lượt của **mình** | – |
| Hướng nghiệp: trắc nghiệm, kế hoạch, ước mơ (`career`) | Đ, xóa | Đ, G của **mình** | Đ của **con** |
| Ảnh: thông tin, ảnh gốc, bình luận (`photos`, `photoData`, `photos/*/comments`) | Đ, G, duyệt | Đ ảnh đã duyệt; gửi ảnh **chờ duyệt** (ảnh gốc ≤ 900KB, đúng định dạng ảnh); thả tim; bình luận (≤ 300 kí tự), xóa bình luận của mình | Đ ảnh đã duyệt; thả tim; bình luận |
| Tài khoản (`users`) | Đ, G | Đ hồ sơ của **mình** | Đ hồ sơ của **mình** |
| Mã đăng nhập → email ảo (`loginCodes`) | Đ, G | Đ đúng một mã khi đăng nhập (kể cả chưa đăng nhập) – chỉ chứa email ảo, không có mật khẩu | như học sinh |

Kiểm tra dữ liệu khi ghi: các trường được phép, kiểu dữ liệu, độ dài (thư/tin nhắn ≤ 5000 kí tự, góp ý ≤ 2000, đề cử ≤ 1000, bình luận ≤ 300…), ảnh gốc ≤ 900KB và phải là `data:image/...;base64`, thời gian phải là giờ máy chủ. Thư ẩn danh **không được phép** chứa uid, mã học sinh hay tên.

---

## 5. Bảo mật & quyền riêng tư

- **Thư "Khi em cần", cảm xúc từng em, nhật ký chủ nhiệm**: chỉ GVCN và người gửi. Cán sự lớp, phụ huynh, bạn bè đều không đọc được.
- **Thư ẩn danh**: web không lưu tài khoản hay tên của em. Em nhận một **mã thư bí mật** (12 kí tự) để quay lại đọc lời cô. Mất mã thì không mở lại được thư đó (cô vẫn đọc và trả lời được).
- **Từ ngữ đáng lo** (tự làm hại, bạo lực, xâm hại, bắt nạt…) được nhận diện ngay trên máy em để hiện khung hỗ trợ và gắn cờ cho GVCN. Danh sách từ ngữ nằm trong `js/modules/risk.js`, có thể bổ sung.
- **Chế độ trình chiếu** (biểu tượng 🖥 trên thanh trên cùng): chữ to; các trang riêng tư (thư, nhật ký, sổ liên lạc, góp ý, tài khoản…) bị ẩn; tên trong cảnh báo được làm mờ.
- **Khóa tài khoản**: 🔑 Tài khoản → biểu tượng khóa. Tài khoản bị khóa không đọc, ghi được gì; mở khóa lại lúc nào cũng được.
- **Cấp lại mật khẩu** (biểu tượng 🔑 trên từng dòng): web tạo một tài khoản **mới** (vẫn mã cũ, mật khẩu mới) và vô hiệu hóa tài khoản cũ. Thư, lượt đặt lịch, ảnh của em được chuyển sang tài khoản mới. In phiếu mới để phát lại.
- **Tệp sao lưu JSON** chứa thông tin riêng của học sinh và **mật khẩu trên phiếu đăng nhập**: cất ở nơi an toàn, không gửi lên nhóm chung.
- **Đổi Gmail quản trị**: sửa ở **cả hai chỗ**, `ADMIN_EMAIL` trong `js/config.js` và hàm `isAdmin()` trong `firestore.rules` (rồi **Publish** lại Rules).
- Ngày sinh chỉ hiện **ngày/tháng** ở mục sinh nhật; năm sinh chỉ GVCN, em đó và phụ huynh em thấy.

---

## 6. Giới hạn của gói miễn phí, chỉ mục (index)

**Gói Spark** (đủ cho một lớp khoảng 40 học sinh + 40 phụ huynh):

| Hạng mục | Hạn mức miễn phí |
|---|---|
| Dung lượng Firestore | 1 GiB (khoảng 3.000 ảnh nén, chưa tính dữ liệu khác) |
| Lượt đọc / ngày | 50.000 |
| Lượt ghi / ngày | 20.000 |
| Lượt xóa / ngày | 20.000 |

Khi vượt hạn mức trong ngày, web tạm báo lỗi đến hôm sau (không mất tiền, vì gói Spark không có thẻ thanh toán). Để tiết kiệm: tổng điểm thi đua được tính sẵn vào một tài liệu; ảnh trong lưới chỉ tải bản thu nhỏ, ảnh gốc chỉ tải khi bấm xem.

**Chỉ mục (composite index): không cần tạo chỉ mục nào.** Mọi truy vấn chỉ lọc bằng phép so sánh bằng (`==`, `in`) hoặc một trường khoảng; việc sắp xếp làm trên trình duyệt. Nếu sau này cô sửa mã và Firebase báo *"The query requires an index"*, bấm vào link trong thông báo lỗi (ở Console của trình duyệt) để Firebase tự tạo.

---

## 7. Hướng dẫn sử dụng (in được)

### 7.1. Dành cho GVCN

**Đăng nhập:** mở địa chỉ web → thẻ **👩‍🏫 Giáo viên** → **Đăng nhập bằng Google**.

**Mỗi ngày (5 phút):**
1. **Trang chủ**: xem nhanh vắng hôm nay, thư mới (thư có 🚩 cờ đỏ cần xem **ngay**), cảnh báo cảm xúc, điểm chờ duyệt, đơn xin phép.
2. **✅ Điểm danh**: chọn ngày, buổi → bấm vào em vắng để chọn P / K / T và lí do → **Lưu**.
3. **🏆 Thi đua → Chấm nhanh**: chọn em → chọn tiêu chí. **Duyệt điểm**: điểm tổ trưởng nhập xếp theo từng tổ, duyệt từng lượt, cả tổ hoặc tất cả; lượt tự chấm cho mình có nhãn cảnh báo.
4. **💌 Khi em cần**: đọc và trả lời thư.

**Mỗi tuần:** xem **Xếp hạng** tuần; **🌟 Vinh danh → Trình chiếu vinh danh** trong giờ sinh hoạt lớp (bật **chế độ trình chiếu** 🖥 trước khi chiếu); viết **Sổ liên lạc** cho phụ huynh; đăng **Bảng tin**.

**Khi cần:** duyệt **đơn xin phép** (duyệt xong tự ghi vào điểm danh); duyệt ảnh ở **📸 Góc ảnh → Chờ duyệt**; mở khung giờ gặp ở **🌈 Tư vấn tâm lí → Đặt lịch**; sửa **Hướng nghiệp → Tuyển sinh**: dán link thông báo chính thức của Sở GD&ĐT.

**Minh chứng SKKN:** **📊 Thống kê & minh chứng** → chọn khoảng **trước** và **sau** khi áp dụng biện pháp → **So sánh** → **Xuất CSV** hoặc **In báo cáo**. **🎓 Giới thiệu sáng kiến**: nhập tên, mục tiêu, biện pháp.

**Hằng tháng:** **💾 Dữ liệu → Sao lưu (JSON)**, cất tệp ở nơi an toàn.

### 7.2. Dành cho học sinh

1. Mở địa chỉ web trên phiếu → nhập **mã** (ví dụ `hs07`) và **mật khẩu** trên phiếu → **Đăng nhập**. Chỉ tick "Ghi nhớ đăng nhập" nếu là máy riêng của em/gia đình.
2. **Mỗi ngày**: chọn cảm xúc trên trang chủ (😄 → 😢). Chỉ cô và em xem được cảm xúc của em.
3. **Thi đua**: xem bảng xếp hạng tổ, điểm cộng/trừ của riêng em. Nếu em là **lớp trưởng/tổ trưởng**: vào **Thi đua → Nhập điểm** để ghi điểm cho bạn; điểm chờ cô duyệt.
4. **🎵 Góc âm nhạc** (nút nốt nhạc trên đầu trang): chọn **Thư giãn** hoặc **Truyền động lực**. Trong giờ học nhớ tắt nhạc.
5. **💌 Khi em cần**: viết thư cho cô khi em có chuyện muốn chia sẻ. Gửi **có tên** để trò chuyện với cô, hoặc **ẩn danh**: hãy **chép lại mã thư bí mật** để quay lại đọc lời cô. Chỉ cô và em đọc được thư.
6. **Nếu em đang gặp nguy hiểm hoặc có ý định làm hại bản thân: gọi ngay 111 (miễn phí, 24/7) hoặc 115, và nói với một người lớn em tin tưởng.**
7. Các mục khác: **Hướng nghiệp** (làm trắc nghiệm Holland, lập kế hoạch, ghi ước mơ), **Góc ảnh** (gửi ảnh – cô duyệt rồi mới hiện), **Gương tốt**, **Góp ý**, **Bình chọn** (ẩn danh), **Tư vấn tâm lí** (bài thở 4-4-4-4, bài viết, đặt lịch gặp).
8. Quên mật khẩu: báo cô để cô cấp phiếu mới. **Không cho bạn mượn tài khoản.**

### 7.3. Dành cho phụ huynh

1. Mở địa chỉ web trên phiếu → nhập **mã phụ huynh** (ví dụ `ph07`) và **mật khẩu** → **Đăng nhập**. Có thể thêm trang web vào màn hình chính điện thoại để mở nhanh.
2. **Trang chủ**: lịch họp phụ huynh, tóm tắt tuần của con (vắng, điểm thi đua), nhận xét mới nhất, thông báo.
3. **📢 Bảng tin**: đọc thông báo của cô (cô biết phụ huynh nào đã đọc).
4. **📒 Sổ liên lạc**: đọc nhận xét và **gửi phản hồi** cho cô.
5. **📝 Đơn xin phép**: chọn ngày, buổi, lí do → **Gửi**. Cô duyệt xong, con được ghi vắng có phép.
6. **Tình hình của con / Chuyên cần / Thi đua**: xem điểm danh, điểm cộng/trừ của con. **Hướng nghiệp**: xem kết quả trắc nghiệm Holland của con.
7. Phụ huynh chỉ xem được thông tin của **con mình**. Thư tâm sự và cảm xúc của con là riêng tư giữa con và cô chủ nhiệm.

---

## 8. Xử lí sự cố thường gặp

| Hiện tượng | Cách xử lí |
|---|---|
| Trang báo "Chưa cấu hình Firebase" | Chưa điền `firebaseConfig` trong `js/config.js` (Bước 5), hoặc GitHub Pages chưa cập nhật – chờ 2 phút rồi tải lại. |
| Đăng nhập Google báo *unauthorized-domain* | Chưa thêm `ten-tai-khoan.github.io` vào **Authorized domains** (Bước 7). |
| Đăng nhập Google được nhưng báo không phải GVCN / "Missing or insufficient permissions" | Gmail trong `config.js` và `firestore.rules` chưa khớp nhau hoặc chưa **Publish** Rules (Bước 4, 5). |
| Học sinh báo sai mật khẩu | Kiểm tra mã (hs/ph + số), chữ thường. Vẫn sai → 🔑 Tài khoản → cấp lại mật khẩu → in phiếu mới. |
| Học sinh đăng nhập được nhưng không thấy gì | Tài khoản đang bị khóa hoặc đã được thay bằng tài khoản mới. |
| Cấp tài khoản báo quá nhiều yêu cầu | Giới hạn ~100 tài khoản/giờ: chờ 1 giờ rồi bấm lại. |
| Ảnh tải lên lâu | Ảnh được nén trên máy trước khi gửi; điện thoại cũ có thể mất vài giây mỗi ảnh. Có thể dùng link Google Drive (ảnh chia sẻ "Bất kì ai có đường liên kết"). |
| Tệp CSV mở bằng Excel bị lỗi font | Web xuất UTF-8 có BOM nên Excel mở đúng. Khi nhập, lưu tệp dạng **CSV UTF-8 (Comma delimited)**. |

---

## 9. Dành cho người phát triển

### Chạy thử trên máy với Firebase Emulator (không đụng dữ liệu thật)

Cần Node.js 20+ và Java 17+ (cho Firestore emulator).

```bash
npx firebase-tools emulators:start --only auth,firestore --project demo-lop9a3
# cửa sổ khác, tại thư mục gốc kho mã:
python3 -m http.server 5500
```

Mở `http://localhost:5500/?emulator`. Màn hình đăng nhập có thêm nút **Đăng nhập GVCN (giả lập)**. Chế độ giả lập chỉ bật trên `localhost` khi có `?emulator`.

### Kiểm thử quy tắc bảo mật

```bash
cd tests
npm install
npm run test:rules
```

Bộ kiểm thử (`tests/rules.test.mjs`) chạy trên emulator và kiểm tra các tình huống: GVCN/học sinh/phụ huynh/tài khoản khóa/người lạ; học sinh không sửa được điểm; phụ huynh chỉ đọc dữ liệu của con; thư "Khi em cần" chỉ GVCN và người gửi đọc được; thư ẩn danh không lưu danh tính; giới hạn kích thước ảnh (≤ 900KB) và thư (≤ 5000 kí tự)…

### Ghi chú kĩ thuật

- Firebase Web SDK dạng module, nạp từ `https://www.gstatic.com/firebasejs/<phiên bản>/...` (xem `js/firebase.js`).
- Tạo tài khoản học sinh/phụ huynh bằng một **Firebase app phụ** (`initializeApp(config, 'secondary')`, lưu phiên trong bộ nhớ) để GVCN không bị đăng xuất.
- Điều hướng bằng hash (`#/thi-dua?tab=xep-hang`), mỗi chức năng một module trong `js/modules/`, nạp khi cần.
- Biểu đồ vẽ bằng SVG thuần (`js/modules/charts.js`), có bảng số liệu đi kèm.

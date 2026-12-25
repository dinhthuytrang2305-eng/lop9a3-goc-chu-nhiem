# Lớp 9A3 – Góc chủ nhiệm

Web quản lí lớp chủ nhiệm THCS dành cho **giáo viên chủ nhiệm (GVCN)** và **học sinh**. Đây cũng là sản phẩm minh họa cho sáng kiến kinh nghiệm về công tác chủ nhiệm.

- Chạy hoàn toàn trên trình duyệt: HTML/CSS/JavaScript thuần (ES modules), không cần cài đặt hay build.
- Đăng tải miễn phí bằng **GitHub Pages**.
- Dữ liệu lưu trên **Firebase** gói **Spark (miễn phí)**: chỉ dùng *Authentication* và *Cloud Firestore*. Không dùng Cloud Storage, Cloud Functions hay dịch vụ nào cần gói trả phí (Blaze).
- Ảnh lớp được nén ngay trên máy (cạnh dài ≤ 1280px, JPEG ~0,7, < 300KB) rồi lưu vào Firestore, mỗi ảnh một tài liệu. Cô cũng có thể dán link ảnh Google Drive thay cho tải ảnh lên. Video chỉ lưu **đường link** (YouTube, Google Drive) vì gói miễn phí không chứa được tệp video.

---

## Mục lục

1. [Chức năng](#1-chức-năng)
2. [Cấu trúc thư mục](#2-cấu-trúc-thư-mục)
3. [Cài đặt từng bước](#3-cài-đặt-từng-bước) (làm một lần, khoảng 30 phút)
4. [Bảng phân quyền: vai trò × dữ liệu × đọc/ghi](#4-bảng-phân-quyền-vai-trò--dữ-liệu--đọcghi)
5. [Bảo mật & quyền riêng tư](#5-bảo-mật--quyền-riêng-tư)
6. [Giới hạn của gói miễn phí, chỉ mục (index)](#6-giới-hạn-của-gói-miễn-phí-chỉ-mục-index)
7. [Hướng dẫn sử dụng (in được)](#7-hướng-dẫn-sử-dụng-in-được): GVCN · Học sinh
8. [Xử lí sự cố thường gặp](#8-xử-lí-sự-cố-thường-gặp)
9. [Dành cho người phát triển: chạy thử trên máy, kiểm thử](#9-dành-cho-người-phát-triển)

---

## 1. Chức năng

| Nhóm | Nội dung |
|---|---|
| **Trang chủ theo vai trò** | GVCN thấy việc cần làm hôm nay (thư mới, điểm chờ duyệt, góp ý, cảnh báo cảm xúc…). Học sinh thấy nhiệt kế cảm xúc, bảng tin, thi đua, trực nhật, đếm ngược thi vào 10. |
| **Thi đua nề nếp** | Tiêu chí cộng/trừ; chấm nhanh theo tiêu chí hoặc **gõ thẳng một con số tổng**; ban cán sự (lớp trưởng, lớp phó, lớp phó lao động, lớp phó trật tự, sao đỏ, tổ trưởng) nhập điểm ở trạng thái *chờ duyệt*; GVCN duyệt. Tự tính tổng; xếp hạng tuần/tháng/học kì; biểu đồ tiến bộ. Bảng xếp hạng **tổ** công khai; điểm trừ **từng em** chỉ em đó và GVCN xem được. |
| **Vinh danh** | Tự gợi ý Tổ xuất sắc tuần, Ngôi sao tháng, Học sinh tiến bộ; trình chiếu toàn màn hình có pháo giấy. |
| **Hồ sơ học sinh** | Thông tin chung, họ tên và SĐT phụ huynh (để cô liên hệ), ghi chú riêng của GVCN (chỉ GVCN xem). |
| **Nhật ký chủ nhiệm** | Chỉ GVCN. |
| **Bảng tin** | Nhãn, ghim, đếm số em đã đọc. |
| **Lịch lớp** | Lịch tháng: kiểm tra, họp phụ huynh, hoạt động… |
| **Góc học sinh** | Hộp thư góp ý; Gương tốt việc tốt (đề cử → duyệt → thả tim); Bình chọn **ẩn danh**; Lớp mình: trực nhật, nội quy, ban cán sự, sinh nhật (chỉ ngày/tháng). |
| **Khi em cần** | Thư tâm sự theo chủ đề và mức độ. Gửi **có tên** (trò chuyện hai chiều) hoặc **ẩn danh** (nhận mã thư bí mật để quay lại xem cô trả lời). **Năm cánh cửa**: 📡 *Gửi tín hiệu* (một chạm, không phải viết), ✉️ viết thư (có câu gợi ý mở lời và ô "Em mong cô…"), 📅 gặp trực tiếp, 🔋 tự bình tĩnh lại, 🆘 em không an toàn. Em thấy thư đang ở bước nào: *đã gửi → cô đã đọc → cô đã trả lời*. Nút **🚪 Thoát nhanh** chuyển ngay sang trang khác khi có người nhìn vào. Cô có câu mở lời soạn sẵn để trả lời nhanh. **Chỉ GVCN và người gửi đọc được**, cán sự lớp cũng không. Thư khẩn cấp hoặc có từ ngữ đáng lo được gắn **cờ đỏ** cho GVCN và hiện khung **"Em không một mình"** (111 – Tổng đài quốc gia bảo vệ trẻ em, miễn phí 24/7; 115 – cấp cứu; tìm người lớn tin cậy). |
| **Tư vấn tâm lí** | 🌱 **Vườn cảm xúc**: mỗi lần ghi cảm xúc là một cây trong vườn của em. 🔋 **Trạm sạc**: chọn cảm giác lúc này, web gợi ý trong 8 công cụ 1–5 phút (thở hộp, thả neo 5-4-3-2-1, thả thuyền giấy, đổi góc nhìn, hũ điều vui, gỡ rối 5 phút, giãn cơ, thẻ bình an). 🎭 **Nếu là em…**: 8 tình huống gần với lớp 9 (nhóm chat nói xấu, bị rủ hút thuốc lá điện tử, bạn nói không muốn sống…), mỗi cách xử lí cho thấy điều xảy ra tiếp và câu nói mẫu. Nhiệt kế cảm xúc hằng ngày, biểu đồ cảm xúc cả lớp, cảnh báo khi một em buồn/lo lắng nhiều ngày liền; bài viết tự chăm sóc (áp lực thi cử, giấc ngủ, cơn giận, bắt nạt & bắt nạt qua mạng, an toàn trên mạng) – GVCN sửa được; bài thở 4-4-4-4; đặt lịch gặp tư vấn; danh bạ hỗ trợ. *Web không thay thế chuyên gia tâm lí.* |
| **Hướng nghiệp** | 🛂 **Hộ chiếu nghề nghiệp**: 8 con dấu cho 8 việc khám phá. Trắc nghiệm Holland RIASEC (36 câu, từng câu một) → 3 nhóm nổi bật, biểu đồ radar, nghề hợp sở thích. 🃏 **45 thẻ nghề** vuốt để chọn, có việc thử ngay trong tuần. 🎬 **Thử một ngày** trong 6 nghề. 🧭 **La bàn chọn đường** (8 câu) và các con đường sau lớp 9 (THPT, trung học nghề, GDTX, trung cấp/học nghề) – GVCN sửa được. 🎒 **Chọn môn lớp 10**: trắc nghiệm 3 bước (sở thích, sức học, hướng ngành) xếp hạng 9 môn lựa chọn của THPT, gợi ý bộ môn, cho em thử ghép tổ hợp để thấy ngành nào mở ra hay hẹp lại, so với tổ hợp của từng trường do GVCN nhập. 🎙️ **Phóng viên nghề nghiệp**: phỏng vấn một người lớn. 💌 **Thư gửi em của ngày mai**, tới ngày hẹn mới mở. GVCN xem được hộ chiếu cả lớp, nghề được thích nhất và các bài phỏng vấn. Link tuyển sinh **chính thức của Sở GD&ĐT** do GVCN dán (web không ghi cứng ngày, chỉ tiêu). Đếm ngược thi vào 10 theo ngày GVCN đặt. Kế hoạch học tập cá nhân. "Ước mơ của em" + bảng tổng hợp cho GVCN. |
| **Góc ảnh & video** | Album; GVCN đăng thẳng, học sinh gửi chờ duyệt; xem lưới, phóng to, thả tim, bình luận ngắn, trình chiếu ảnh. **Video** dán bằng link YouTube hoặc Google Drive, xem ngay trong web. Chỉ thành viên lớp vào xem được. |
| **Thống kê & minh chứng SKKN** | Biểu đồ theo tháng: điểm thi đua TB, số thư "Khi em cần" + thời gian phản hồi TB, tỉ lệ học sinh đọc thông báo, chỉ số cảm xúc lớp, tỉ lệ hoàn thành trắc nghiệm hướng nghiệp. So sánh **trước – sau** theo khoảng ngày chọn. Xuất CSV, in báo cáo. Trang **Giới thiệu sáng kiến** (tên, mục tiêu, biện pháp – GVCN tự nhập). |
| **Dữ liệu** | Nhập/xuất CSV (UTF-8 có BOM, mở được bằng Excel) cho danh sách học sinh, điểm thi đua. **Tạo dữ liệu mẫu** (40 học sinh ảo, 4 tổ, 8 tuần thi đua…) và **Xóa dữ liệu mẫu**. Sao lưu / khôi phục toàn bộ bằng tệp JSON. |
| **Góc âm nhạc** | Nút 🎵 trên đầu trang: 3 bài piano thư giãn, 2 bài truyền động lực, kèm lời nhắn ngắn. Chỉ phát khi bấm. Nhạc cổ điển dùng tự do, nguồn ghi ở `nhac/NGUON.md`. |
| **Giao diện 3D "Sân trường tò he"** | Đầu trang chủ và trang đăng nhập là sân trường 9A3 **nặn bằng bột tò he, đặt trên mẹt tre**, vuốt ngang để xoay: có cô giáo áo dài đỏ bưng bánh và các bạn áo xanh, áo vàng (hình nặn chung, không mô phỏng gương mặt ai); **mỗi tổ là một con diều cắm que tre**, tổ nhiều điểm tuần hơn thì bay cao hơn; **cây phượng nở dần** tới ngày thi vào 10; **trời đổi theo giờ thật** (sáng, trưa, chiều, tối). Bạn đồng hành **Chín** (con số 9 đeo khăn quàng đỏ) trò chuyện và đổi nét mặt theo cảm xúc em chọn. Mở mỗi trang có một hình tò he được "nặn" dần từ viên bột. Máy yếu tự chuyển về hình phẳng; có thể **tắt 3D** trong 🎨 "Màu của em". **"Màu của em"** 🎨: 9 tông màu, mỗi người tự chọn (lưu trên máy, không tốn dữ liệu Firebase). Điện thoại có thanh điều hướng dưới + menu "Thêm", máy tính có thanh bên trái; sáng/tối; **chế độ trình chiếu** (chữ to, ẩn thông tin riêng tư). |
| **Ảnh bìa 3D của lớp** | Ảnh tập thể ở đầu trang chủ, rê chuột, vuốt hoặc nghiêng máy thì người, bàn, bảng tách lớp như nhìn qua cửa sổ. GVCN tự chọn ở **Cài đặt lớp**; ảnh chỉ nằm trong Firestore, **chỉ người đã đăng nhập xem được**, không nằm trong kho mã công khai và không hiện ở trang đăng nhập. |
| **Lời chào khi vào web** | Học sinh đăng nhập xong thì đứng trước cửa lớp, bạn Chín gọi tên và chào theo buổi, ngày lễ, Tết, sinh nhật, kèm việc trong ngày (trực nhật, sự kiện, tin mới) và lời cô nhắn. Bấm **Vào lớp** thì cửa mở ra trang chủ. |

---

## 2. Cấu trúc thư mục

```
index.html              Trang duy nhất (ứng dụng một trang, điều hướng bằng #/...)
css/style.css           Giao diện
img/tohe/               Ảnh chụp sẵn các hình tò he (menu, mặt cảm xúc, bạn Chín theo 9 màu)
css/effects.css         Sân trường, màu từng khu vực, 9 tông màu, chuyển động (bản in không dùng tệp này)
css/explore.css         Giao diện hộ chiếu nghề nghiệp, trạm sạc, Nếu là em, Khi em cần
nhac/                   Nhạc thư giãn, truyền động lực (MP3) và ghi chú bản quyền
js/config.js            ⚠️ CẤU HÌNH – cô chỉ cần sửa file này
js/firebase.js          Nạp Firebase (Auth + Firestore) từ CDN gstatic
js/app.js               Khởi động, đăng nhập, khung giao diện, điều hướng
js/cap-nhat.js          Tự nhận bản mới: làm mới các tệp trình duyệt đang giữ rồi nạp lại trang
js/modules/*.js         Mỗi chức năng một file (competition.js, letters.js, career.js, gallery.js…)
  san-truong.js         Sân trường bản hình phẳng (dùng khi máy không chạy được 3D) và lời của Chín
  ba-chieu.js           Bật/tắt 3D theo máy, gắn hình tò he vào đầu trang
  san-3d.js             Sân khấu 3D: ánh sáng, sân trường trên mẹt tre, tương tác, tiết kiệm pin
  to-he.js, nan.js      Các hình tò he và bộ "nặn bột"
  nhan-dan.js           Biểu tượng của menu và đầu trang (ảnh trong img/tohe/)
  bia.js, anh-noi.js    Ảnh bìa 3D của lớp: chọn ảnh trong Cài đặt, hiển thị nổi khối ở trang chủ
  chao.js               Lời chào khi học sinh vào web – sửa câu chào ở đây
  mau.js                9 tông màu "Màu của em"
  careers-data.js       Nội dung thẻ nghề, Thử một ngày, la bàn – sửa chữ ở đây
  subjects-data.js      Chọn môn lớp 10: câu hỏi, cách tính, ngành và tổ hợp – sửa chữ ở đây
  care-data.js          Nội dung trạm sạc, tình huống Nếu là em, tín hiệu, câu mở lời – sửa chữ ở đây
firestore.rules         ⚠️ Quy tắc bảo mật – dán vào Firebase Console
firebase.json           Cấu hình emulator (chỉ dùng khi chạy thử trên máy)
js/vendor/              Thư viện three.js rút gọn (giấy phép MIT, kèm tệp LICENSE)
tools/                  Dựng lại ảnh img/tohe/ khi sửa hình tò he (không cần cho GitHub Pages)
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

> Học sinh đăng nhập bằng **mã** (hs01, hs02…) + mật khẩu. Web tự đổi mã thành một email ảo dạng `hs01@lop9a3.invalid` để dùng kiểu đăng nhập Email/Password. Tên miền `.invalid` không tồn tại nên không ai nhận được thư.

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

> **Mỗi khi `firestore.rules` có bản mới, cô dán lại một lần.** Khi chưa dán, web vẫn chạy: thẻ nghề, bài phỏng vấn, hũ điều vui, thẻ bình an và thư gửi ngày mai được giữ tạm trên máy của em (web có ghi rõ), rồi tự chuyển lên khi em mở lại các mục đó sau lúc cô dán.
>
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
3. Vào **Cài đặt lớp**: tên lớp, năm học, tên trường, tên GVCN, **địa chỉ web** (để in lên phiếu đăng nhập), ngày bắt đầu năm học, ngày kết thúc học kì, **ngày thi vào 10**, số tổ và tên tổ, ngưỡng cảnh báo cảm xúc → **Lưu**.

### Bước 9. Thử bằng dữ liệu mẫu (nên làm)

1. Vào **Dữ liệu → Tạo dữ liệu mẫu**. Web tạo 40 học sinh ảo (mã `mau01`–`mau40`), 4 tổ, 8 tuần thi đua, bảng tin, thư mẫu, ảnh minh họa… và (nếu chọn) 1 tài khoản học sinh thử **hs01**, in phiếu ngay.
2. Đăng nhập thử bằng hs01 ở một trình duyệt khác (hoặc cửa sổ ẩn danh) để xem giao diện học sinh.
3. Xem xong: **Dữ liệu → Xóa dữ liệu mẫu**. Chỉ dữ liệu mẫu bị xóa, kể cả tài khoản thử.

### Bước 10. Nhập danh sách lớp và cấp tài khoản

1. **Dữ liệu → Danh sách học sinh → Mẫu**: tải tệp CSV mẫu, mở bằng Excel, điền (STT, Họ và tên, Giới tính, Tổ, Chức vụ, Ngày sinh, Họ tên phụ huynh, SĐT phụ huynh, Địa chỉ, Sở thích, Năng khiếu), lưu dạng **CSV UTF-8** → **Nhập**.
2. **Tài khoản → Cấp tài khoản**: web tạo cho mỗi em 1 tài khoản (hs01, hs02… theo STT), mật khẩu ngẫu nhiên 8 kí tự. Cô vẫn đăng nhập trong lúc tạo.
3. **In tất cả phiếu**: mỗi phiếu có địa chỉ web, mã, mật khẩu. Cắt phát riêng cho từng em.
4. **🧑‍🎓 Hồ sơ học sinh → 👥 Chia tổ**: bấm số tổ cạnh tên từng em rồi **Lưu** (bỏ qua nếu tệp CSV đã có cột Tổ).
5. **Tài khoản → 🎖️ Ban cán sự nhập điểm**: chọn tổ trưởng cho từng tổ (chỉ nhập được cho tổ mình; đổi người thì em cũ tự thôi quyền) và cán sự lớp: lớp trưởng, lớp phó, lớp phó lao động, lớp phó trật tự, sao đỏ (nhập được cho cả lớp, mỗi chức giao được nhiều em, bấm ✕ để thôi giao). Mỗi em giữ một chức; chức vụ tự hiện ở **Lớp mình → Ban cán sự**.

> Nhập lại tệp CSV để bổ sung thông tin: web nhận ra em đã có theo **họ tên**, ô trống không xóa thông tin cũ.
>
> 🔒 Danh sách học sinh là thông tin riêng: chỉ giữ trên máy của cô, **không đưa lên kho GitHub** (kho này công khai).

> Firebase giới hạn khoảng **100 tài khoản mới mỗi giờ** trên một mạng. Lớp 40–45 em tạo một lượt là xong. Nếu báo *quá nhiều yêu cầu*, chờ khoảng 1 giờ rồi bấm **Cấp tài khoản** lại: web chỉ tạo tiếp các tài khoản còn thiếu.

---

## 4. Bảng phân quyền: vai trò × dữ liệu × đọc/ghi

Nguyên tắc chung trong `firestore.rules`:

- **GVCN (admin)** được xác định bằng `request.auth.token.email == ADMIN_EMAIL` **và** `email_verified == true` (đăng nhập Google).
- **Mặc định từ chối tất cả**, chỉ mở quyền theo từng collection.
- Học sinh chỉ có quyền khi có hồ sơ `users/{uid}` với `role == 'student'` và `status == 'active'`. **Tài khoản bị khóa (hoặc đã thay bằng tài khoản mới) không đọc, không ghi được gì.**
- Web không còn phần dành cho phụ huynh. Tài khoản phụ huynh đã tạo trước đây (nếu có) **không đăng nhập, không đọc, không ghi được gì**.

Kí hiệu: **Đ** = đọc, **G** = ghi (tạo/sửa/xóa), **–** = không có quyền.

| Dữ liệu (collection) | GVCN | Học sinh |
|---|---|---|
| Cài đặt lớp, nội dung trang (`settings`, `content`) | Đ, G | Đ |
| Tiêu chí thi đua, lịch, trực nhật, bài viết tự chăm sóc, album (`criteria`, `events`, `duty`, `articles`, `albums`) | Đ, G | Đ |
| Danh sách lớp: họ tên, tổ, chức vụ, sinh nhật ngày/tháng (`students`) | Đ, G | Đ |
| Thông tin riêng: ngày sinh đủ, SĐT, địa chỉ, sở thích (`studentPrivate`) | Đ, G | Đ của **mình** |
| Ghi chú riêng của GVCN (`adminNotes`), **nhật ký chủ nhiệm** (`journal`), số liệu tổng hợp (`adminData`), phiếu tài khoản (`accountSlips`) | Đ, G | – |
| Bảng xếp hạng tổ & vinh danh (`boards`) | Đ, G | Đ |
| Điểm thi đua từng em (`scores`) | Đ, G, duyệt | Đ điểm của **mình**. Cán sự: tạo điểm **chờ duyệt** (tổ trưởng cho tổ mình; lớp trưởng, các lớp phó, sao đỏ cho cả lớp), đúng số điểm của tiêu chí hoặc một con số tổng từ −999 đến 999; xóa điểm mình nhập khi còn chờ. **Không sửa được điểm.** |
| Bảng tin (`announcements`) | Đ, G | Đ tin gửi cả lớp / học sinh; chỉ đánh dấu "đã đọc" cho mình |
| Góp ý (`suggestions`) | Đ, trả lời | Tạo (≤ 2000 kí tự); Đ góp ý của **mình** |
| Gương tốt việc tốt (`goodDeeds`) | Đ, G, duyệt | Đ tin đã duyệt; đề cử (chờ duyệt); thả tim |
| Bình chọn (`polls`) | Đ, G | Đ; bỏ phiếu **một lần**, chỉ cộng tổng số phiếu, **không lưu ai chọn gì** |
| Thư **"Khi em cần"** và tin nhắn (`letters`, `letters/*/messages`) | Đ, trả lời, G | Tạo; Đ/G thư của **mình** (thư ẩn danh: chỉ mở được khi có mã thư bí mật); tin nhắn ≤ 5000 kí tự |
| **Cảm xúc từng em** (`moods`) | Đ, xóa | Tạo/sửa, Đ của **mình** |
| Khung giờ tư vấn (`slots`), lượt đặt (`bookings`) | Đ, G | Đ khung giờ; đặt/hủy lượt của **mình** |
| Hướng nghiệp: trắc nghiệm, chọn môn lớp 10, kế hoạch, ước mơ, thẻ nghề, bài phỏng vấn (`career`) | Đ, xóa | Đ, G của **mình** |
| **Sổ tay riêng**: hũ điều vui, thẻ bình an, thư gửi ngày mai (`rieng`) | Xóa (**không đọc được**) | Đ, G của **mình** |
| Ảnh: thông tin, ảnh gốc, bình luận (`photos`, `photoData`, `photos/*/comments`) | Đ, G, duyệt | Đ ảnh đã duyệt; gửi ảnh **chờ duyệt** (ảnh gốc ≤ 900KB, đúng định dạng ảnh); thả tim; bình luận (≤ 300 kí tự), xóa bình luận của mình |
| Tài khoản (`users`) | Đ, G | Đ hồ sơ của **mình** |
| Mã đăng nhập → email ảo (`loginCodes`) | Đ, G | Đ đúng một mã khi đăng nhập (kể cả chưa đăng nhập) – chỉ chứa email ảo, không có mật khẩu |
| Dữ liệu cũ của các mục đã bỏ: điểm danh, đơn xin phép, sổ liên lạc (`attendance`, `attendanceSessions`, `leaveRequests`, `contactBook`) | Đ, G (chỉ để sao lưu hoặc xóa) | – |

Kiểm tra dữ liệu khi ghi: các trường được phép, kiểu dữ liệu, độ dài (thư/tin nhắn ≤ 5000 kí tự, góp ý ≤ 2000, đề cử ≤ 1000, bình luận ≤ 300…), ảnh gốc ≤ 900KB và phải là `data:image/...;base64`, thời gian phải là giờ máy chủ. Thư ẩn danh **không được phép** chứa uid, mã học sinh hay tên.

---

## 5. Bảo mật & quyền riêng tư

- **Thư "Khi em cần", cảm xúc từng em, nhật ký chủ nhiệm**: chỉ GVCN và người gửi. Cán sự lớp và bạn bè đều không đọc được.
- **Sổ tay riêng của em** (hũ điều vui, thẻ bình an, thư gửi ngày mai): trên web chỉ em mở được, **cô cũng không xem được** và tệp sao lưu JSON không có phần này. Người quản lí dự án Firebase vẫn có thể nhìn thấy dữ liệu thô trong Firebase Console, giống mọi dữ liệu khác của web.
- **Tín hiệu 📡 có ghi tên em** để cô biết cần quan tâm ai; muốn giấu tên thì viết thư ẩn danh.
- **Web không tự báo cho ai khi em bấm 🆘**: em cần gọi 111, 115 hoặc nói với người lớn. Em có thể bấm thêm *Báo khẩn cho cô*, nhưng cô chỉ thấy khi mở web.
- **Thoát nhanh** không xóa lịch sử trình duyệt; dùng máy chung thì em nên đăng xuất.
- **Thư ẩn danh**: web không lưu tài khoản hay tên của em. Em nhận một **mã thư bí mật** (12 kí tự) để quay lại đọc lời cô. Mất mã thì không mở lại được thư đó (cô vẫn đọc và trả lời được).
- **Từ ngữ đáng lo** (tự làm hại, bạo lực, xâm hại, bắt nạt…) được nhận diện ngay trên máy em để hiện khung hỗ trợ và gắn cờ cho GVCN. Danh sách từ ngữ nằm trong `js/modules/risk.js`, có thể bổ sung.
- **Chế độ trình chiếu** (biểu tượng 🖥 trên thanh trên cùng): chữ to; các trang riêng tư (thư, nhật ký, góp ý, tài khoản…) bị ẩn; tên trong cảnh báo được làm mờ.
- **Khóa tài khoản**: Tài khoản → biểu tượng khóa. Tài khoản bị khóa không đọc, ghi được gì; mở khóa lại lúc nào cũng được.
- **Cấp lại mật khẩu** (biểu tượng 🔑 trên từng dòng): web tạo một tài khoản **mới** (vẫn mã cũ, mật khẩu mới) và vô hiệu hóa tài khoản cũ. Thư, lượt đặt lịch, ảnh của em được chuyển sang tài khoản mới. In phiếu mới để phát lại.
- **Tệp sao lưu JSON** chứa thông tin riêng của học sinh và **mật khẩu trên phiếu đăng nhập**: cất ở nơi an toàn, không gửi lên nhóm chung.
- **Đổi Gmail quản trị**: sửa ở **cả hai chỗ**, `ADMIN_EMAIL` trong `js/config.js` và hàm `isAdmin()` trong `firestore.rules` (rồi **Publish** lại Rules).
- **Video**: web chỉ giữ đường link và chỉ thành viên lớp thấy link đó, nhưng **ai có link đều mở được video**, kể cả người ngoài lớp. Chỉ đăng khi các em trong video (và gia đình) đồng ý; muốn gỡ hẳn thì xóa cả tệp gốc trên Drive/YouTube.
- Ngày sinh chỉ hiện **ngày/tháng** ở mục sinh nhật; năm sinh chỉ GVCN và em đó thấy.

---

## 6. Giới hạn của gói miễn phí, chỉ mục (index)

**Gói Spark** (đủ cho một lớp khoảng 45 học sinh):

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

**Đăng nhập:** mở địa chỉ web → thẻ **Giáo viên** → **Đăng nhập bằng Google**.

**Mỗi ngày (5 phút):**
1. **Trang chủ**: nhìn diều biết ngay tổ nào đang dẫn đầu tuần; xem nhanh thư mới (thư có 🚩 cờ đỏ cần xem **ngay**), cảnh báo cảm xúc, điểm chờ duyệt.
2. **Thi đua → Chấm nhanh**: chọn em → gõ số vào khung **⚡ Ghi nhanh tổng điểm** (VD `15`, muốn trừ thì gõ `-5`) rồi Enter, hoặc bấm từng tiêu chí. **Ghi, sang em tiếp ›** để nhập lần lượt cả lớp. **Duyệt điểm**: điểm cán sự nhập xếp theo từng tổ, ghi rõ ai nhập và giữ chức gì, duyệt từng lượt, cả tổ hoặc tất cả; lượt tự chấm cho mình có nhãn cảnh báo.
3. **Khi em cần**: đọc và trả lời thư. Tín hiệu một chạm có dấu 📡. Bí lời thì bấm **Mở lời nhanh** rồi sửa lại cho hợp với em. Em sẽ thấy *cô đã đọc* ngay khi cô mở thư, nên nếu chưa kịp trả lời hãy bấm **⏰ Cô sẽ trả lời kĩ**.

**Mỗi tuần:** xem **Xếp hạng** tuần; **Vinh danh → Trình chiếu vinh danh** trong giờ sinh hoạt lớp (bật **chế độ trình chiếu** 🖥 trước khi chiếu); đăng **Bảng tin**.

**Khi cần:** duyệt ảnh, video ở **Góc ảnh & video → Chờ duyệt** (bấm vào để xem kĩ trước khi duyệt); thêm video: mở album → **🎬 Thêm video** → dán link; mở khung giờ gặp ở **Tư vấn tâm lí → Đặt lịch**; sửa **Hướng nghiệp → Tuyển sinh**: dán link thông báo chính thức của Sở GD&ĐT.

**Tiết sinh hoạt hướng nghiệp:** mở **Hướng nghiệp → Hộ chiếu** để xem nghề được lớp thích nhất (chọn khách mời, nơi tham quan) và em nào chưa bắt đầu. Chiếu một câu chuyện ở **🎬 Thử một ngày** hoặc một tình huống ở **Tư vấn tâm lí → 🎭 Nếu là em…** cho cả lớp cùng chọn.

**Đổi ảnh bìa:** **Cài đặt lớp → 📸 Ảnh bìa 3D → Chọn tệp**, xem thử rồi bấm **Dùng làm ảnh bìa**. Tệp bìa 3D (`.json`) cho từng lớp người, bàn, bảng tách rõ; ảnh thường cũng dùng được nhưng chỉ nổi nhẹ. **Không** tải tệp bìa hay ảnh lớp lên GitHub, vì kho mã là công khai.

**Lời chào khi học sinh vào web:** **Cài đặt lớp → 👋 Lời chào khi học sinh vào web**: viết lời cô nhắn cả lớp, chọn ngày hết hạn, **Xem thử** rồi **Lưu lời chào**. Muốn tắt thì bỏ chọn ô *Chào khi các em đăng nhập*. Ai ngồi cạnh cũng nhìn thấy màn này, nên không viết chuyện riêng của một em.

**Tư vấn chọn môn lớp 10:** mở **Hướng nghiệp → 🎒 Chọn môn lớp 10**.
- Bấm **＋ Thêm tổ hợp** để nhập các tổ hợp môn mà trường THPT gần lớp mình công bố. Web xếp tổ hợp hợp nhất cho từng em.
- Bảng **Từng em** cho biết hướng ngành, bộ môn web gợi ý và bộ môn em đã chốt. Nên hỏi chuyện riêng những em chốt khác xa gợi ý.
- Ô **Quy định chọn môn** đang để *chọn 4 trong 9 môn* (Thông tư 13/2022). Tháng 12/2026 Bộ GD&ĐT đang lấy ý kiến dự thảo thay đổi; khi có quyết định chính thức cô chỉ cần chọn lại ở ô này, bài các em đã làm được tính lại ngay.
- Bấm **👀 Làm thử như học sinh** để xem bài trắc nghiệm, không lưu kết quả.

**Minh chứng SKKN:** **Thống kê & minh chứng** → chọn khoảng **trước** và **sau** khi áp dụng biện pháp → **So sánh** → **Xuất CSV** hoặc **In báo cáo**. **Giới thiệu sáng kiến**: nhập tên, mục tiêu, biện pháp.

**Hằng tháng:** **Dữ liệu → Sao lưu (JSON)**, cất tệp ở nơi an toàn.

### 7.2. Dành cho học sinh

1. Mở địa chỉ web trên phiếu → nhập **mã** (ví dụ `hs07`) và **mật khẩu** trên phiếu → **Đăng nhập**. Chỉ tick "Ghi nhớ đăng nhập" nếu là máy riêng của em.
2. **Mỗi ngày**: trả lời Chín bằng cách bấm một trong 5 khuôn mặt trên trang chủ. Chỉ cô và em xem được cảm xúc của em; hôm em buồn, Chín chỉ ngồi cạnh chứ không làm mặt buồn, để bạn ngồi bên không đoán ra.
3. **Thi đua**: xem bảng xếp hạng tổ, điểm cộng/trừ của riêng em. Nếu em trong **ban cán sự** (tổ trưởng, lớp trưởng, lớp phó, sao đỏ…): vào **Thi đua → Nhập điểm** để ghi điểm cho bạn theo tiêu chí hoặc gõ thẳng số tổng; điểm chờ cô duyệt.
4. **🎵 Góc âm nhạc** (nút nốt nhạc trên đầu trang): chọn **Thư giãn** hoặc **Truyền động lực**. Trong giờ học nhớ tắt nhạc.
5. **Khi em cần**: chọn một cánh cửa. Không muốn viết thì **📡 Gửi tín hiệu** (có ghi tên em). Muốn kể thì viết thư cho cô, có sẵn câu mở lời. Gửi **có tên** để trò chuyện với cô, hoặc **ẩn danh**: hãy **chép lại mã thư bí mật** để quay lại đọc lời cô. Chỉ cô và em đọc được thư.
6. **Nếu em đang gặp nguy hiểm hoặc có ý định làm hại bản thân: gọi ngay 111 (miễn phí, 24/7) hoặc 115, và nói với một người lớn em tin tưởng.**
7. **Tư vấn tâm lí → 🔋 Trạm sạc**: khi thấy lo, buồn, giận hay cạn pin, chọn cảm giác của em rồi làm thử một cách 1–5 phút. **🎭 Nếu là em…**: tập xử lí chuyện khó trước khi nó xảy ra.
8. **Hướng nghiệp → 🛂 Hộ chiếu**: làm từng chặng để đủ 8 con dấu, từ trắc nghiệm Holland, lật thẻ nghề, thử một ngày, la bàn chọn đường tới phỏng vấn một người lớn, ước mơ, kế hoạch và thư gửi chính em. Định học THPT thì làm thêm **🎒 Chọn môn lớp 10**, thử ghép vài tổ hợp rồi bấm **💾 Lưu bộ môn này**.
9. Các mục khác: **Góc ảnh & video** (gửi ảnh từ máy, gửi video bằng link – cô duyệt rồi mới hiện), **Gương tốt**, **Góp ý**, **Bình chọn** (ẩn danh), **Tư vấn tâm lí** (bài viết, đặt lịch gặp).
10. Quên mật khẩu: báo cô để cô cấp phiếu mới. **Không cho bạn mượn tài khoản.**

---

## 8. Xử lí sự cố thường gặp

| Hiện tượng | Cách xử lí |
|---|---|
| Trang báo "Chưa cấu hình Firebase" | Chưa điền `firebaseConfig` trong `js/config.js` (Bước 5), hoặc GitHub Pages chưa cập nhật – chờ 2 phút rồi tải lại. |
| Đăng nhập Google báo *unauthorized-domain* | Chưa thêm `ten-tai-khoan.github.io` vào **Authorized domains** (Bước 7). |
| Đăng nhập Google được nhưng báo không phải GVCN / "Missing or insufficient permissions" | Gmail trong `config.js` và `firestore.rules` chưa khớp nhau hoặc chưa **Publish** Rules (Bước 4, 5). |
| Học sinh báo sai mật khẩu | Kiểm tra mã (hs + số), chữ thường. Vẫn sai → Tài khoản → cấp lại mật khẩu → in phiếu mới. |
| Mã ph… báo *"Tài khoản phụ huynh không còn dùng nữa"* | Đúng như vậy: web chỉ còn dành cho học sinh và cô chủ nhiệm. |
| Học sinh đăng nhập được nhưng không thấy gì | Tài khoản đang bị khóa hoặc đã được thay bằng tài khoản mới. |
| Cán sự ghi điểm báo *"Web chưa cho phép em ghi điểm này"* | Cô chưa dán bản `firestore.rules` mới nhất vào Firebase rồi **Publish** (Bước 4). |
| Học sinh thấy dòng *"Đang lưu trên máy này"* ở hũ điều vui, thẻ bình an, thư gửi ngày mai; hoặc cô không thấy thẻ nghề, bài phỏng vấn của em | Cô chưa dán bản `firestore.rules` mới nhất (Bước 4). Dán xong, em mở lại mục đó trên đúng máy cũ thì phần đã làm tự chuyển lên. |
| Cấp tài khoản báo quá nhiều yêu cầu | Giới hạn ~100 tài khoản/giờ: chờ 1 giờ rồi bấm lại. |
| Ảnh tải lên lâu | Ảnh được nén trên máy trước khi gửi; điện thoại cũ có thể mất vài giây mỗi ảnh. Có thể dùng link Google Drive (ảnh chia sẻ "Bất kì ai có đường liên kết"). |
| Video không xem được trong web | Google Drive: đổi quyền chia sẻ thành **“Bất kỳ ai có đường liên kết”**; video mới tải lên cần chờ vài phút để Drive xử lí. YouTube: để **“Không công khai”**, không để “Riêng tư”, và không tắt mục cho phép nhúng. Vẫn không được thì bấm “Mở ở YouTube/Google Drive” dưới video. |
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

Bộ kiểm thử (`tests/rules.test.mjs`) chạy trên emulator và kiểm tra các tình huống: GVCN/học sinh/tài khoản khóa/người lạ; học sinh không sửa được điểm; tài khoản phụ huynh cũ không đọc, ghi được gì; thư "Khi em cần" chỉ GVCN và người gửi đọc được; thư ẩn danh không lưu danh tính; sổ tay riêng chỉ chính em mở được; giới hạn kích thước ảnh (≤ 900KB) và thư (≤ 5000 kí tự)…

### Ghi chú kĩ thuật

- Firebase Web SDK dạng module, nạp từ `https://www.gstatic.com/firebasejs/<phiên bản>/...` (xem `js/firebase.js`).
- Tạo tài khoản học sinh bằng một **Firebase app phụ** (`initializeApp(config, 'secondary')`, lưu phiên trong bộ nhớ) để GVCN không bị đăng xuất.
- Điều hướng bằng hash (`#/thi-dua?tab=xep-hang`), mỗi chức năng một module trong `js/modules/`, nạp khi cần.
- Giao diện 3D dùng [three.js](https://threejs.org) (MIT, đặt sẵn trong `js/vendor/`, khoảng 150 KB khi tải), mọi hình đều nặn bằng mã, không dùng mô hình tải từ mạng. Thư viện chỉ được nạp khi máy có WebGL2 và không bật tiết kiệm dữ liệu.
- 3D tự nhẹ đi khi máy chậm: giảm độ nét, rồi bỏ bóng đổ, rồi trở về hình phẳng SVG. Rời khỏi màn hình hoặc để yên 90 giây thì ngừng vẽ cho đỡ tốn pin. Máy bật "giảm chuyển động" thì mọi thứ đứng yên.
- Sửa hình tò he trong `js/modules/to-he.js` xong thì chạy `node tools/nan-anh.cjs` để chụp lại ảnh menu.
- Ảnh bìa lưu ở `content/bia` (dưới 900 KB), phần nhẹ ở `settings/app.cover`. Tệp `.json` gồm `loai: "bia-3d"`, `photo`, `back` (nền đã vá phía sau người), `depth` (kênh đỏ: độ sâu ảnh, kênh lục: độ sâu nền), `focus`, `cx`, `cy`. Trình duyệt giữ ảnh trong phiên đang mở, đăng xuất là xóa.
- Biểu đồ vẽ bằng SVG thuần (`js/modules/charts.js`), có bảng số liệu đi kèm.

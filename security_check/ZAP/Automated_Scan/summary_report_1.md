# Thông tin lần quét

- **Ngày tạo báo cáo:** 09/12/2026, lúc 14:32:50
- **Công cụ:** OWASP ZAP by Checkmarx, phiên bản 2.17.0
- **Loại quét:** Automated Scan
- **Target:** `http://localhost:3000`
- **Context:** Không chọn context riêng; ZAP quét tất cả context mặc định
- **Commit khi quét:** `6a52b19b9748632605f03b839e2b6a8fbf5108f2`
- **Phiên bản ứng dụng:** `1.0.0`
- **Risk được đưa vào báo cáo:** High, Medium, Low, Informational
- **Confidence được đưa vào báo cáo:** User Confirmed, High, Medium, Low
- **Bản báo cáo HTML đầy đủ:** Không lưu trong repository; archive nén `2026-12-09-ZAP-Report.tar.gz` (34 KB)

Kết quả ghi nhận tổng cộng **13 cảnh báo** (0 mức Cao, 6 mức Trung bình, 2 mức Thấp và 5 mức Thông tin).

Phần lớn các cảnh báo xuất phát từ việc thiếu các HTTP Security Header mặc định của Express và một lỗi xử lý ngoại lệ ở trang đăng ký:

### 1. Mức độ Trung bình (Medium Risk – 6 cảnh báo)

* **Lỗi server 500 khi nhập dữ liệu lạ (`Format String Error` tại `POST /register`):** Khi ZAP gửi chuỗi ký tự đặc biệt (`%1!s%2!s...`) vào trường `email`, server trả về lỗi `500 Internal Server Error` ("Lỗi hệ thống, vui lòng thử lại sau"). Trên Node.js/Express, đây không phải lỗi Format String như ngôn ngữ C/C++, mà cho thấy **backend chưa validate định dạng email chặt chẽ hoặc xử lý ngoại lệ (try/catch) chưa tốt** dẫn đến sập luồng xử lý khi gặp dữ liệu bất thường.


* **Thiếu header Content Security Policy (`CSP Header Not Set`):** Các trang HTML (như `/categories/7`) chưa cấu hình header `Content-Security-Policy`, làm giảm khả năng ngăn chặn tấn công XSS (chèn mã độc JavaScript).


* **Cấu hình CSP chưa đủ ở trang lỗi (`CSP: Failure to Define Directive with No Fallback`):** Ở trang báo lỗi 404 (`/sitemap.xml`), Express tự gắn `Content-Security-Policy: default-src 'none'`, nhưng thiếu chỉ thị `frame-ancestors` và `form-action` (hai chỉ thị này không tự kế thừa từ `default-src`).


* **Thiếu chống nhúng iframe (`Missing Anti-clickjacking Header`):** Trang web thiếu header `X-Frame-Options` hoặc `frame-ancestors`, khiến kẻ tấn công có thể nhúng trang của bạn vào thẻ `<iframe>` trên web giả mạo để lừa người dùng bấm nhầm (Clickjacking).


* **Thiếu mã chống giả mạo yêu cầu (`Absence of Anti-CSRF Tokens`):** Form đăng ký (`POST /register`) không có CSRF token ẩn. (Lưu ý: Cookie `token` khi đăng nhập của bạn đã bật `SameSite=Strict` nên giảm được phần lớn rủi ro CSRF, nhưng vẫn nên bổ sung token cho các form quan trọng).


* **Thiếu thuộc tính toàn vẹn tài nguyên (`Sub Resource Integrity Attribute Missing`):** Thẻ `<link>` nhúng Google Fonts (`fonts.googleapis.com`) không có thuộc tính `integrity`. *(Thực tế: Google Fonts trả về file CSS thay đổi theo từng trình duyệt nên thường không dùng SRI; cảnh báo này có thể bỏ qua).*



### 2. Mức độ Thấp (Low Risk – 2 cảnh báo)

* **Lộ thông tin công nghệ server (`X-Powered-By`):** Header phản hồi luôn có dòng `X-Powered-By: Express`, giúp kẻ tấn công biết ngay backend đang chạy Express.js.


* **Thiếu chống đoán định dạng file (`X-Content-Type-Options Header Missing`):** Các trang thông thường thiếu header `X-Content-Type-Options: nosniff`, dễ bị trình duyệt cũ tự động suy đoán sai kiểu MIME.



### 3. Mức độ Thông tin (Informational – 5 cảnh báo)

Đây là các ghi nhận của công cụ quét, **không phải lỗ hổng bảo mật**:

* **Báo động giả về XSS (`User Controllable HTML Element Attribute` tại `GET /?page=20`):** ZAP thấy số `20` nằm trong thuộc tính `width="20"` của icon `<svg>` nên tưởng nhầm tham số `page=20` bị chèn thẳng vào HTML. Đây là **False Positive** (kích thước icon cố định).


* **Lộ comment trong mã nguồn (`/js/user.js`):** File JS public vẫn còn các dòng ghi chú tiếng Việt (chứa từ khóa `user`). Không nguy hiểm nhưng nên minify/xóa comment khi deploy thật.


* **Nhận diện luồng xác thực & phiên (`Authentication Request` & `Session Management`):** ZAP xác định được form `POST /login` và cookie `token` (JWT của bạn đã cấu hình tốt với cờ `HttpOnly; SameSite=Strict`).


* **Khác biệt phản hồi theo trình duyệt (`User Agent Fuzzer`):** Phản hồi `409 Conflict` khi test đăng ký trùng email với User-Agent khác nhau.



---

### Hướng khắc phục nhanh trên Express.js

1. **Xử lý triệt để 5/8 lỗi header cùng lúc:** Cài đặt và kích hoạt middleware **`helmet`** (`app.use(helmet())`). Thư viện này sẽ tự động ẩn `X-Powered-By`, thêm `X-Content-Type-Options: nosniff`, `X-Frame-Options`, và thiết lập `Content-Security-Policy` chuẩn.
2. **Sửa lỗi 500 tại `POST /register`:** Kiểm tra lại controller đăng ký để đảm bảo dữ liệu đầu vào (`email`, `username`, `password`) được validate định dạng trước khi đưa vào database/query và bắt lỗi đầy đủ thay vì trả về HTTP 500.


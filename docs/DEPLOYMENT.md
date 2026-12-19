# Cấu hình dịch vụ Backend

Xem [README](../README.md) để cài đặt cục bộ. Khi chuẩn bị bản trình diễn, kiểm tra danh mục trước khi thử gửi OTP.

## Gmail API cho email OTP

1. Trong dự án Google Cloud của nhóm, bật Gmail API và cấu hình màn hình đồng ý OAuth. Nếu ứng dụng đang thử nghiệm, thêm tài khoản gửi vào danh sách người dùng thử.
2. Tạo OAuth client loại Web application. Nếu dùng [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/), khai báo địa chỉ chuyển hướng `https://developers.google.com/oauthplayground`.
3. Trong Playground, chọn dùng thông tin OAuth của chính dự án và chế độ Offline. Cấp quyền `https://www.googleapis.com/auth/gmail.send` bằng tài khoản gửi rồi đổi mã ủy quyền để nhận refresh token.
4. Điền `GMAIL_USER`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` và `GMAIL_REFRESH_TOKEN` vào môi trường Backend rồi khởi động lại. Chỉ thử với hộp thư do nhóm quản lý.

Nếu đăng ký trả `503`, kiểm tra cấu hình Gmail và quyền gửi thư. Phản hồi chung của chức năng quên mật khẩu không xác nhận email đã được gửi.

## Đưa Backend lên máy chủ

- Cài thư viện bằng `npm ci` và chạy `npm start`. Đặt `NODE_ENV=production` và khai báo biến môi trường theo [tệp mẫu](../.env.example).
- Kiểm tra kết nối MySQL và Redis từ máy chủ. Đặt `REDIS_TLS=true` nếu dịch vụ Redis yêu cầu TLS.
- Dùng HTTPS. Ưu tiên chuyển tiếp `/api/v1` trên cùng tên miền với Frontend để trình duyệt gửi cookie phiên. Chỉ cấu hình `TRUST_PROXY` cho proxy tin cậy.
- Kiểm tra `/api/v1/health`, mở danh mục rồi đăng nhập và tải lại trang để kiểm tra phiên.

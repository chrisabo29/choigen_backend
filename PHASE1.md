# Kiểm thử 1 · Xác thực và hồ sơ

Khởi động Backend và hoàn tất [cấu hình Gmail API](docs/DEPLOYMENT.md#gmail-api-cho-email-otp). Trong Postman, đặt `baseUrl` thành `http://localhost:5000/api/v1`, URL API trên Render hoặc URL của môi trường kiểm thử. Bật Cookie Jar, dùng một hostname xuyên suốt và gửi JSON khi có body. Dùng địa chỉ kiểm thử mà bạn nhận được email.

| Bước | Request sau `{{baseUrl}}` | Kết quả cần xác nhận |
|---|---|---|
| 1 | `GET /health` | `200`, có envelope thành công. |
| 2 | `POST /auth/register` với `full_name`, `email`, `password` | `200`, lưu `data.registrationToken` và kiểm tra thư xác thực. Gửi lại ngay cùng email nhận `429`. Lỗi dịch vụ gửi nhận `503`. |
| 3 | `POST /auth/verify-email` với `email`, `otp`, `registrationToken` | Mã hoặc token sai nhận `400`. Giá trị hợp lệ nhận `201`, phát lại nhận `400`. |
| 4 | `POST /auth/login` với `email`, `password` | `200`, lưu `data.accessToken`. Kiểm tra cookie `choigen_refresh`. |
| 5 | `GET /auth/me`, `GET /users/me`, `PUT /users/me` với `{"full_name":"Tên thử nghiệm"}` | Gửi Bearer token. Hai GET trả cùng hồ sơ. PUT đổi họ tên. Thiếu token nhận `401`. |
| 6 | `POST /auth/refresh-token` | Body trống. Cookie đổi và có access token mới. Thử cookie cũ riêng nhận `401`. |
| 7 | `POST /auth/logout`, rồi `POST /auth/refresh-token` | Logout nhận `200`. Refresh với phiên đã thu hồi nhận `401`. |
| 8 | `POST /auth/forgot-password` với `email` | Email đã đăng ký và email chưa đăng ký nhận cùng phản hồi `200`. Kiểm tra thư đặt lại mật khẩu riêng cho địa chỉ đã đăng ký. |
| 9 | `POST /auth/verify-reset-otp` với `email`, `otp`, rồi `POST /auth/reset-password` với `resetToken`, `newPassword` | Reset thành công nhận `200`. Token đã dùng nhận `400`. Mật khẩu và refresh token cũ bị từ chối. |
| 10 | `PUT /users/me/password` với `currentPassword`, `newPassword` | Đăng nhập hai phiên kiểm thử. Đổi mật khẩu bằng Bearer token của một phiên, sau đó kiểm tra cả hai refresh token cũ nhận `401`. |

Với cả hai thư, kiểm tra tiêu đề, logo nhúng và mã 6 chữ số. Nhập mã trong 5 phút kể từ lúc Backend cấp OTP. Xem [chi tiết API](docs/API_DOCUMENTATION.md#xác-thực-và-hồ-sơ) và [quy tắc phiên](docs/BUSINESS_RULES.md#tài-khoản-và-phiên).

## Các luồng kiểm thử khác

- [2 · Thương hiệu](PHASE2.md)
- [3 · Sản phẩm và thông số](PHASE3.md)
- [4 · Đánh giá và quảng cáo](PHASE4.md)
- [5 · So sánh và đề xuất](PHASE5.md)
- [6 · Lưu và xem lịch sử](PHASE6.md)

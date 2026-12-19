# Kiểm thử 1 · Xác thực và hồ sơ

Đặt `baseUrl` trong Postman là `http://localhost:5000/api/v1`, bật lưu cookie và gửi dữ liệu dạng JSON. Dùng hộp thư thử nghiệm đã [cấu hình Gmail API](docs/DEPLOYMENT.md). Các bảng trong sáu phần mô tả kết quả mong đợi.

| Ca / yêu cầu | Tiền điều kiện | Đầu vào | Bước thực hiện | Kết quả mong đợi |
|---|---|---|---|---|
| BE-T01 / BE-01 | Gmail API, Redis và MySQL hoạt động | Email chưa dùng, họ tên, mật khẩu hợp lệ | `POST /auth/register`; thử gửi lại ngay | `200` kèm `registrationToken` và thư OTP. Lặp trong thời gian chờ trả `429`. Gmail gửi thất bại ở bước đăng ký trả `503`. |
| BE-T02 / BE-01 | Có challenge đăng ký | Email, OTP 6 số, `registrationToken` | `POST /auth/verify-email` với mã sai, rồi thử mã đúng trong 5 phút; gửi lại mã đã dùng | Sai trả `400`; đúng trả `201` và hồ sơ; mã đã dùng trả `400`. |
| BE-T03 / BE-02 | Tài khoản đã xác minh | Email/mật khẩu; `rememberMe` true, false hoặc bỏ qua | `POST /auth/login`; kiểm tra body và Set-Cookie | `200` với access token, `expiresIn: 900`. Ghi nhớ có `Max-Age=604800`; chế độ còn lại dùng cookie phiên. |
| BE-T04 / BE-02 | Có refresh cookie và access token | Cookie hợp lệ, sau đó cookie đã xoay | `POST /auth/refresh-token`, thử lại bằng cookie trước rotation | `200` với JWT và cookie mới, giữ hạn chót; cookie trước rotation trả `401`. |
| BE-T05 / BE-02 | Hai phiên độc lập | Cookie và JWT của phiên A | Logout A, thử refresh và đọc `/auth/me` của A; thử lại B | A xóa cookie và bị `401` với token gắn phiên đã thu hồi; B vẫn hoạt động. |
| BE-T06 / BE-03 | Có JWT còn hiệu lực | Họ tên mới | `GET /auth/me`, `GET /users/me`, `PUT /users/me` | GET trả cùng hồ sơ; PUT đổi họ tên; thiếu JWT trả `401`. |
| BE-T07 / BE-01 | Một email tồn tại và một email chưa đăng ký | Hai request quên mật khẩu | `POST /auth/forgot-password` cho cả hai | Cả hai trả một phản hồi chung `200`; kiểm tra thư dành cho tài khoản tồn tại. |
| BE-T08 / BE-01 | Có OTP đặt lại mật khẩu | Email, OTP, mật khẩu mới | `POST /auth/verify-reset-otp` rồi `POST /auth/reset-password`; thử phát lại token | Reset lần đầu thành công; phát lại trả `400`; mật khẩu và refresh cũ không dùng được. |
| BE-T09 / BE-03 | Hai phiên của cùng tài khoản | Mật khẩu hiện tại và mới | `PUT /users/me/password` bằng JWT; thử refresh hai phiên cũ | `200` và xóa cookie ở phiên gọi; cả hai refresh cũ trả `401`. |

## Điều hướng kiểm thử

- [Thương hiệu](PHASE2.md)
- [Sản phẩm và thông số](PHASE3.md)
- [Đánh giá và quảng cáo](PHASE4.md)
- [So sánh và đề xuất](PHASE5.md)
- [Lịch sử](PHASE6.md)

[Quy tắc nghiệp vụ](docs/BUSINESS_RULES.md)

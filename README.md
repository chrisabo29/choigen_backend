# CHOIGEN · Backend

Backend cung cấp API cho ứng dụng hỗ trợ lựa chọn sản phẩm CHOIGEN. Từ một từ khóa hoặc liên kết sản phẩm, hệ thống tìm nhóm phù hợp trong danh mục để người dùng so sánh các lựa chọn trên cùng cơ sở.

## Chức năng chính

| Nghiệp vụ | Hệ thống xử lý |
|---|---|
| Danh mục | Tra cứu thương hiệu, sản phẩm, thông số, đánh giá tổng hợp và quảng cáo theo trang |
| Tìm kiếm | Nhận diện nhóm từ tên, từ khóa hoặc liên kết Shopee đã lưu. Lọc theo thương hiệu, khoảng giá và mức đánh giá |
| So sánh | Kiểm tra 2–4 sản phẩm cùng nhóm và lập bảng đối chiếu |
| Đề xuất | Xếp hạng theo đánh giá, giá và lượt bán. Trả điểm thành phần để giải thích kết quả |
| Tài khoản | Xác minh email bằng OTP, đăng nhập, quản lý phiên, cập nhật hồ sơ và mật khẩu |
| Lịch sử | Lưu thứ tự sản phẩm và ghi chú, cho phép chủ tài khoản xem hoặc xóa kết quả |

API danh mục hiện phục vụ tra cứu. Nhóm cung cấp dữ liệu ban đầu qua các tệp SQL của Database.

## Công nghệ và cấu trúc

Node.js và Express 5 xử lý HTTP. Backend dùng mysql2 để truy vấn MySQL, Redis để quản lý phiên và OTP, Joi để kiểm tra đầu vào, bcrypt và JWT cho xác thực, Gmail API để gửi thư.

- `routes/` và `controllers/` tiếp nhận yêu cầu.
- `middlewares/` và `validations/` kiểm tra quyền truy cập và dữ liệu.
- `services/` xử lý nghiệp vụ, gồm cả xếp hạng trong `scoring/`.
- `models/` truy vấn dữ liệu. `config/` chứa cấu hình kết nối và trọng số.
- `scripts/` chứa các công cụ kiểm tra API và xếp hạng.

## Chạy trên máy cá nhân

Dùng Node.js 24 và npm. Khởi động MySQL 8 và Redis. Chạy lần lượt `choigen_create_database.sql` và `choigen_insert_data.sql` trong kho Database trên cơ sở dữ liệu mới.

Trong PowerShell tại thư mục Backend, cài thư viện và tạo tệp cấu hình nếu chưa có.

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Chỉnh `.env` theo máy của bạn. Giữ các giá trị riêng tư ngoài Git.

| Biến | Cách thiết lập |
|---|---|
| `NODE_ENV`, `PORT`, `FRONTEND_ORIGIN` | Dùng `development`, `5000` và `http://localhost:5173`, không thêm dấu `/` cuối địa chỉ |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Máy chủ MySQL, cổng thường dùng `3306`, tên `choigen_db` và tài khoản cục bộ |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_USERNAME`, `REDIS_PASSWORD` | Điền theo Redis đang chạy, thường dùng cổng `6379` |
| `JWT_ACCESS_SECRET`, `AUTH_HMAC_SECRET` | Tạo hai giá trị ngẫu nhiên độc lập, mỗi giá trị tối thiểu 32 byte |
| `GMAIL_*` | [Thiết lập Gmail API](docs/DEPLOYMENT.md) để thử đăng ký và khôi phục mật khẩu |

Chạy `npm run dev`. Mở [trang kiểm tra API](http://localhost:5000/api/v1/health) và [danh sách sản phẩm](http://localhost:5000/api/v1/products) để kiểm tra kết nối và dữ liệu mẫu. Có thể thử danh mục và so sánh khi chưa cấu hình gửi thư.

## Tài liệu liên quan

[API](docs/API_DOCUMENTATION.md) · [Nghiệp vụ](docs/BUSINESS_RULES.md) · [Kiến trúc](docs/ARCHITECTURE.md) · [Tích hợp](docs/FRONTEND_INTEGRATION_GUIDE.md) · [Kiểm thử](PHASE1.md)

- [Frontend](https://github.com/chrisabo29/choigen_frontend) hiển thị kết quả cho người dùng.
- **Database** · Cần bổ sung URL GitHub. Thư mục `database` hiện chưa cấu hình Git remote.

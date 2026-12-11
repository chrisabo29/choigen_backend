# CHOIGEN Backend

API Express của website tìm kiếm, so sánh và xếp hạng sản phẩm. Dự án gồm [Backend](./), [Frontend](../frontend/README.md) và [database](../database/).

## Công nghệ và cấu trúc

Backend chạy Node.js với CommonJS, Express 5, Joi, JWT qua `jsonwebtoken` và bcrypt. `googleapis` gửi email OTP qua Gmail API bằng HTTPS và OAuth 2.0. Model dùng SQL thuần qua `mysql2/promise` với MySQL 8.0.16 trở lên. Redis lưu phiên refresh, thử thách OTP, token đặt lại mật khẩu và bộ đếm giới hạn yêu cầu. Frontend dùng React và Vite.

```mermaid
flowchart LR
    UI["React"] --> API["Express routes"]
    API --> MW["Middleware"]
    MW --> C["Controller"]
    C --> S["Service"]
    S --> M["Model"]
    M --> DB[("MySQL")]
    S --> R[("Redis")]
    S --> MAIL["Gmail API qua HTTPS"]
    MW --> R
```

| Thư mục hoặc file | Vai trò |
|---|---|
| `server.js`, `routes/` | Khởi tạo Express, kết nối dịch vụ và đăng ký router `/api/v1`. |
| `middlewares/`, `validations/` | JWT, origin, rate limit, Joi và định dạng lỗi. |
| `controllers/`, `services/` | Điều phối request, xử lý nghiệp vụ và tính điểm. |
| `models/`, `entities/` | Truy vấn MySQL và biểu diễn bản ghi. |
| `config/`, `utils/` | Kết nối, thiết lập xác thực và hàm dùng chung. |
| `templates/`, `assets/` | Email OTP và ảnh đính kèm. |
| `test/`, `scripts/` | Bài kiểm thử Node.js và công cụ kiểm tra với dữ liệu mẫu. |
| `docs/`, `PHASE*.md` | Tài liệu tham chiếu và kịch bản kiểm thử theo luồng. |

## Cài đặt cục bộ

1. Dùng Node.js 24 và npm. Khởi động MySQL và Redis. Nếu cần gửi email OTP, chuẩn bị Gmail cá nhân và cấp quyền theo [hướng dẫn Gmail API](docs/DEPLOYMENT.md#gmail-api-cho-email-otp).
2. Với database trống, đăng nhập bằng MySQL CLI và nạp schema. Nếu đang dùng schema cũ thiếu `products.sales_count`, áp dụng [migration](../database/choigen_add_sales_count.sql) theo [hướng dẫn deploy](docs/DEPLOYMENT.md).
3. Nếu cần danh mục cho môi trường phát triển riêng, nạp [seed mẫu](../database/choigen_insert_data.sql) sau schema. Seed có tài khoản kiểm thử. Dùng database trống đã tạo riêng để nạp seed.
4. Trong `backend`, sao chép [.env.example](.env.example) thành `.env` và điền giá trị cục bộ. Giữ `.env` trong môi trường chạy.

Chạy `mysql -u <user> -p` từ thư mục `backend`, rồi nhập lệnh sau trong MySQL CLI.

```sql
SOURCE ../database/choigen_create_database.sql;
```

Nạp dữ liệu mẫu khi cần.

```sql
SOURCE ../database/choigen_insert_data.sql;
```

### Cấu hình Backend

| Biến | Cách dùng |
|---|---|
| `PORT`, `NODE_ENV` | Cổng mặc định 5000. `production` bật cờ `Secure` trên cookie refresh. |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Kết nối MySQL. Cổng mặc định 3306. DDL và seed dùng database `choigen_db`. |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_USERNAME`, `REDIS_PASSWORD` | Kết nối Redis. Host mặc định `127.0.0.1`, cổng `6379`, username `default`. |
| `JWT_ACCESS_SECRET`, `AUTH_HMAC_SECRET` | Hai bí mật khác nhau, mỗi giá trị tối thiểu 32 byte. |
| `GMAIL_USER` | Địa chỉ Gmail cá nhân đã cấp quyền gửi, dạng `ten@gmail.com`. Backend dùng địa chỉ này trong trường `From`. |
| `GMAIL_CLIENT_ID` | Client ID của OAuth 2.0 client loại Web application trong Google Cloud. |
| `GMAIL_CLIENT_SECRET` | Client secret của cùng OAuth client. Giữ ở Backend. |
| `GMAIL_REFRESH_TOKEN` | Refresh token do tài khoản `GMAIL_USER` cấp cho cùng OAuth client với scope `https://www.googleapis.com/auth/gmail.send`. SDK dùng token này để lấy access token gửi email. Giữ ở Backend. |
| `FRONTEND_ORIGIN` | Origin chính xác, gồm scheme và cổng nếu có, bỏ dấu `/` cuối. Dùng `http://localhost:5173` nếu Vite chạy tại địa chỉ mặc định. Có thể bỏ biến khi cùng origin. |
| `TRUST_PROXY` | Tùy chọn cho danh sách IP hoặc CIDR của proxy đáng tin cậy. Xem [cấu hình production](docs/DEPLOYMENT.md). |

Có thể chạy lệnh dưới đây hai lần để tạo hai bí mật độc lập.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

## Chạy và kiểm thử

```sh
npm ci
npm run dev
```

`npm run dev` dùng `node --watch`. `npm start` chạy một tiến trình Node.js. Express chỉ bắt đầu lắng nghe sau khi kiểm tra cấu hình xác thực, kết nối MySQL và kết nối Redis. `GET /api/v1/health` kiểm tra HTTP của Express. Để chạy cả giao diện, xem [hướng dẫn Frontend](../frontend/README.md).

| Lệnh từ thư mục Backend | Phạm vi |
|---|---|
| `npm test` | Kiểm thử Node.js cho xếp hạng, so sánh và cấu hình triển khai. |
| `node scripts/smoke-api.js` | Kiểm tra API qua HTTP với MySQL và Redis cục bộ, dùng danh mục mẫu. |
| `node scripts/verify-ranking.js` | Đọc danh mục và tạo lại báo cáo kiểm định. Xem [báo cáo và điều kiện chạy](docs/RANKING_VALIDATION.md). |

## Tài liệu

- [API và ví dụ](docs/API_DOCUMENTATION.md), [nghiệp vụ](docs/BUSINESS_RULES.md), [schema MySQL](docs/DATABASE_SCHEMA.md) và [công thức xếp hạng](docs/SCORING.md).
- [Tích hợp Frontend](docs/FRONTEND_INTEGRATION_GUIDE.md), [kịch bản Postman](PHASE1.md) và [triển khai production](docs/DEPLOYMENT.md).

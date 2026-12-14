# Triển khai CHOIGEN

## Chuẩn bị

- Dùng Node.js 24. Cài dependency từ lockfile bằng `npm ci`. Backend chạy `npm ci --omit=dev` và `npm start`; Frontend chạy `npm run build` rồi phục vụ nội dung `dist/`.
- Cấp biến Backend theo [cấu hình môi trường](../README.md#cấu-hình-backend). Đặt `NODE_ENV=production`, dùng hai bí mật JWT và HMAC độc lập và cấp giá trị qua môi trường chạy. Các biến `VITE_*` được đưa vào bundle và chỉ chứa thông tin công khai.
- Tạo database bằng [DDL](../../database/choigen_create_database.sql). Nếu môi trường cũ thiếu `products.sales_count`, sao lưu rồi áp dụng [migration](../../database/choigen_add_sales_count.sql). Import dữ liệu danh mục đã duyệt bằng quy trình riêng. Seed mẫu chứa tài khoản kiểm thử.
- Dùng tài khoản MySQL riêng có quyền tối thiểu. Đặt MySQL và Redis trong mạng riêng. Cấu hình mã hóa ở hạ tầng nếu kết nối đi qua mạng không tin cậy. Tách Redis của production khỏi môi trường phát triển.
- Nếu đóng gói Backend bằng npm, chạy `npm pack --dry-run --json` và kiểm tra danh sách file. `package.json#files` liệt kê mã và asset cần để chạy, gồm ảnh logo email OTP.

## Gmail API cho email OTP

Backend trên Render Free dùng `googleapis` để gọi Gmail API v1 qua HTTPS. Tài khoản Gmail cá nhân đã cấp quyền OAuth 2.0 dùng làm địa chỉ gửi. Cách này không cần mua tên miền gửi riêng hay khai báo host, port hoặc mật khẩu SMTP. [Gửi thư bằng Gmail API](https://developers.google.com/workspace/gmail/api/guides/sending) · [Render Free](https://render.com/docs/free#other-limitations)

### Thiết lập Google Cloud và OAuth 2.0

1. Tạo hoặc chọn một project trong Google Cloud Console dành cho CHOIGEN. [Thiết lập project](https://developers.google.com/workspace/guides/create-project)
2. Vào **APIs & Services → Library**, tìm **Gmail API** và chọn **Enable**. [Bật API](https://developers.google.com/workspace/guides/enable-apis)
3. Mở **Google Auth Platform → Branding**. Nếu chưa cấu hình, chọn **Get started**.
4. Điền tên ứng dụng, email hỗ trợ và email liên hệ cho OAuth consent screen. Chọn **External** trong **Audience** khi thiết lập theo luồng Testing cho Gmail cá nhân. Trong **Data Access**, thêm scope `https://www.googleapis.com/auth/gmail.send`. Scope này chỉ cấp quyền gửi email. [Cấu hình OAuth consent](https://developers.google.com/workspace/guides/configure-oauth-consent) · [Gmail API scopes](https://developers.google.com/workspace/gmail/api/auth/scopes)
5. Trong **Audience → Test users**, thêm đúng Gmail sẽ gửi OTP khi publishing status là **Testing**. [Quản lý audience](https://support.google.com/cloud/answer/15549945)
6. Trong **Google Auth Platform → Clients**, chọn **Create client → Web application**. Lấy Client ID và Client Secret của client này. [Tạo OAuth client](https://developers.google.com/identity/protocols/oauth2/web-server)
7. Nếu cấp token bằng Google OAuth 2.0 Playground, thêm chính xác `https://developers.google.com/oauthplayground` vào **Authorized redirect URIs** của client vừa tạo. URI này phục vụ bước cấp token qua Playground. Backend hiện không có route callback Google.
8. Trong Playground, mở phần cài đặt, chọn **Use your own OAuth credentials**, điền Client ID và Client Secret, rồi chọn **Offline**. Nhập scope `https://www.googleapis.com/auth/gmail.send`, chọn **Authorize APIs** bằng tài khoản gửi và chọn **Exchange authorization code for tokens**. Lưu refresh token được cấp cho chính OAuth client này. [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/)
9. Điền bốn biến bên dưới vào `backend/.env` để chạy cục bộ và mục **Environment** của web service Backend trên Render để deploy. Lưu thay đổi và triển khai lại service để áp dụng các giá trị. [Biến môi trường trên Render](https://render.com/docs/configure-environment-variables)
10. Sau khi deploy, dùng tài khoản kiểm thử để kiểm tra hai luồng nhận OTP theo [kịch bản xác thực](../PHASE1.md).

```dotenv
GMAIL_USER=
GMAIL_CLIENT_ID=
GMAIL_CLIENT_SECRET=
GMAIL_REFRESH_TOKEN=
```

Xem [ý nghĩa từng biến](../README.md#cấu-hình-backend). Dùng địa chỉ Gmail thuần cho `GMAIL_USER`. Client ID, Client Secret và refresh token phải thuộc cùng OAuth client, và token phải do chính tài khoản gửi cấp. Lưu thông tin bí mật trong môi trường Backend.

### Trạng thái Testing, xuất bản và người nhận

- Với OAuth app loại **External** ở trạng thái **Testing**, Google cấp refresh token có thời hạn 7 ngày khi yêu cầu `gmail.send`. Ngoại lệ cho các scope hồ sơ cơ bản không áp dụng cho quyền gửi thư. Khi token hết hạn hoặc bị thu hồi, cấp quyền lại, cập nhật `GMAIL_REFRESH_TOKEN` và triển khai lại Backend. [Thời hạn token OAuth](https://developers.google.com/identity/protocols/oauth2#expiration)
- **In production** là trạng thái xuất bản. Google xử lý xác minh riêng và phân loại `gmail.send` là scope nhạy cảm. Yêu cầu xác minh phụ thuộc cách ứng dụng dùng OAuth và đối tượng cấp quyền. [Trạng thái ứng dụng và xác minh](https://support.google.com/cloud/answer/15549945) · [Gmail API scopes](https://developers.google.com/workspace/gmail/api/auth/scopes)
- **Test users** kiểm soát tài khoản Google nào được cấp quyền OAuth khi ứng dụng ở Testing. CHOIGEN dùng một tài khoản đó để gửi thư. Địa chỉ Gmail hoặc nhà cung cấp khác của người nhận OTP không cần nằm trong danh sách này. Việc gửi vẫn phụ thuộc vào hạn mức và chính sách Gmail. [Quản lý audience](https://support.google.com/cloud/answer/15549945) · [Giới hạn gửi Gmail](https://support.google.com/mail/answer/22839)

## HTTPS và định tuyến

| Bố trí | Cấu hình |
|---|---|
| Cùng origin | Giữ mặc định `/api/v1` của Frontend. Reverse proxy chuyển nguyên `/api/v1` và các path bên dưới sang Express. Các URL SPA như `/products/248` và `/history` trả `index.html`. Yêu cầu API không khớp giữ response JSON từ Express. |
| Khác origin, cùng site | Đặt `VITE_API_BASE_URL` thành URL HTTPS của API lúc build. Đặt `FRONTEND_ORIGIN` thành origin HTTPS chính xác của Frontend, bỏ dấu `/` cuối. |

Production đặt `Secure` trên cookie `choigen_refresh`, ngoài `HttpOnly`, `SameSite=Lax` và path `/api/v1/auth`. Kiểm tra trên domain thực tế với cả cookie ghi nhớ 7 ngày và cookie phiên. Backend mặc định bỏ qua forwarded headers. Nếu Express chỉ nhận kết nối từ proxy tin cậy, dùng `TRUST_PROXY` với IP hoặc CIDR của proxy, giữ `Host` công khai và để proxy ghi đè forwarded headers. Cấu hình này ảnh hưởng đến nhận diện HTTPS và giới hạn theo IP.

## Xác minh trên staging

1. Chạy `npm test` trong Backend, `npm run lint` và `npm run build` trong Frontend. Kiểm tra dependency ở từng thư mục bằng `npm audit`.
2. Kiểm tra MySQL và Redis từ runtime, chờ Backend khởi động rồi gọi `/api/v1/health` và một endpoint danh mục. Health check xác nhận Express trả HTTP. Với cơ sở dữ liệu mẫu, dùng `node scripts/smoke-api.js` để chạy thêm các kiểm tra đọc.
3. Kiểm tra nhận OTP đăng ký và đặt lại mật khẩu qua Gmail API trên môi trường triển khai. Mở email để kiểm tra logo và nội dung. Nếu đăng ký trả `503` hoặc quên mật khẩu trả `200` nhưng không có thư, kiểm tra log `Gmail API delivery failed`, quyền `gmail.send` và trạng thái refresh token. Sau đó kiểm tra riêng đăng nhập, tải lại trang, refresh và đăng xuất để xác nhận cookie đi qua proxy đúng hostname và path.
4. Chạy tìm kiếm, so sánh, đề xuất và lưu lịch sử bằng tài khoản thử. Dùng tài khoản thứ hai để kiểm tra quyền sở hữu lịch sử. Xem [kịch bản Postman](../PHASE1.md).

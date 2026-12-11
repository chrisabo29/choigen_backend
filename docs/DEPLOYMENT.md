# Triển khai CHOIGEN

## Chuẩn bị

- Dùng Node.js 24. Cài dependency từ lockfile bằng `npm ci`. Backend chạy `npm ci --omit=dev` và `npm start`; Frontend chạy `npm run build` rồi phục vụ nội dung `dist/`.
- Cấp biến Backend theo [cấu hình môi trường](../README.md#cấu-hình-backend). Đặt `NODE_ENV=production`, dùng hai bí mật JWT và HMAC độc lập và cấp giá trị qua môi trường chạy. Các biến `VITE_*` được đưa vào bundle và chỉ chứa thông tin công khai.
- Tạo database bằng [DDL](../../database/choigen_create_database.sql). Nếu môi trường cũ thiếu `products.sales_count`, sao lưu rồi áp dụng [migration](../../database/choigen_add_sales_count.sql). Import dữ liệu danh mục đã duyệt bằng quy trình riêng. Seed mẫu chứa tài khoản kiểm thử.
- Dùng tài khoản MySQL riêng có quyền tối thiểu. Đặt MySQL và Redis trong mạng riêng. Cấu hình mã hóa ở hạ tầng nếu kết nối đi qua mạng không tin cậy. Tách Redis của production khỏi môi trường phát triển.
- Nếu đóng gói Backend bằng npm, chạy `npm pack --dry-run --json` và kiểm tra danh sách file. `package.json#files` liệt kê mã và asset cần để chạy, gồm ảnh logo email OTP.

## HTTPS và định tuyến

| Bố trí | Cấu hình |
|---|---|
| Cùng origin | Giữ mặc định `/api/v1` của Frontend. Reverse proxy chuyển nguyên `/api/v1` và các path bên dưới sang Express. Các URL SPA như `/products/248` và `/history` trả `index.html`. Yêu cầu API không khớp giữ response JSON từ Express. |
| Khác origin, cùng site | Đặt `VITE_API_BASE_URL` thành URL HTTPS của API lúc build. Đặt `FRONTEND_ORIGIN` thành origin HTTPS chính xác của Frontend, bỏ dấu `/` cuối. |

Production đặt `Secure` trên cookie `choigen_refresh`, ngoài `HttpOnly`, `SameSite=Lax` và path `/api/v1/auth`. Thử luồng cookie trên domain thực tế. Backend mặc định bỏ qua forwarded headers. Nếu Express chỉ nhận kết nối từ proxy tin cậy, dùng `TRUST_PROXY` với IP hoặc CIDR của proxy, giữ `Host` công khai và để proxy ghi đè forwarded headers. Cấu hình này ảnh hưởng đến nhận diện HTTPS và giới hạn theo IP.

## Xác minh trên staging

1. Chạy `npm test` trong Backend, `npm run lint` và `npm run build` trong Frontend. Kiểm tra dependency ở từng thư mục bằng `npm audit`.
2. Kiểm tra MySQL và Redis từ runtime, chờ Backend khởi động rồi gọi `/api/v1/health` và một endpoint danh mục. Health check xác nhận Express trả HTTP. Với cơ sở dữ liệu mẫu, dùng `node scripts/smoke-api.js` để chạy thêm các kiểm tra đọc.
3. Kiểm tra nhận email OTP thật qua SMTP của staging. Đăng nhập, tải lại trang, refresh và đăng xuất để xác nhận cookie đi qua proxy đúng hostname và path.
4. Chạy tìm kiếm, so sánh, đề xuất và lưu lịch sử bằng tài khoản thử. Dùng tài khoản thứ hai để kiểm tra quyền sở hữu lịch sử. Xem [kịch bản Postman](../PHASE1.md).

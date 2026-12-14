# Tích hợp Frontend CHOIGEN

Tài liệu mô tả ứng dụng React trong `frontend/`. Xem [tài liệu API](API_DOCUMENTATION.md) cho toàn bộ endpoint, tham số và lỗi.

## Kết nối và phiên

| Thành phần | Hành vi |
|---|---|
| `services/transport.js` | Axios dùng `VITE_API_BASE_URL` nếu có. Mặc định là `http://localhost:5000/api/v1` trong dev và `/api/v1` khi build. Gửi credentials, timeout 20 giây và trả trực tiếp `data` của envelope. |
| `services/api.js` | Route đánh dấu `requiresAuth` nhận Bearer JWT. Với `401`, client có thể refresh rồi gửi lại request một lần. Đổi mật khẩu dùng `retry401: false` để giữ lỗi mật khẩu hiện tại. |
| `stores/authStore.js` | Giữ hồ sơ và access token trong bộ nhớ. Khi ứng dụng khởi tạo, thử refresh từ cookie rồi gọi `/auth/me`. Route bảo vệ chờ trạng thái phiên trước khi chuyển sang đăng nhập. |
| `services/sessionRequests.js` | Tuần tự hóa thao tác thay đổi cookie. Dùng Web Locks để phối hợp giữa các tab cùng origin khi trình duyệt hỗ trợ. |
| `schemas/`, `hooks/useApiForm.js` | Zod kiểm tra đầu vào. React Hook Form hiển thị lỗi theo trường nếu API trả lỗi Joi. |

Dùng cùng hostname khi phát triển. Nếu Vite và API khác origin, đặt `FRONTEND_ORIGIN` bằng origin Vite, thường là `http://localhost:5173`. Khi triển khai cùng origin, proxy chuyển tiếp nguyên `/api/v1`. Nếu triển khai khác origin, cấu hình CORS và dùng HTTPS cùng site để cookie `SameSite=Lax` được sử dụng. [Cấu hình triển khai](DEPLOYMENT.md)

## Màn hình và các API được gọi

Đường dẫn API trong bảng tính từ `/api/v1`. Route trang lấy từ React Router.

| Trang | API và cách sử dụng |
|---|---|
| `/` | `GET /products/top-selling-categories` tải nhóm bán chạy. `GET /products/top-selling-categories/:categoryName` tải sản phẩm bán chạy nhất của nhóm. Form tìm kiếm mở `/compare/select?keyword=…`. |
| `/products`, `/compare/select` | `GET /products` khi duyệt và `GET /products/search` khi nhập tên nhóm, từ khóa hoặc link Shopee vào thanh tìm kiếm. `GET /brand-ads?placement=CatalogPage` tải banner. Chọn đủ sản phẩm cùng nhóm rồi gọi `POST /comparisons/validate`. |
| `/products/:id` | `GET /products/:id` lấy sản phẩm, thông số và đánh giá. `GET /products/:id/related?size=3` lấy ba sản phẩm liên quan theo thứ tự Backend trả về. Liên kết **Xem tất cả sản phẩm** mở danh mục theo tên nhóm. Banner gọi `GET /brand-ads?placement=ProductDetailPage`. |
| `/compare` | `POST /comparisons` lấy bảng. `GET /products/:id` lấy thêm thương hiệu và điểm đánh giá. Nút **Giúp tôi quyết định** mở trang đề xuất. |
| `/recommendation` | `POST /recommendations` tính điểm khi mở bước đề xuất. Kết quả có cache theo danh sách ID. Thẻ sản phẩm dùng thứ hạng và điểm tổng. `POST /decisions` gửi ID theo thứ tự thẻ và ghi chú của người dùng, rồi mở `/history/:id`. |
| `/register` | `POST /auth/register` lấy `registrationToken`. `POST /auth/verify-email` nhận cùng email, OTP và token đó. |
| `/login` | `POST /auth/login` nhận `rememberMe` từ checkbox. Trình duyệt dùng cookie refresh 7 ngày khi chọn ghi nhớ và cookie phiên khi bỏ chọn. Access JWT được giữ trong bộ nhớ. |
| `/forgot-password` | `POST /auth/forgot-password`, `POST /auth/verify-reset-otp`, `POST /auth/reset-password`. React giữ reset token trong state của luồng. |
| `/history`, `/history/:id` | `GET /users/me/comparison-history` lấy trang lịch sử. `GET` và `DELETE /users/me/comparison-history/:historyId` thao tác trên mục của tài khoản. |
| `/profile` | `GET /users/me` đọc hồ sơ khi cần làm mới, `PUT /users/me` cập nhật họ tên, `PUT /users/me/password` đổi mật khẩu. |
| Header và khởi tạo ứng dụng | `POST /auth/logout`, `POST /auth/refresh-token`, `GET /auth/me` quản lý phiên. |

`/profile`, `/history` và `/history/:id` yêu cầu đăng nhập. Thanh tiến trình lưu bước đã mở và URL Chọn lọc trong store. Trang chi tiết ưu tiên quay về URL danh sách được lưu, kể cả khi người dùng chuyển qua sản phẩm liên quan.

Trang Chọn lọc chuyển bộ lọc thương hiệu, khoảng giá và số sao từ query URL sang API nếu có. Gửi lượt tìm kiếm mới sẽ xóa lựa chọn so sánh và về trang đầu. Đổi sắp xếp cũng về trang đầu và giữ các sản phẩm đã chọn.

Ba trang Đăng nhập, Đăng ký và Quên mật khẩu dùng chung phần giới thiệu với tối đa ba thẻ sản phẩm bán chạy.

## Dữ liệu và xử lý lỗi

- Chuẩn hóa ID thành chuỗi trong trạng thái lựa chọn. Giá từ API là chuỗi DECIMAL hoặc `null`. Dùng các hàm trong `utils/formatters.js` để hiển thị. Dựng hàng thông số theo hợp các khóa JSON có trong sản phẩm.
- Phân trang theo `data.pagination`, bắt đầu từ `page=0`. API banner theo trang trả mảng trực tiếp. Banner có link HTTP hoặc HTTPS hợp lệ thì mở nơi bán. Banner thiếu link hiển thị dưới dạng ảnh.
- `400` có lỗi Joi dạng `body.<field>` được gắn vào form. `401` từ thao tác yêu cầu phiên có thể kích hoạt refresh. `404` với `errors.missingProductIds` xác định sản phẩm không còn khả dụng. Với `429`, đọc `Retry-After` khi header có mặt.
- Lịch sử lưu thứ tự và ghi chú. Frontend làm mới cache sau khi lưu hoặc xóa lịch sử. Xem [quy tắc nghiệp vụ](BUSINESS_RULES.md).

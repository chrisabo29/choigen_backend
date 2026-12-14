# Quy tắc nghiệp vụ CHOIGEN

Xem [tài liệu API](API_DOCUMENTATION.md) cho validation, mã HTTP và cấu trúc response.

## Tài khoản và phiên

- Đăng ký tạo hồ sơ tạm trong Redis với tên và mật khẩu đã băm bằng bcrypt. Tài khoản MySQL với vai trò mặc định `USER` chỉ được tạo khi `email`, `otp` và `registrationToken` khớp. Gửi lại thành công thay thử thách và token trước đó cho cùng email.
- OTP có hiệu lực 300 giây (5 phút) kể từ khi cấp trong Redis. Thời gian chờ gửi lại là 60 giây cho mỗi mục đích và email. Redis lưu HMAC của OTP. Mỗi thử thách bị hủy sau 5 lần nhập sai. Với đăng ký, token phải khớp để lần nhập sai được tính. OTP hợp lệ bị tiêu thụ khi xác thực.
- Khi quên mật khẩu, API trả thông báo chung cho mọi email hợp lệ. Nếu có tài khoản và cấp được OTP mới, việc gửi email diễn ra bất đồng bộ. Xác thực thành công cấp `resetToken` dùng một lần trong 5 phút.
- Hai luồng dùng cùng template OTP với tiêu đề và hướng dẫn riêng. Email có bản HTML và văn bản UTF-8. Bản HTML tham chiếu logo CHOIGEN bằng CID. Backend đóng gói nội dung thành MIME, đính kèm `assets/choigen-email-logo.png` dạng inline và mã hóa toàn bộ email bằng Base64URL trước khi gửi qua Gmail API. [Cấu hình Gmail API](DEPLOYMENT.md#gmail-api-cho-email-otp)
- Access JWT sống 15 phút và gắn với phiên Redis. Checkbox **Ghi nhớ đăng nhập** bật cookie refresh 7 ngày. Bỏ chọn dùng cookie phiên theo vòng đời trình duyệt. Refresh token được xoay và giữ nguyên hạn chót tối đa 7 ngày kể từ đăng nhập. Đăng xuất xóa cookie, thu hồi refresh token và access JWT của phiên tương ứng. Các trình duyệt hoặc thiết bị đăng nhập riêng có phiên độc lập.
- Đổi hoặc đặt lại mật khẩu làm phiên refresh cũ mất hiệu lực vì phiên được ràng buộc với phiên bản thông tin xác thực. Access JWT đã cấp vẫn có thể dùng đến khi hết hạn nếu tài khoản còn tồn tại.
- Hồ sơ cá nhân cho phép cập nhật họ tên. `role` vẫn có trong schema và response hồ sơ. Các route hiện tại dùng quyền của tài khoản đã xác thực hoặc quyền sở hữu bản ghi.

## Danh mục và quảng cáo

- Danh mục dùng `product_group` trên sản phẩm. `/products/search` nhận tên nhóm, từ khóa hoặc link Shopee và chọn một nhóm. Từ khóa ưu tiên tên nhóm khớp đầy đủ, sau đó dùng nhóm của sản phẩm có tên liên quan nhất. Với link Shopee, bản ghi khớp trong danh mục xác định nhóm và đứng đầu trang kết quả đầu tiên. [Quy tắc tìm và lọc](API_DOCUMENTATION.md#sản-phẩm-thông-số-và-đánh-giá)
- Trang chi tiết hiển thị tối đa ba sản phẩm khác trong cùng `product_group`. Backend ưu tiên cùng thương hiệu và sắp theo lượt bán giảm dần, rồi điểm đánh giá giảm dần trong mỗi mức ưu tiên. Nếu sản phẩm đang xem thiếu thương hiệu hoặc hết sản phẩm cùng hãng, Backend lấy sản phẩm còn lại trong cùng nhóm. [API sản phẩm liên quan](API_DOCUMENTATION.md#sản-phẩm-thông-số-và-đánh-giá)
- Top nhóm cộng `sales_count` và lấy tối đa 5 nhóm. Sản phẩm bán chạy nhất của một nhóm dùng `sales_count` giảm dần và ID giảm dần khi bằng lượt bán.
- Một sản phẩm có tối đa một bản ghi thông số JSON và một bản ghi thống kê đánh giá. Chi tiết sản phẩm dùng `null` cho liên kết thiếu. Hai API thống kê rating dành riêng trả các giá trị 0 nếu sản phẩm có tồn tại nhưng chưa có thống kê.
- Danh sách thương hiệu quảng cáo dùng `brands.is_advertiser`. Banner theo trang dùng `brand_ads.status` và vị trí. Giao diện luân phiên mỗi 5 giây nếu có nhiều ảnh quảng cáo hợp lệ, và liên kết đến `brand.shopee_url` hợp lệ nếu có.

## So sánh và đề xuất

| Bước | Quy tắc |
|---|---|
| Chọn và kiểm tra | Chọn 2–4 sản phẩm khác ID và cùng nhóm. Bắt đầu tìm kiếm mới sẽ bỏ lựa chọn cũ. Đổi bộ lọc, sắp xếp hoặc trang vẫn giữ lựa chọn. API validate xác nhận trước khi chuyển sang bảng. |
| So sánh | `POST /comparisons` trả thông tin cơ bản và JSON thông số theo thứ tự đầu vào của các sản phẩm cùng nhóm. |
| Giúp tôi quyết định | `POST /recommendations` chỉ chấm các sản phẩm cùng nhóm. Từng điểm thành phần dùng dữ liệu tham chiếu của cả nhóm. |
| Hiển thị | Frontend dùng `ranking.results` để hiển thị rank và điểm tổng trong thẻ sản phẩm. Response Backend vẫn có trường `recommendation`. |
| Lưu đề xuất | Frontend gửi danh sách ID theo thứ tự xếp hạng, kèm ghi chú tự nhập hoặc `null`. Người chưa đăng nhập được chuyển sang đăng nhập. |

Xem [công thức và quy tắc khi thiếu dữ liệu](SCORING.md) và [điều hướng thực tế](FRONTEND_INTEGRATION_GUIDE.md).

## Lịch sử so sánh

- `POST /decisions` nhận thứ tự do client gửi và lấy chủ sở hữu từ Bearer JWT. Khi lưu, mỗi vị trí trong mảng trở thành `product_rank_1` đến `product_rank_4`. Các vị trí chưa dùng có giá trị `null`. API lưu thứ tự đã gửi kể cả khi điểm đề xuất trên giao diện đồng hạng.
- Mỗi tài khoản chỉ được đọc và xóa bản ghi của chính mình. Danh sách sắp theo thời gian tạo giảm dần và ID giảm dần khi trùng thời gian. Đọc hoặc xóa mục của tài khoản khác trả `404`, giống trường hợp bản ghi vắng mặt.
- Lịch sử lưu ID, vị trí và ghi chú. Màn hình chi tiết hiển thị thông tin danh mục hiện tại của đúng các ID đó. Điểm xếp hạng và thông số kỹ thuật tại thời điểm lưu không có cột lưu riêng. [Schema MySQL](DATABASE_SCHEMA.md)

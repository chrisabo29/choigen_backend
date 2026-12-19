# Dữ liệu MySQL mà Backend sử dụng

Tệp `choigen_create_database.sql` trong kho Database định nghĩa cấu trúc chuẩn. Khi kết nối Backend với dữ liệu mẫu, kiểm tra các quan hệ sau.

| Tình huống | Cách đọc dữ liệu |
|---|---|
| Tìm và so sánh | `products.product_group` xác định nhóm. `brand_id` có thể trống nếu thương hiệu đã bị xóa. |
| Xem chi tiết | Ghép `product_specs` và `product_ratings` theo `product_id`. Một sản phẩm có thể thiếu thông số hoặc đánh giá. |
| Lưu kết quả | `comparison_history.user_id` liên kết với `users`. Các vị trí `product_rank_1` đến `product_rank_4` giữ ID sản phẩm. |
| Xóa dữ liệu | MySQL chặn xóa sản phẩm còn trong lịch sử. Xóa tài khoản sẽ xóa lịch sử đi kèm. |

## Quảng cáo theo trang

`brand_ads` liên kết với `brands`. Dữ liệu mẫu dùng `CatalogPage` và `ProductDetailPage`. Chọn `GET /brand-ads` với đúng vị trí vì bộ lọc `/ads` dùng tên khác. Xem [quy ước API](API_DOCUMENTATION.md#thương-hiệu-và-quảng-cáo).

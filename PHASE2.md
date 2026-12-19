# Kiểm thử 2 · Thương hiệu

Chọn một thương hiệu có trong danh mục. Các yêu cầu đọc thương hiệu đều công khai.

| Ca / yêu cầu | Tiền điều kiện | Đầu vào | Bước thực hiện | Kết quả mong đợi |
|---|---|---|---|---|
| BE-T10 / BE-05 | Có thương hiệu | `page=0&size=8` | `GET /brands` | `200`, `items` và `pagination`, thứ tự tên rồi ID tăng dần. |
| BE-T11 / BE-05 | Có thương hiệu theo trạng thái khác nhau | `search` và `status=true` | Gọi danh sách, sau đó `GET /brands/advertised?size=2` | Danh sách khớp phần tên và trạng thái; danh sách quảng cáo có `is_advertiser=true`. |
| BE-T12 / BE-05 | Có ID thật và một ID hợp lệ nhưng vắng mặt | Hai ID | `GET /brands/:id` cho từng ID | ID thật trả `200`; ID vắng mặt trả `404`. |
| BE-T13 / BE-05 | Có thương hiệu có hoặc chưa có sản phẩm | ID và `size=2` | `GET /brands/:id/products`, đổi trang | Mọi sản phẩm đúng `brand_id`; thương hiệu chưa có sản phẩm trả trang rỗng. |
| BE-T14 / BE-05 | API đang chạy | `size=0` | `GET /brands?size=0` | `400`, lỗi ở `query.size`. |

[Chuẩn bị kiểm thử](PHASE1.md) · [Tra cứu API](docs/API_DOCUMENTATION.md)

[Quy tắc nghiệp vụ](docs/BUSINESS_RULES.md)

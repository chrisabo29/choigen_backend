# Kiểm thử 2 · Thương hiệu

Các request dùng `{{baseUrl}}` từ [kiểm thử xác thực](PHASE1.md). Chọn `brandId` từ một thương hiệu có sẵn. Các route trong luồng này là API đọc công khai.

| Request | Kết quả cần xác nhận |
|---|---|
| `GET /brands?page=0&size=8` | `200`, có `data.items` và `data.pagination`. |
| `GET /brands?search=<tên>&status=true` | Chỉ trả tên khớp từ khóa và đúng trạng thái. |
| `GET /brands/advertised?size=2` | Mọi mục có `is_advertiser: true`. |
| `GET /brands/:id` | `200` với ID có thật, `404` với ID hợp lệ nhưng vắng mặt. |
| `GET /brands/:id/products?page=0&size=2` | Các sản phẩm có đúng `brand_id`. Thương hiệu chưa có sản phẩm trả trang rỗng. |
| `GET /brands?size=0` | `400`, lỗi Joi chỉ đến `query.size`. |

Xem [hợp đồng API thương hiệu](docs/API_DOCUMENTATION.md#thương-hiệu-và-quảng-cáo).

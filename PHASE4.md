# Kiểm thử 4 · Đánh giá và quảng cáo

Dùng `{{baseUrl}}` từ [kiểm thử xác thực](PHASE1.md). Dùng một sản phẩm đã có thống kê đánh giá và một sản phẩm chưa có thống kê nếu dữ liệu kiểm thử cho phép.

| Request | Kết quả cần xác nhận |
|---|---|
| `GET /products/:id/ratings` | `200`, có `id`, `product_id`, `updated_at` và thống kê. Sản phẩm thiếu đánh giá trả thống kê 0 và ID thống kê `null`. |
| `GET /products/:id/ratings/summary` | `200`, chỉ gồm điểm trung bình, tổng lượt và năm trường số lượt theo sao. Sản phẩm vắng mặt trả `404`. |
| `GET /ads?page=0&size=2` | Trang quảng cáo đang bật, có thương hiệu liên kết và metadata. Kết quả sắp tăng theo `display_order` rồi ID. |
| `GET /brand-ads?placement=CatalogPage` | `200`, `data` là mảng banner cho trang danh sách. |
| `GET /brand-ads?placement=ProductDetailPage` | `200`, `data` là mảng banner cho trang chi tiết. |
| `GET /brand-ads` hoặc `GET /ads?placement=invalid` | `400`, lỗi `query.placement`. |

Khi cần thử bộ lọc `placement` của `/ads`, đối chiếu bộ giá trị Joi với ENUM của môi trường đang chạy. [Chi tiết khác biệt](docs/API_DOCUMENTATION.md#thương-hiệu-và-quảng-cáo)

# Kiểm thử 4 · Đánh giá và quảng cáo

Thử với sản phẩm có và chưa có đánh giá. Đối chiếu hai vị trí quảng cáo theo [quy ước API](docs/API_DOCUMENTATION.md#thương-hiệu-và-quảng-cáo).

| Ca / yêu cầu | Tiền điều kiện | Đầu vào | Bước thực hiện | Kết quả mong đợi |
|---|---|---|---|---|
| BE-T23 / BE-05 | Có sản phẩm và thống kê | ID thật, ID thiếu thống kê | `GET /products/:id/ratings` | `200` có điểm, tổng lượt và phân bố sao. Thiếu thống kê trả 0, ID thống kê và timestamp null. |
| BE-T24 / BE-05 | Có ID sản phẩm và một ID vắng mặt | Hai ID | `GET /products/:id/ratings/summary` | `200` chỉ có thống kê rút gọn; sản phẩm vắng mặt trả `404`. |
| BE-T25 / BE-05 | Có quảng cáo bật và tắt | `page=0&size=2` | `GET /ads` | `200` có metadata và thương hiệu, chỉ quảng cáo bật, thứ tự `display_order` rồi ID tăng. |
| BE-T26 / BE-05 | Có quảng cáo cho trang danh mục và chi tiết | `CatalogPage`, `ProductDetailPage` | `GET /brand-ads?placement=…` với từng giá trị, rồi bỏ tham số | Trả mảng phù hợp với trang. Bỏ hoặc truyền vị trí sai trả `400`. |
| BE-T27 / BE-05 | Nắm được ENUM ở database đang thử | `PRODUCT_LIST_SIDEBAR` cho `/ads` | Gọi `GET /ads?placement=…` | Joi chấp nhận giá trị filter. Nếu ENUM lưu tên vị trí theo DDL hiện tại, đối chiếu trực tiếp có thể trả trang rỗng. |

[Chuẩn bị kiểm thử](PHASE1.md) · [Tra cứu API](docs/API_DOCUMENTATION.md)

[Quy tắc nghiệp vụ](docs/BUSINESS_RULES.md)

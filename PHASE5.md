# Kiểm thử 5 · So sánh và đề xuất

Đặt `{{baseUrl}}` theo [kiểm thử xác thực](PHASE1.md). Lấy 2–4 ID thực tế từ danh mục. Gửi JSON dạng `{"productIds":[248,269]}` với `Content-Type: application/json`. Các ID ví dụ thuộc dữ liệu mẫu.

| Request hoặc tình huống | Kết quả cần xác nhận |
|---|---|
| `POST /comparisons/validate` | `200` và `data.valid: true` nếu tất cả sản phẩm tồn tại. |
| `POST /comparisons` | `200`, `data.products` theo thứ tự đầu vào và có `specifications`. Thử cả cặp khác nhóm. |
| `POST /recommendations` với các ID cùng nhóm | `200`, có `data.ranking.results` theo hạng và `data.recommendedProductIds`. |
| `POST /recommendations` với các ID khác nhóm | `400`. |
| Một ID lặp lại hoặc số mục ngoài phạm vi 2–4 | Cả ba route trả `400`. |
| ID đúng định dạng nhưng sản phẩm vắng mặt | Cả ba route trả `404` có `errors.missingProductIds`. |

Trên giao diện, xác nhận nút **Giúp tôi quyết định** mở bước đề xuất và gọi API xếp hạng riêng. Xem [công thức](docs/SCORING.md) và [kiểm thử lưu lịch sử](PHASE6.md).

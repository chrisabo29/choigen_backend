# Xếp hạng sản phẩm CHOIGEN

`POST /api/v1/recommendations` chấm 2–4 sản phẩm khác nhau trong cùng `product_group`. Frontend mở bước này khi người dùng bấm **Giúp tôi quyết định**. Bảng so sánh lấy dữ liệu từ `POST /api/v1/comparisons`. Công thức dùng điểm đánh giá, giá và lượt bán. Thông số JSON phục vụ hiển thị.

## Công thức

Với đủ dữ liệu, `finalScore = 0.4 × rating + 0.4 × price + 0.2 × sales`. Mỗi điểm thành phần nằm trong khoảng 0–100, dùng dữ liệu hợp lệ của cả nhóm làm tập tham chiếu.

| Thành phần | Trọng số | Cách tính |
|---|---:|---|
| `rating` | 40% | `100 × (v × R + m × C) / ((v + m) × 5)`. `v` là số lượt, `R` là điểm trung bình của sản phẩm, `m = 5`, `C` là trung bình nhóm có trọng số theo lượt đánh giá. |
| `price` | 40% | `100 × (maxPrice − price) / (maxPrice − minPrice)`. Giá thấp hơn có điểm cao hơn. |
| `sales` | 20% | Với `x = ln(1 + sales_count)`, tính `100 × (x − minLogSales) / (maxLogSales − minLogSales)`. |

## Thiếu dữ liệu và đồng hạng

- Rating hợp lệ có số lượt nguyên dương và điểm trong khoảng 0–5. Nếu chưa có lượt đánh giá, thiết lập `estimateUnrated: true` dùng trung bình nhóm khi có dữ liệu, với `rating.isEstimated: true`.
- Giá chấp nhận số hữu hạn không âm. Lượt bán chấp nhận số nguyên an toàn không âm. Số 0 là một giá trị hợp lệ cho cả hai. `sales_count` trong schema mặc định 0 nên cần dữ liệu nguồn để phân biệt số bán thực với giá trị mặc định.
- Nếu min bằng max trong thành phần giá hoặc lượt bán, sản phẩm hợp lệ nhận 100 điểm ở thành phần đó. Nếu một sản phẩm được chọn thiếu điểm hợp lệ, thành phần tương ứng có điểm `null`, trọng số 0 và lý do trong `excludedComponents`. Trọng số còn lại được chia lại theo tỷ lệ để có tổng bằng 1.
- Engine sắp theo điểm tổng đầy đủ, rồi mới làm tròn response đến 6 chữ số thập phân. Điểm tổng bằng nhau giữ thứ tự đầu vào và dùng cùng hạng, ví dụ `1, 1, 3`.

## Dùng kết quả API

| Trường | Ý nghĩa |
|---|---|
| `data.products` | Thông tin sản phẩm và `specifications`, giữ thứ tự của request. |
| `data.ranking` | `productGroup`, `referenceCount`, `appliedWeights`, `excludedComponents`, `groupRatingMean`, `priorReviews`, `results`. |
| `data.ranking.results[]` | `productId`, `rank`, `finalScore`, `components`, `rating` và `reasons` theo thứ hạng. |
| `data.recommendedProductIds` | Danh sách tất cả ID đồng hạng nhất. |
| `data.recommendation` | Nội dung đề xuất do Backend tạo. Frontend hiện dùng kết quả xếp hạng cho các thẻ và dùng ghi chú riêng khi lưu lịch sử. |

`400` áp dụng cho body sai hoặc khác nhóm. `404` báo ID thiếu. `409` báo dữ liệu thay đổi giữa các lần đọc. `422` báo mọi thành phần đều thiếu, kèm `errors.excludedComponents`. Xem [kết quả kiểm định](RANKING_VALIDATION.md) và [hợp đồng API](API_DOCUMENTATION.md#so-sánh-đề-xuất-và-lịch-sử).

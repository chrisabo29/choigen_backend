# Kiểm thử 5 · So sánh và đề xuất

Chọn 2–4 ID cùng nhóm, chẳng hạn `{"productIds":[1,2]}` trong dữ liệu mẫu. Đối chiếu [cách tính điểm](docs/SCORING.md) và [báo cáo đã lưu](docs/RANKING_VALIDATION.md).

| Ca / yêu cầu | Tiền điều kiện | Đầu vào | Bước thực hiện | Kết quả mong đợi |
|---|---|---|---|---|
| BE-T28 / BE-06 | Có hai sản phẩm cùng nhóm | Hai ID thật | `POST /comparisons/validate` và `POST /comparisons` | Validate trả `valid:true`. Bảng trả `products` theo thứ tự gửi và trường `specifications`. |
| BE-T29 / BE-06 | Nhóm có từ 4 sản phẩm đủ dữ liệu | Chọn lần lượt 2, 3, 4 ID | `POST /recommendations`; thử đảo thứ tự | `200`, có `ranking.results` theo điểm giảm, `recommendedProductIds` và `products` theo thứ tự đầu vào. |
| BE-T30 / BE-06 | Có ID trong ít nhất hai nhóm | Một cặp khác nhóm, danh sách lặp, một mục, năm mục | Gọi validate, compare và recommend | Mỗi đầu vào không hợp lệ trả `400`. |
| BE-T31 / BE-06 | Có một ID vắng mặt | Một ID thật, một ID hợp lệ nhưng vắng mặt | Gọi ba đường dẫn | `404` và `errors.missingProductIds`. |
| BE-T32 / BE-06 | Kiểm tra điểm với dữ liệu thử xác định | Điểm đồng hạng, thiếu giá, thiếu mọi thành phần | Trong Postman, gửi `POST /recommendations` với `productIds` của từng nhóm dữ liệu thử và đối chiếu [quy tắc tính điểm](docs/SCORING.md) | Đồng hạng giữ thứ tự chọn; thiếu giá phân bổ lại trọng số; API trả `422` khi không có thành phần chấm được. |

[Chuẩn bị kiểm thử](PHASE1.md) · [Tra cứu API](docs/API_DOCUMENTATION.md)

[Quy tắc nghiệp vụ](docs/BUSINESS_RULES.md)

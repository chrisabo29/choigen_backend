# Cách CHOIGEN xếp hạng sản phẩm

Khi người dùng chọn **Giúp tôi quyết định**, hệ thống lấy toàn bộ sản phẩm cùng nhóm làm mốc và tính điểm cho các sản phẩm đã chọn. Các thông số kỹ thuật dùng để đối chiếu trong bảng. Điểm đề xuất chỉ dựa trên ba tiêu chí sau.

| Tiêu chí | Trọng số ban đầu | Cách tính trên thang 100 |
|---|---:|---|
| Đánh giá | 40% | Điều chỉnh điểm sao theo trung bình nhóm có trọng số theo số lượt đánh giá. Mốc điều chỉnh tương đương 5 lượt, nên sản phẩm ít đánh giá chịu ảnh hưởng nhiều hơn. |
| Giá | 40% | Giá càng thấp, điểm càng cao. Giá thấp nhất và cao nhất trong nhóm là hai mốc chuẩn hóa. |
| Lượt bán | 20% | Chuẩn hóa `ln(1 + lượt bán)` để giảm ảnh hưởng của chênh lệch doanh số lớn. |

Khi đủ dữ liệu, điểm tổng bằng `0,4 × điểm đánh giá + 0,4 × điểm giá + 0,2 × điểm lượt bán`. Trọng số được đặt trong [cấu hình xếp hạng](../config/ranking.js).

## Dữ liệu thiếu và đồng hạng

- Sản phẩm chưa có đánh giá có thể dùng trung bình nhóm nếu nhóm có đánh giá hợp lệ. Khi mọi giá hoặc mọi lượt bán hợp lệ bằng nhau, tiêu chí tương ứng đạt 100 điểm.
- Nếu một sản phẩm đã chọn thiếu dữ liệu để tính một tiêu chí, hệ thống bỏ tiêu chí đó cho cả lượt và phân bổ lại trọng số theo tỷ lệ còn lại. Nếu không còn tiêu chí nào, API trả `422`.
- Hệ thống xếp giảm dần theo điểm trước khi làm tròn. Sản phẩm bằng điểm giữ thứ tự chọn, đồng hạng theo cách đánh số `1, 1, 3`.

[Ca kiểm tra](../PHASE5.md) · [Báo cáo kiểm định](RANKING_VALIDATION.md)

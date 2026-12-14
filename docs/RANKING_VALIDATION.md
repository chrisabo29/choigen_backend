# Kiểm định xếp hạng Rating, Price và Sales

Báo cáo bên dưới ghi lại lần chạy trên quy tắc so sánh trước đây. Kịch bản kiểm định hiện tại xác nhận bảng so sánh và API kiểm tra lựa chọn từ chối sản phẩm khác nhóm. Xem [hợp đồng API hiện tại](API_DOCUMENTATION.md#so-sánh-đề-xuất-và-lịch-sử).

Lần chạy cục bộ ngày 11/12/2026 đã kiểm tra mô hình trên 537 sản phẩm, 70 nhóm và 4930 cặp cùng nhóm trong MySQL. Có 0 cặp thiếu toàn bộ thành phần và 0 cặp cần phân bổ lại trọng số. Có 4 sản phẩm lưu lượt bán bằng 0.

Số bản ghi và SHA-256 của 537 bản ghi product_specs khớp trước và sau kiểm thử. Kiểm định MySQL dùng các truy vấn đọc.

## Kiểm tra HTTP

- Đề xuất cho 2 sản phẩm
- Đề xuất cho 3 sản phẩm
- Đề xuất cho 4 sản phẩm
- Đề xuất khi đảo thứ tự lựa chọn
- Bảng so sánh thông thường khác nhóm
- Từ chối xếp hạng khác nhóm
- Kiểm tra lựa chọn
- Từ chối sản phẩm không tồn tại
- Đọc thông số từ API sản phẩm
- Đọc lịch sử bằng JWT

## Kết quả thực tế theo thứ hạng

| Request productIds | ID | Hạng | Rating | Price | Sales | Điểm tổng |
|---|---:|---:|---:|---:|---:|---:|
| 248, 269 | 248 | 1 | 92.006604 | 46.660931 | 100 | 75.467014 |
| 248, 269 | 269 | 2 | 95.658475 | 43.004624 | 21.924738 | 59.850187 |
| 248, 269, 271 | 271 | 1 | 93.768195 | 100 | 0 | 77.507278 |
| 248, 269, 271 | 248 | 2 | 92.006604 | 46.660931 | 100 | 75.467014 |
| 248, 269, 271 | 269 | 3 | 95.658475 | 43.004624 | 21.924738 | 59.850187 |
| 248, 269, 271, 279 | 271 | 1 | 93.768195 | 100 | 0 | 77.507278 |
| 248, 269, 271, 279 | 248 | 2 | 92.006604 | 46.660931 | 100 | 75.467014 |
| 248, 269, 271, 279 | 269 | 3 | 95.658475 | 43.004624 | 21.924738 | 59.850187 |
| 248, 269, 271, 279 | 279 | 4 | 88.550786 | 0 | 22.443779 | 39.90907 |

Chạy lại bằng `node scripts/verify-ranking.js` từ thư mục Backend. Script đọc MySQL theo cấu hình cục bộ, cần danh mục mẫu và sẽ ghi đè báo cáo này. Kết quả phụ thuộc dữ liệu của lần chạy.

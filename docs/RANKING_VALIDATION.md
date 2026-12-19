# Kết quả kiểm định xếp hạng đã lưu

Các số liệu dưới đây thuộc lần chạy cũ với dữ liệu MySQL tại thời điểm đó. Phiên bản hiện tại từ chối cả so sánh và đề xuất khác nhóm.

Lần chạy cục bộ ngày 11/12/2026 đã kiểm tra mô hình trên 537 sản phẩm, 70 nhóm và 4930 cặp cùng nhóm trong MySQL. Có 0 cặp thiếu toàn bộ thành phần và 0 cặp cần phân bổ lại trọng số. Có 4 sản phẩm lưu lượt bán bằng 0.

Số bản ghi và SHA-256 của 537 bản ghi product_specs khớp trước và sau kiểm thử. Kiểm định MySQL dùng các truy vấn đọc.

## Điểm theo thứ hạng

| ID đã chọn | ID | Hạng | Đánh giá | Giá | Lượt bán | Điểm tổng |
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

## Kiểm tra lại

Dùng [kịch bản Postman](../PHASE5.md) để kiểm tra [quy tắc chấm điểm](SCORING.md). Muốn kiểm định trên danh mục MySQL, sao lưu báo cáo này trước khi chạy `node scripts/verify-ranking.js` vì lệnh sẽ ghi đè tệp.

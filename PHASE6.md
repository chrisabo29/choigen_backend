# Kiểm thử 6 · Lưu và truy xuất lịch sử

Dùng `{{baseUrl}}` và Bearer token của tài khoản kiểm thử theo [kiểm thử xác thực](PHASE1.md). Chuẩn bị thêm một tài khoản thứ hai để kiểm tra quyền sở hữu.

```json
{
  "productIds": [248, 269],
  "recommendation": "Ghi chú lựa chọn thử nghiệm"
}
```

Dùng ID sản phẩm có thật trong database kiểm thử. Có thể bỏ trường ghi chú.

| Bước | Request | Kết quả cần xác nhận |
|---|---|---|
| 1 | `POST /decisions` | `201`. Lưu `data.id` thành `historyId`. Thứ tự trong request khớp các cột rank. |
| 2 | `GET /users/me/comparison-history?page=0&size=8` | `200`, mục mới có trong trang đầu và metadata phù hợp. |
| 3 | `GET /users/me/comparison-history/:historyId` | `200`, chi tiết chứa ghi chú và sản phẩm đúng ID, đúng vị trí đã lưu. |
| 4 | Lặp GET chi tiết và gọi DELETE bằng token tài khoản thứ hai | Cả hai trả `404`. Mục vẫn tồn tại khi đọc lại bằng chủ sở hữu. |
| 5 | `DELETE /users/me/comparison-history/:historyId` bằng token chủ sở hữu | `200`, đọc lại cùng ID trả `404`. Chỉ xóa mục vừa tạo để kiểm thử. |
| 6 | Gửi request đọc lịch sử hoặc lưu mà thiếu JWT | `401`. |

Xem [quy tắc lịch sử](docs/BUSINESS_RULES.md#lịch-sử-so-sánh).

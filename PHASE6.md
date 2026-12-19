# Kiểm thử 6 · Lưu và truy xuất lịch sử

Đăng nhập bằng hai tài khoản thử nghiệm. Dùng `{"productIds":[1,2],"recommendation":"Ghi chú thử"}` nếu hai ID còn cùng nhóm. Chỉ xóa bản ghi vừa tạo.

| Ca / yêu cầu | Tiền điều kiện | Đầu vào | Bước thực hiện | Kết quả mong đợi |
|---|---|---|---|---|
| BE-T33 / BE-07 | Token chủ phiên và 2–4 sản phẩm cùng nhóm | Dữ liệu ở trên | `POST /decisions` và ghi nhận `data.id` | `201`, các vị trí khớp thứ tự gửi. |
| BE-T34 / BE-07 | Có lịch sử vừa tạo | ID lịch sử và `page=0&size=8` | `GET /users/me/comparison-history` và đọc chi tiết `/:historyId` | `200`. Mục có ở danh sách, chi tiết giữ thứ tự ID và ghi chú. |
| BE-T35 / BE-07 | Hai tài khoản, mục do A tạo | ID của A và token B | GET chi tiết rồi DELETE bằng B, sau đó đọc bằng A | B nhận hai phản hồi `404`, A vẫn đọc được mục. |
| BE-T36 / BE-07 | Có mục thử của A | ID mục và token A | DELETE rồi GET lại cùng ID | `200` khi xóa; đọc lại trả `404`. |
| BE-T37 / BE-07 | API đang chạy | Yêu cầu thiếu JWT | Gọi lưu hoặc đọc lịch sử | `401`. |

[Chuẩn bị kiểm thử](PHASE1.md) · [Tra cứu API](docs/API_DOCUMENTATION.md)

[Quy tắc nghiệp vụ](docs/BUSINESS_RULES.md)

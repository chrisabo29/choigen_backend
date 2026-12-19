# Kết nối Backend với Frontend

| Dấu hiệu | Cách kiểm tra |
|---|---|
| Giao diện gọi nhầm cổng Vite | Đặt `VITE_API_BASE_URL=http://localhost:5000/api/v1` ở Frontend rồi chạy lại Vite. |
| Trình duyệt chặn yêu cầu | Đối chiếu `FRONTEND_ORIGIN` với giao thức, tên máy và cổng thực tế của giao diện. Bỏ dấu `/` ở cuối. |
| Mất phiên khi tải lại | Dùng cùng tên máy cho hai ứng dụng, tránh dùng lẫn `localhost` và `127.0.0.1`. Kiểm tra cookie trong yêu cầu làm mới phiên. |
| Thứ tự lưu khác bảng so sánh | Đối chiếu danh sách ID gửi đến `/decisions` với thứ tự trong `ranking.results`. |

[API theo màn hình](https://github.com/chrisabo29/choigen_frontend/blob/main/docs/API_DOCUMENTATION.md) · [API Backend](API_DOCUMENTATION.md)

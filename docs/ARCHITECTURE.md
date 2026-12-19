# Cách Backend xử lý một lượt so sánh

1. Frontend gửi danh sách ID đến API Express. Backend kiểm tra số lượng, ID trùng và sự tồn tại của sản phẩm trong MySQL.
2. Nếu các sản phẩm cùng nhóm, Backend trả thông tin và thông số theo thứ tự chọn để dựng bảng.
3. Khi người dùng yêu cầu đề xuất, Backend đọc dữ liệu của cả nhóm làm mốc tính điểm rồi chỉ xếp hạng các sản phẩm đã chọn.
4. Khi người dùng chọn lưu, Backend xác thực phiên, gắn kết quả với tài khoản và ghi vào MySQL.

## Vai trò của dịch vụ phụ trợ

MySQL giữ [danh mục và lịch sử](DATABASE_SCHEMA.md). Redis quản lý phiên, OTP và giới hạn tần suất. Backend kết nối cả MySQL lẫn Redis trước khi mở cổng HTTP. Gmail API gửi thư xác minh khi đăng ký hoặc khôi phục mật khẩu.

[Chạy Backend](../README.md) · [Quy tắc nghiệp vụ](BUSINESS_RULES.md) · [Cách tính điểm](SCORING.md)

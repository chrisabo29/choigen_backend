# Quy tắc nghiệp vụ

## Tài khoản và phiên

- **BE-01** · Khi đăng ký hoặc đặt lại mật khẩu, mã OTP gồm 6 chữ số, có hiệu lực 5 phút. Thời gian chờ gửi lại là 60 giây. Mỗi mã cho phép tối đa 5 lần thử.
- **BE-02** · Mã truy cập có hiệu lực 15 phút. Phiên làm mới có thời hạn tối đa 7 ngày. Tùy chọn ghi nhớ đăng nhập quyết định thời gian trình duyệt giữ cookie. Đăng xuất kết thúc phiên hiện tại.
- **BE-03** · Người dùng chỉ sửa hồ sơ của mình. Đổi hoặc đặt lại mật khẩu thu hồi các phiên cũ.

## Danh mục và quảng cáo

- **BE-04** · Tìm kiếm chọn một nhóm sản phẩm trước khi lọc. Nếu có liên kết Shopee, hệ thống đối chiếu với danh mục đã lưu. CHOIGEN chưa lấy giá trực tiếp từ Shopee.
- **BE-05** · Đánh giá là thống kê theo sản phẩm. Quảng cáo hiển thị theo vị trí và thứ tự riêng, độc lập với điểm đề xuất.

## So sánh và đề xuất

**BE-06** · Bảng so sánh giữ thứ tự chọn của 2–4 sản phẩm khác nhau cùng nhóm. Bước đề xuất dùng [điểm tổng hợp](SCORING.md) để xếp lại các sản phẩm.

## Lịch sử so sánh

**BE-07** · Người dùng chủ động lưu kết quả. Backend kiểm tra lựa chọn và lưu đúng thứ tự nhận được cùng ghi chú. Chỉ chủ tài khoản được xem hoặc xóa mục đã lưu.

[Tra cứu API](API_DOCUMENTATION.md) · [Kiểm tra từng nhóm chức năng](../PHASE1.md)

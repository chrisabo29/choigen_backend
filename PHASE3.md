# Kiểm thử 3 · Sản phẩm và thông số

Chuẩn bị tên nhóm, từ khóa và liên kết Shopee có trong dữ liệu mẫu. Mã hóa tham số URL trước khi gửi.

| Ca / yêu cầu | Tiền điều kiện | Đầu vào | Bước thực hiện | Kết quả mong đợi |
|---|---|---|---|---|
| BE-T15 / BE-04 | Có nhiều sản phẩm | `sortBy=price&order=asc&page=0&limit=2` | `GET /products` rồi đổi sang kiểu sắp xếp sai | Giá tăng, size 2; kiểu sắp xếp sai trả `400`. |
| BE-T16 / BE-04 | Có nhóm và sản phẩm khớp tên | Tên nhóm, từ khóa khớp, từ khóa lạ | Gọi `GET /products/search` từng đầu vào | `type=group` hoặc `type=keyword`; kết quả chỉ thuộc một nhóm; từ khóa lạ có trang rỗng và `productGroup:null`. |
| BE-T17 / BE-04 | Có URL Shopee trong dữ liệu thử | URL đã lưu, URL hỏng, link chưa có, link khớp nhiều nhóm nếu có dữ liệu thử | Gọi tìm kiếm cho từng URL | Khớp trả `200` với sản phẩm ghim đầu. Các trường hợp còn lại lần lượt `400`, `404`, `422`. |
| BE-T18 / BE-04 | Có sản phẩm cùng nhóm ở nhiều mức giá | `minPrice=10000&maxPrice=500000&minRating=4` | Tìm theo keyword kèm bộ lọc; đảo min/max | Chỉ trả mục trong nhóm và phù hợp điều kiện; min/max sai trả `400`. |
| BE-T19 / BE-04 | Có dữ liệu lượt bán | Tên nhóm có thật, tên nhóm vắng mặt | Lấy `/products/top-selling-categories` và `/:categoryName` | Tối đa năm nhóm theo tổng lượt bán; chi tiết chọn sản phẩm bán cao nhất, nhóm vắng mặt trả `404`. |
| BE-T20 / BE-04 | Có thương hiệu hợp lệ | `brandId`, nhóm hoặc keyword tùy chọn | `GET /products/brands/:brandId`, đọc hai trang | Mọi mục có đúng thương hiệu, giữ bộ lọc đã truyền. |
| BE-T21 / BE-04 | Có sản phẩm cùng nhóm và khác thương hiệu | ID thật, `size=3` | Đọc `/products/:id` và `/products/:id/related` ở trang 0 và 1 | Chi tiết có quan hệ hoặc `null`. Liên quan loại ID gốc, đúng nhóm, ưu tiên thương hiệu, lượt bán, điểm và ID theo quy tắc. |
| BE-T22 / BE-04 | Có sản phẩm có/thiếu thông số | ID của từng sản phẩm | `GET /products/:id/specifications` | `200` với JSON của bản ghi có thật; thiếu bản ghi trả `404`. |

[Chuẩn bị kiểm thử](PHASE1.md) · [Tra cứu API](docs/API_DOCUMENTATION.md)

[Quy tắc nghiệp vụ](docs/BUSINESS_RULES.md)

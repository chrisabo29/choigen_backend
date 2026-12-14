# Kiểm thử 3 · Sản phẩm và thông số

Đặt `{{baseUrl}}` theo [kiểm thử xác thực](PHASE1.md). Lấy ID và nhóm sản phẩm từ danh mục. Encode tên nhóm khi truyền trong URL.

| Request | Kết quả cần xác nhận |
|---|---|
| `GET /products?sortBy=price&order=asc&page=0&limit=2` | `200`, sắp xếp giá tăng dần và `data.pagination.size: 2`. |
| `GET /products/search?keyword=<tên nhóm đầy đủ>` | `200`, `search.type` là `group` và các mục thuộc nhóm trong `search.productGroup`. |
| `GET /products/search?keyword=<tên sản phẩm hoặc từ khóa>` | `200`. Từ khóa khớp chọn một nhóm. Từ khóa không khớp trả danh sách rỗng và `search.productGroup: null`. |
| `GET /products/search?keyword=<link Shopee đã encode>` | `200` với sản phẩm khớp link đứng đầu danh sách cùng nhóm, `400` với link sai, `404` với link sản phẩm chưa được hỗ trợ, `422` khi dữ liệu khớp nhiều nhóm. |
| `GET /products/search?keyword=<từ khóa>&minPrice=10000&maxPrice=500000&minRating=4` | Chỉ lọc sản phẩm trong nhóm đã xác định. Đảo giá tối thiểu và tối đa để kiểm tra lỗi `400`. |
| `GET /products/search` hoặc `GET /products?sortBy=invalid` | `400`, lỗi Joi tương ứng. |
| `GET /products/top-selling-categories` | Tối đa 5 nhóm theo `total_sales` giảm dần. |
| `GET /products/top-selling-categories/:categoryName` | Trả sản phẩm có `sales_count` cao nhất trong nhóm, hoặc `404` khi nhóm vắng mặt. |
| `GET /products/brands/:brandId` | Hai trang liên tiếp giữ bộ lọc thương hiệu. Thử thêm `productGroup` và `keyword` nếu cần. |
| `GET /products/:id` | Kiểm tra `brand`, `productSpec`, `productRating` có thể là `null`. |
| `GET /products/:id/related?size=3` | Chỉ trả sản phẩm khác ID trong cùng nhóm. Kiểm tra cùng thương hiệu đứng trước, rồi lượt bán và điểm giảm dần. Gọi `page=1` để kiểm tra hai trang không trùng ID. |
| `GET /products/:id/specifications` | `200` với JSON thông số, hoặc `404` khi thiếu bản ghi. |

Xem [hợp đồng API sản phẩm](docs/API_DOCUMENTATION.md#sản-phẩm-thông-số-và-đánh-giá) và [schema MySQL](docs/DATABASE_SCHEMA.md).

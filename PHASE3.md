# Kiểm thử 3 · Sản phẩm và thông số

Đặt `{{baseUrl}}` theo [kiểm thử xác thực](PHASE1.md). Lấy ID và nhóm sản phẩm từ danh mục. Encode tên nhóm khi truyền trong URL.

| Request | Kết quả cần xác nhận |
|---|---|
| `GET /products?sortBy=price&order=asc&page=0&limit=2` | `200`, sắp xếp giá tăng dần và `data.pagination.size: 2`. |
| `GET /products/search?keyword=<từ khóa>` | `200`. Thử riêng từ khóa là tên nhóm, tên sản phẩm và từ khóa không khớp. |
| `GET /products/search` hoặc `GET /products?sortBy=invalid` | `400`, lỗi Joi tương ứng. |
| `GET /products/top-selling-categories` | Tối đa 5 nhóm theo `total_sales` giảm dần. |
| `GET /products/top-selling-categories/:categoryName` | Trả sản phẩm có `sales_count` cao nhất trong nhóm, hoặc `404` khi nhóm vắng mặt. |
| `GET /products/brands/:brandId` | Hai trang liên tiếp giữ bộ lọc thương hiệu. Thử thêm `productGroup` và `keyword` nếu cần. |
| `GET /products/:id` | Kiểm tra `brand`, `productSpec`, `productRating` có thể là `null`. |
| `GET /products/:id/specifications` | `200` với JSON thông số, hoặc `404` khi thiếu bản ghi. |

Xem [hợp đồng API sản phẩm](docs/API_DOCUMENTATION.md#sản-phẩm-thông-số-và-đánh-giá) và [schema MySQL](docs/DATABASE_SCHEMA.md).

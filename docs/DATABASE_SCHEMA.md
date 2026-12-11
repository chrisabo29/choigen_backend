# Schema MySQL CHOIGEN

Nguồn là [choigen_create_database.sql](../../database/choigen_create_database.sql) và [migration sales_count](../../database/choigen_add_sales_count.sql). Metadata MySQL cục bộ ngày 11/12/2026 xác nhận có đủ bảy bảng, cột products.sales_count và ENUM quảng cáo giống DDL. Các bảng dưới đây mô tả DDL.

Tên database trong SQL là `choigen_db`. Các bảng dùng InnoDB, charset `utf8mb4`, collation `utf8mb4_unicode_ci`. Trong bảng dưới, **NULL** là cột cho phép null theo khai báo MySQL 8 mặc định. “Không khai báo” mô tả DDL không có mệnh đề DEFAULT; cột nullable dùng NULL làm mặc định. `BOOLEAN` là kiểu bí danh của MySQL.

## `users`

Tài khoản xác thực và chủ sở hữu lịch sử. `password` chứa hash phục vụ backend. Frontend đọc hồ sơ qua API, gồm `id`, `full_name`, `email`, `role` và timestamp.

| Cột | Kiểu | Nullable | Default | Khóa và thuộc tính |
|---|---|---|---|---|
| `id` | `BIGINT` | Không | Không khai báo | PK, AUTO_INCREMENT |
| `full_name` | `VARCHAR(100)` | Không | Không khai báo | — |
| `email` | `VARCHAR(150)` | Không | Không khai báo | UNIQUE |
| `password` | `VARCHAR(255)` | Không | Không khai báo | — |
| `role` | `ENUM('USER', 'ADMIN')` | Không | `'USER'` | — |
| `created_at` | `TIMESTAMP` | Có | `CURRENT_TIMESTAMP` | — |
| `updated_at` | `TIMESTAMP` | Có | `CURRENT_TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP |

**Index.** `PRIMARY (id)`, `UNIQUE (email)`, `idx_user_full_name (full_name)`.

## `brands`

Hồ sơ thương hiệu. `is_advertiser` phục vụ danh sách thương hiệu quảng cáo; `status` là trạng thái riêng.

| Cột | Kiểu | Nullable | Default | Khóa và thuộc tính |
|---|---|---|---|---|
| `id` | `BIGINT` | Không | Không khai báo | PK, AUTO_INCREMENT |
| `name` | `VARCHAR(100)` | Không | Không khai báo | UNIQUE |
| `shopee_url` | `VARCHAR(1000)` | Có | Không khai báo | — |
| `is_advertiser` | `BOOLEAN` | Không | `FALSE` | — |
| `status` | `BOOLEAN` | Không | `TRUE` | — |
| `created_at` | `TIMESTAMP` | Có | `CURRENT_TIMESTAMP` | — |
| `updated_at` | `TIMESTAMP` | Có | `CURRENT_TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP |

**Index.** `PRIMARY (id)`, `UNIQUE (name)`.

## `products`

Danh mục để tìm kiếm, so sánh và tính bán chạy. `product_group` là tên nhóm lưu trực tiếp. `price` có thể null, `sales_count` là lượt bán, `brand_id` có thể null.

| Cột | Kiểu | Nullable | Default | Khóa và thuộc tính |
|---|---|---|---|---|
| `id` | `BIGINT` | Không | Không khai báo | PK, AUTO_INCREMENT |
| `product_group` | `VARCHAR(100)` | Không | Không khai báo | — |
| `name` | `VARCHAR(255)` | Không | Không khai báo | — |
| `brand_id` | `BIGINT` | Có | Không khai báo | FK → `brands.id` |
| `description` | `TEXT` | Có | Không khai báo | — |
| `price` | `DECIMAL(15,2)` | Có | Không khai báo | — |
| `sales_count` | `INT UNSIGNED` | Không | `0` | — |
| `image_url` | `VARCHAR(500)` | Có | Không khai báo | — |
| `product_url` | `VARCHAR(1000)` | Có | Không khai báo | — |
| `created_at` | `TIMESTAMP` | Có | `CURRENT_TIMESTAMP` | — |
| `updated_at` | `TIMESTAMP` | Có | `CURRENT_TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP |

**Index.** `PRIMARY (id)`, `idx_product_group (product_group)`, `idx_product_brand (brand_id)`, `idx_product_name (name)`.

**CHECK.** `chk_products_price` `CHECK (price IS NULL OR price >= 0)`.

- `fk_products_brand` nối `brand_id` với `brands.id`, `ON DELETE SET NULL` và `ON UPDATE CASCADE`.

## `product_specs`

Một tài liệu JSON thông số cho mỗi sản phẩm có bản ghi. Khóa JSON phụ thuộc nhóm/dữ liệu, frontend không nên dựa vào một tập khóa cố định.

| Cột | Kiểu | Nullable | Default | Khóa và thuộc tính |
|---|---|---|---|---|
| `id` | `BIGINT` | Không | Không khai báo | PK, AUTO_INCREMENT |
| `product_id` | `BIGINT` | Không | Không khai báo | UNIQUE, FK → `products.id` |
| `specifications` | `JSON` | Không | Không khai báo | — |
| `created_at` | `TIMESTAMP` | Có | `CURRENT_TIMESTAMP` | — |
| `updated_at` | `TIMESTAMP` | Có | `CURRENT_TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP |

**Index.** `PRIMARY (id)`, `UNIQUE (product_id)`.

- `fk_product_specs_product` nối `product_id` với `products.id`, `ON DELETE CASCADE` và `ON UPDATE CASCADE`.

## `brand_ads`

Banner theo thương hiệu và vị trí. Seed chọn bộ giá trị theo kiểu ENUM có trong môi trường. Xem [quy ước vị trí trong API](API_DOCUMENTATION.md#thương-hiệu-và-quảng-cáo). `placement`, `display_order` và `status` quyết định lọc và thứ tự ở API quảng cáo.

| Cột | Kiểu | Nullable | Default | Khóa và thuộc tính |
|---|---|---|---|---|
| `id` | `BIGINT` | Không | Không khai báo | PK, AUTO_INCREMENT |
| `brand_id` | `BIGINT` | Không | Không khai báo | FK → `brands.id` |
| `image_url` | `VARCHAR(500)` | Không | Không khai báo | — |
| `placement` | `ENUM('CatalogPage', 'ProductDetailPage')` | Không | Không khai báo | — |
| `display_order` | `INT` | Không | `0` | — |
| `status` | `BOOLEAN` | Không | `TRUE` | — |
| `created_at` | `TIMESTAMP` | Có | `CURRENT_TIMESTAMP` | — |
| `updated_at` | `TIMESTAMP` | Có | `CURRENT_TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP |

**Index.** `PRIMARY (id)`, `idx_brand_ads_brand (brand_id)`, `idx_brand_ads_placement (placement)`, `idx_brand_ads_status (status)`.

- `fk_brand_ads_brand` nối `brand_id` với `brands.id`, `ON DELETE CASCADE` và `ON UPDATE CASCADE`.

## `product_ratings`

Thống kê tổng hợp cho mỗi sản phẩm có bản ghi. `total_reviews` là số lượt đánh giá; số lượt bán nằm ở `products.sales_count`.

| Cột | Kiểu | Nullable | Default | Khóa và thuộc tính |
|---|---|---|---|---|
| `id` | `BIGINT` | Không | Không khai báo | PK, AUTO_INCREMENT |
| `product_id` | `BIGINT` | Không | Không khai báo | UNIQUE, FK → `products.id` |
| `average_rating` | `DECIMAL(3,2)` | Không | `0.00` | — |
| `total_reviews` | `INT UNSIGNED` | Không | `0` | — |
| `five_star` | `INT UNSIGNED` | Không | `0` | — |
| `four_star` | `INT UNSIGNED` | Không | `0` | — |
| `three_star` | `INT UNSIGNED` | Không | `0` | — |
| `two_star` | `INT UNSIGNED` | Không | `0` | — |
| `one_star` | `INT UNSIGNED` | Không | `0` | — |
| `updated_at` | `TIMESTAMP` | Có | `CURRENT_TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP |

**Index.** `PRIMARY (id)`, `UNIQUE (product_id)`.

**CHECK.** `chk_average_rating` `CHECK (average_rating BETWEEN 0 AND 5)`, `chk_total_reviews` `CHECK ( total_reviews = five_star + four_star + three_star + two_star + one_star )`.

- `fk_product_ratings_product` nối `product_id` với `products.id`, `ON DELETE CASCADE` và `ON UPDATE CASCADE`.

## `comparison_history`

Mỗi bản ghi giữ một quyết định đã lưu. `user_id` là chủ sở hữu; `product_rank_1` đến `product_rank_4` giữ thứ tự do client gửi; `recommendation` có thể null.

| Cột | Kiểu | Nullable | Default | Khóa và thuộc tính |
|---|---|---|---|---|
| `id` | `BIGINT` | Không | Không khai báo | PK, AUTO_INCREMENT |
| `user_id` | `BIGINT` | Không | Không khai báo | FK → `users.id` |
| `product_rank_1` | `BIGINT` | Không | Không khai báo | FK → `products.id` |
| `product_rank_2` | `BIGINT` | Có | Không khai báo | FK → `products.id` |
| `product_rank_3` | `BIGINT` | Có | Không khai báo | FK → `products.id` |
| `product_rank_4` | `BIGINT` | Có | Không khai báo | FK → `products.id` |
| `recommendation` | `TEXT` | Có | Không khai báo | — |
| `created_at` | `TIMESTAMP` | Có | `CURRENT_TIMESTAMP` | — |

**Index.** `PRIMARY (id)`, `idx_comparison_history_user (user_id)`, `idx_comparison_history_created_at (created_at)`.

- `fk_comparison_history_user` nối `user_id` với `users.id`, `ON DELETE CASCADE` và `ON UPDATE CASCADE`.
- `fk_comparison_history_product_1` nối `product_rank_1` với `products.id`, `ON DELETE RESTRICT` và `ON UPDATE CASCADE`.
- `fk_comparison_history_product_2` nối `product_rank_2` với `products.id`, `ON DELETE RESTRICT` và `ON UPDATE CASCADE`.
- `fk_comparison_history_product_3` nối `product_rank_3` với `products.id`, `ON DELETE RESTRICT` và `ON UPDATE CASCADE`.
- `fk_comparison_history_product_4` nối `product_rank_4` với `products.id`, `ON DELETE RESTRICT` và `ON UPDATE CASCADE`.

## Quan hệ và thay đổi dữ liệu

```mermaid
erDiagram
    USERS ||--o{ COMPARISON_HISTORY : owns
    BRANDS o|--o{ PRODUCTS : groups
    BRANDS ||--o{ BRAND_ADS : advertises
    PRODUCTS ||--o| PRODUCT_SPECS : has
    PRODUCTS ||--o| PRODUCT_RATINGS : has
    PRODUCTS ||--o{ COMPARISON_HISTORY : rank_1
    PRODUCTS o|--o{ COMPARISON_HISTORY : rank_2_to_4
```

- Một thương hiệu có nhiều sản phẩm. Khi xóa thương hiệu, giữ sản phẩm và đặt `brand_id = NULL`. Quảng cáo của thương hiệu đó bị xóa theo.
- Một sản phẩm có tối đa một bản ghi thông số và một bản ghi đánh giá nhờ `UNIQUE(product_id)`. Hai bản ghi tồn tại phụ thuộc sản phẩm.
- Một tài khoản có nhiều bản ghi lịch sử. Xóa tài khoản xóa lịch sử của tài khoản. Các FK sản phẩm trong lịch sử chặn xóa sản phẩm vẫn được tham chiếu. Nếu sản phẩm được phép xóa, các bản ghi thông số và đánh giá của sản phẩm bị xóa theo.
- Một sản phẩm có thể xuất hiện trong nhiều lần so sánh. Một lần lưu có tối đa bốn tham chiếu sản phẩm theo vị trí. Quan hệ giữa lịch sử và sản phẩm được biểu diễn bằng bốn FK trên cùng bảng. DDL yêu cầu rank 1 và cho phép rank 2–4 null. API yêu cầu 2–4 ID khác nhau.
- Mọi FK trong schema dùng `ON UPDATE CASCADE`.
- Schema và seed hiện tại đã có `sales_count`. Migration kiểm tra cột trước khi thêm để hỗ trợ database cũ; khi thêm mới, các sản phẩm cũ nhận giá trị 0.
- Redis chứa trạng thái OTP, token reset, phiên refresh và bộ đếm giới hạn yêu cầu. Các dữ liệu đó nằm ngoài bảy bảng MySQL.

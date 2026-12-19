# API CHOIGEN

Địa chỉ cục bộ là `http://localhost:5000/api/v1`. Ghép địa chỉ này với đường dẫn trong bảng. Thử [danh mục sản phẩm](http://localhost:5000/api/v1/products) trước khi kiểm tra các chức năng cần đăng nhập.

## Kết nối và phản hồi

- Gửi `Content-Type: application/json` khi có JSON body. Cột **Phiên** xác định endpoint công khai, yêu cầu `Authorization: Bearer <accessToken>` hoặc dùng cookie refresh.
- Thành công trả `{"success":true,"message":"…","data":{}}`. `data` có thể là đối tượng, mảng hoặc `{}` tùy thao tác.
- Lỗi trả `{"success":false,"message":"…","errors":null}`. Joi trả `errors` dạng mảng `{field, message}` với đường dẫn như `body.email`. Các lỗi nghiệp vụ có thể trả đối tượng riêng trong `errors`.
- CORS cấp quyền cho một `FRONTEND_ORIGIN` chính xác, bật credentials và expose `Retry-After`. Router `/auth` chấp nhận request thiếu `Origin`, hoặc `Origin` khớp origin Backend hay `FRONTEND_ORIGIN`. Cả `/auth` và `/users` gửi `Cache-Control: no-store`.

| HTTP | Ý nghĩa trong hệ thống |
|---|---|
| `200` · `201` | Thành công, hoặc tạo tài khoản/lịch sử thành công. |
| `400` | Body, query, tham số hoặc điều kiện so sánh không hợp lệ. JSON lỗi hoặc vượt giới hạn parser cũng dùng mã này. |
| `401` · `403` | Phiên hoặc thông tin xác thực không hợp lệ; `403` áp dụng khi router auth từ chối origin. |
| `404` | Route, tài nguyên hoặc mục lịch sử trong phạm vi sở hữu không tìm thấy. |
| `409` | Trùng dữ liệu hoặc dữ liệu thay đổi trong lúc cập nhật/đề xuất/lưu. |
| `422` | Không xác định được một nhóm từ link hoặc không còn thành phần hợp lệ để xếp hạng. |
| `429` | Giới hạn tần suất hoặc cooldown OTP. |
| `500` · `503` | Xử lý bất ngờ hoặc dịch vụ gửi OTP đăng ký không khả dụng. |

## Quy tắc nhập liệu

| Dữ liệu | Ràng buộc |
|---|---|
| ID trong URL hoặc query | Chuỗi chữ số dương, không có số 0 ở đầu, tối đa `9223372036854775807`. ID trong response có thể là số hoặc chuỗi. |
| Phân trang | `page` từ 0 đến 1.000.000, mặc định 0. `size` từ 1 đến 100, mặc định 8. Cả hai là số nguyên. |
| Trang sản phẩm | Chỉ gửi một trong `size` hoặc `limit`. `sortBy` nhận `name`, `price`, `created_at`, `rating`, `sold`, mặc định `created_at`. `order` nhận `asc` hoặc `desc`, mặc định `desc`. |
| Email và họ tên | `email` tối đa 150 ký tự, được trim và chuyển về chữ thường. `full_name` dài 1–100 ký tự sau trim. |
| Mật khẩu | Mật khẩu đăng nhập hoặc hiện tại dài 1–72 byte UTF-8. Mật khẩu mới dài ít nhất 8 ký tự và tối đa 72 byte UTF-8. Đổi mật khẩu yêu cầu giá trị mới khác giá trị hiện tại. |
| OTP và token tạm | `otp` là chuỗi đúng 6 chữ số. `registrationToken` và `resetToken` là chuỗi đúng 43 ký tự base64url. |
| `productIds` | Bắt buộc có 2–4 ID khác nhau, dạng số nguyên dương an toàn của JavaScript hoặc chuỗi ID hợp lệ. `12` và `"12"` được coi là trùng. |
| Ghi chú quyết định | `recommendation` là chuỗi tối đa 65.535 byte UTF-8, chuỗi rỗng hoặc `null`. Bỏ qua thì mặc định `null`. |

Joi từ chối trường lạ trong phần request được validate. Danh sách phân trang có `data.items` và `data.pagination` gồm `page`, `size`, `total`, `totalPages`. Trang ngoài phạm vi có `items: []` và vẫn giữ metadata. Giá `DECIMAL` trả dạng chuỗi hoặc `null`.

## Kiểm tra dịch vụ

| Phương thức | Đường dẫn | Phiên | Thành công |
|---|---|---|---|
| GET | `/health` | Công khai | `200`, `data: {}`. Handler xác nhận Express phản hồi HTTP. |

## Xác thực và hồ sơ

| Phương thức | Đường dẫn | Phiên | Body | Thành công |
|---|---|---|---|---|
| POST | `/auth/register` | Công khai | `full_name`, `email`, `password` | `200`, gửi OTP và trả `{registrationToken}`. |
| POST | `/auth/verify-email` | Công khai | `email`, `otp`, `registrationToken` | `201`, tạo và trả hồ sơ. |
| POST | `/auth/login` | Công khai | `email`, `password`, `rememberMe` tùy chọn | `200`, `{user, accessToken, expiresIn}` và đặt cookie refresh theo lựa chọn. |
| POST | `/auth/logout` | Cookie nếu có | — | `200`, thu hồi phiên tương ứng trong Redis và xóa cookie refresh. Access JWT gắn với phiên đó cũng mất hiệu lực. |
| GET | `/auth/me` | JWT | — | `200`, hồ sơ của access token hiện tại. |
| POST | `/auth/refresh-token` | Cookie | — | `200`, `{accessToken, expiresIn}` và xoay cookie. |
| POST | `/auth/forgot-password` | Công khai | `email` | `200`, thông báo chung và `data: {}`. |
| POST | `/auth/verify-reset-otp` | Công khai | `email`, `otp` | `200`, `{resetToken, expiresIn}`. |
| POST | `/auth/reset-password` | Token trong body | `resetToken`, `newPassword` | `200`, cập nhật mật khẩu và xóa cookie refresh. |
| GET | `/users/me` | JWT | — | `200`, hồ sơ hiện tại, cùng trường với `/auth/me`. |
| PUT | `/users/me` | JWT | `full_name` | `200`, hồ sơ sau cập nhật. |
| PUT | `/users/me/password` | JWT | `currentPassword`, `newPassword` | `200`, đổi mật khẩu và xóa cookie refresh. |

Hồ sơ gồm `id`, `full_name`, `email`, `role`, `created_at`, `updated_at`. Các trường trong body là bắt buộc trừ trường đánh dấu tùy chọn. Các route hồ sơ và lịch sử dùng quyền của chính tài khoản trong JWT. Login và refresh trả `expiresIn: 900` cho access JWT dùng Bearer. Token đặt lại mật khẩu có `expiresIn: 300`.

`rememberMe` là boolean JSON, mặc định `false`. Cookie `choigen_refresh` có `HttpOnly`, `SameSite=Lax`, path `/api/v1/auth` và `Secure` ở production. `rememberMe: true` đặt cookie trong 7 ngày. `false` hoặc bỏ qua trường này đặt cookie phiên, với thời điểm kết thúc do trình duyệt quản lý. Redis giới hạn phiên ở 7 ngày kể từ lúc đăng nhập. Refresh giữ loại cookie đã chọn và thời hạn còn lại.

Các POST trong `/auth` trừ logout chia sẻ giới hạn 100 request/IP trong 15 phút. Login có thêm giới hạn 10 request/email trong 15 phút. Đổi mật khẩu có giới hạn 10 request/tài khoản trong 15 phút. Lỗi từ middleware rate limit có `Retry-After` theo giây. Cooldown gửi lại OTP đăng ký trả `429` riêng và không có header này.

Email đã dùng trả `409` khi đăng ký. OTP, token đăng ký hoặc token đặt lại hết hiệu lực trả `400`. Login sai, refresh không hợp lệ hoặc mật khẩu hiện tại sai trả `401`. Tài khoản đổi thông tin xác thực trong lúc xử lý đổi mật khẩu có thể trả `409`. Xem [quy tắc phiên và OTP](BUSINESS_RULES.md#tài-khoản-và-phiên).

Backend gửi OTP qua Gmail API. Với `POST /auth/register`, `200` được trả sau khi lệnh gửi của Gmail API hoàn tất. Nếu cấu hình Gmail thiếu hoặc lệnh gửi thất bại, API hủy OTP đăng ký vừa cấp và trả `503` với `message` là `Hiện không thể gửi email. Vui lòng thử lại sau` và `errors: null`. `POST /auth/forgot-password` gửi email bất đồng bộ khi có tài khoản và OTP mới, nên phản hồi `200` chung không xác nhận thư đã gửi hoặc đã tới hộp thư. [Cấu hình Gmail API](DEPLOYMENT.md#gmail-api-cho-email-otp)

## Sản phẩm, thông số và đánh giá

Tất cả endpoint trong bảng dùng `GET`, truy cập công khai và trả `200` khi thành công.

| Phương thức | Đường dẫn | Tham số | Dữ liệu trả về |
|---|---|---|---|
| GET | `/products` | Query phân trang sản phẩm, tùy chọn `keyword`, `productGroup`, `brandId`, `minPrice`, `maxPrice`, `minRating` | Trang sản phẩm. `keyword` lọc tên, `productGroup` lọc theo nhóm. |
| GET | `/products/search` | Query phân trang sản phẩm, `keyword` bắt buộc, tùy chọn `brandId`, `minPrice`, `maxPrice`, `minRating` | Trang sản phẩm thuộc một nhóm đã xác định, kèm `data.search`. |
| GET | `/products/top-selling-categories` | — | `{items}` với tối đa 5 mục `{product_group, total_sales}` theo tổng lượt bán giảm dần. |
| GET | `/products/top-selling-categories/:categoryName` | Tên nhóm 1–100 ký tự, encode khi đặt vào URL | Một sản phẩm có `sales_count` cao nhất. ID lớn hơn đứng trước khi hòa. |
| GET | `/products/brands/:brandId` | ID thương hiệu, query phân trang sản phẩm, `keyword`, `productGroup`, `minPrice`, `maxPrice`, `minRating` tùy chọn | Trang sản phẩm của thương hiệu. |
| GET | `/products/:id` | ID sản phẩm | Sản phẩm với `brand`, `productSpec`, `productRating`. Quan hệ thiếu có giá trị `null`. |
| GET | `/products/:id/related` | ID sản phẩm, query `page` mặc định `0` và `size` mặc định `3` | Trang sản phẩm liên quan trong cùng `product_group`, đã loại sản phẩm đang xem. |
| GET | `/products/:id/specifications` | ID sản phẩm | Bản ghi `id`, `product_id`, `specifications`, `created_at`, `updated_at`, `product`. |
| GET | `/products/:id/ratings` | ID sản phẩm | Thống kê sao kèm `id`, `product_id`, `updated_at`. |
| GET | `/products/:id/ratings/summary` | ID sản phẩm | `average_rating`, `total_reviews`, `five_star`, `four_star`, `three_star`, `two_star`, `one_star`. |

`productGroup` dài 1–100 ký tự. Từ khóa văn bản dài 1–255 ký tự sau trim. `/products/search` nhận thêm link Shopee tối đa 2.048 ký tự trong cùng tham số `keyword`. Encode giá trị `keyword` khi gửi qua URL.

| Kiểu `data.search.type` | Cách xác định nhóm | Thứ tự mặc định |
|---|---|---|
| `group` | Chọn tên nhóm khớp đầy đủ trong danh mục. | Mới nhất trước. |
| `keyword` | Tìm tên sản phẩm trên toàn danh mục. Ưu tiên tên khớp đầy đủ, tên bắt đầu bằng cụm từ, tên chứa cụm từ, rồi tên chứa tất cả từ theo thứ tự bất kỳ. Nếu đồng hạng, ưu tiên tên ngắn hơn, lượt bán cao hơn, rồi ID thấp hơn khi chọn nhóm. | Xếp theo độ liên quan trong nhóm đã chọn, sau đó theo thời gian tạo. |
| `shopee` | Ưu tiên URL khớp chính xác trong `products.product_url`. Sau đó đối chiếu đường dẫn hoặc cặp mã shop và sản phẩm, bỏ qua tham số theo dõi. | Sản phẩm khớp link đứng đầu trang 0. Bộ lọc và sắp xếp áp dụng cho các sản phẩm còn lại trong cùng nhóm. |

`data.search` gồm `type`, `productGroup` và `matchedProductId`. Khi tìm theo link Shopee, API lấy nhóm và ID từ bản ghi đã lưu trong danh mục CHOIGEN. Từ khóa không khớp trả `200` với `items: []` và `productGroup: null`. Link không hợp lệ hoặc trỏ tới trang không phải sản phẩm trả `400`. Link sản phẩm đầy đủ hoặc rút gọn chưa có trong danh mục trả `404` với thông báo sản phẩm chưa được hỗ trợ. Link khớp nhiều nhóm trả `422`.

`minPrice` và `maxPrice` nhận giá không âm, có thể dùng riêng hoặc cùng nhau. `minPrice` phải nhỏ hơn hoặc bằng `maxPrice` khi gửi cả hai. `minRating` nhận điểm từ 0 đến 5. Sản phẩm thiếu giá hoặc điểm bị loại nếu có bộ lọc tương ứng. Bộ lọc được áp dụng sau khi xác định nhóm nên một bộ lọc có thể trả trang trống trong chính nhóm đã chọn. `sortBy` tường minh dùng thứ tự đã chọn. Sắp theo `rating` để bản ghi thiếu điểm sau cùng. Sắp theo `sold` dùng `sales_count`.

Sản phẩm liên quan xếp cùng `brand_id` lên trước khi sản phẩm đang xem có thương hiệu. Trong mỗi mức ưu tiên, API xếp `sales_count` giảm dần, rồi `average_rating` giảm dần và ID giảm dần để xử lý trường hợp bằng điểm. Sản phẩm chưa có đánh giá đứng sau sản phẩm có điểm khi cùng lượt bán. Nhóm chỉ có sản phẩm đang xem trả `200` với trang rỗng. ID hợp lệ nhưng không tồn tại trả `404`.

Sản phẩm gồm `id`, `product_group`, `name`, `brand_id`, `description`, `price`, `sales_count`, `image_url`, `product_url`, `created_at`, `updated_at` và các trường quan hệ. Danh sách chưa nạp các quan hệ, kể cả khi dùng rating để sắp xếp. `average_rating` trong endpoint rating là số, trong `productRating` nhúng có thể là chuỗi DECIMAL. `is_advertiser` và `status` là boolean ở API thương hiệu và quảng cáo, còn `brand` nhúng ở chi tiết sản phẩm có thể giữ giá trị SQL 0 hoặc 1.

Sản phẩm, nhóm hoặc thương hiệu không tồn tại trả `404` ở endpoint chi tiết tương ứng. Thông số thiếu cũng trả `404`. Hai endpoint rating trả thống kê 0 nếu sản phẩm tồn tại mà chưa có đánh giá. Response đầy đủ khi đó có `id` và `updated_at` là `null`.

## Thương hiệu và quảng cáo

Tất cả endpoint trong bảng dùng `GET`, truy cập công khai và trả `200` khi thành công.

| Phương thức | Đường dẫn | Tham số | Dữ liệu trả về |
|---|---|---|---|
| GET | `/brands` | Query phân trang, `search`, `status`, `is_advertiser` tùy chọn | Trang thương hiệu, sắp theo tên rồi ID tăng dần. |
| GET | `/brands/advertised` | Query phân trang, `search`, `status` tùy chọn | Trang thương hiệu có `is_advertiser=true`. |
| GET | `/brands/:id` | ID thương hiệu | `id`, `name`, `shopee_url`, `is_advertiser`, `status`, `created_at`, `updated_at`. |
| GET | `/brands/:id/products` | ID thương hiệu và query phân trang chung | Trang sản phẩm theo thời gian tạo và ID giảm dần. |
| GET | `/ads` | Query phân trang, `brandId`, `is_advertiser`, `placement` tùy chọn | Trang quảng cáo có `status=true`, kèm thương hiệu. |
| GET | `/brand-ads` | `placement` bắt buộc | Mảng banner đang bật cho trang, đặt trực tiếp trong `data`. |

`search` tìm theo một phần tên thương hiệu và dài 1–100 ký tự sau trim. `status` và `is_advertiser` là boolean. Nếu thương hiệu tồn tại nhưng chưa có sản phẩm, hai API danh sách sản phẩm theo thương hiệu trả trang rỗng. ID thương hiệu không tồn tại trả `404`.

Hai API quảng cáo sắp tăng dần theo `display_order`, sau đó theo ID. `brand` gồm `id`, `name`, `is_advertiser`, `shopee_url` và `detail_url`. `/ads` trả thêm `brand_id`, `status` và timestamp ở cấp quảng cáo. `/brand-ads` trả mỗi mục với `id`, `image_url`, `placement`, `display_order` và `brand`.

| Vị trí dùng bởi `/brand-ads` | Giá trị filter của `/ads` |
|---|---|
| `CatalogPage` | `PRODUCT_LIST_SIDEBAR` |
| `ProductDetailPage` | `PRODUCT_DETAIL_BOTTOM` |

DDL hiện tại lưu cột `brand_ads.placement` bằng giá trị ở cột trái. `/brand-ads` đối chiếu cả hai cách đặt tên trong truy vấn. `/ads` so sánh trực tiếp giá trị đã validate, nên khi database dùng ENUM trong DDL hiện tại, filter ở cột phải có thể trả trang rỗng. Ví dụ JSON cho bộ lọc này minh họa database dùng bộ giá trị tương ứng ở cột phải. Dùng `/brand-ads?placement=CatalogPage` hoặc `ProductDetailPage` để lấy banner theo trang. [Schema MySQL](DATABASE_SCHEMA.md)

## So sánh, đề xuất và lịch sử

| Phương thức | Đường dẫn | Phiên | Tham số | Thành công |
|---|---|---|---|---|
| POST | `/comparisons/validate` | Công khai | `{productIds}` | `200`, `{valid:true, productIds}` từ các sản phẩm đã tìm thấy. |
| POST | `/comparisons` | Công khai | `{productIds}` | `200`, `{products}` theo thứ tự đầu vào. |
| POST | `/recommendations` | Công khai | `{productIds}` cùng nhóm | `200`, `{products, ranking, recommendedProductIds, recommendation}`. |
| POST | `/decisions` | JWT | `{productIds, recommendation?}` | `201`, bản ghi lịch sử đã lưu. |
| GET | `/users/me/comparison-history` | JWT | Query phân trang chung | `200`, trang lịch sử của chính tài khoản, mục mới nhất trước. |
| GET | `/users/me/comparison-history/:historyId` | JWT | ID lịch sử | `200`, bản ghi kèm `products` theo rank đã lưu. |
| DELETE | `/users/me/comparison-history/:historyId` | JWT | ID lịch sử | `200`, `data: {}`. |

`POST /comparisons` và `POST /recommendations` trả các sản phẩm theo thứ tự gửi, kèm `specifications` là JSON hoặc `null`. Ở API đề xuất, `ranking.results` là danh sách theo thứ hạng. Khi thiếu ID sản phẩm, các thao tác trên lựa chọn trả `404` và `errors.missingProductIds`. Kiểm tra lựa chọn, so sánh, đề xuất và lưu quyết định trả `400` cho lựa chọn khác nhóm. Đề xuất trả `409` nếu dữ liệu nhóm thay đổi giữa hai lần truy vấn và `422` nếu không có thành phần nào để chấm. Xem [công thức và dữ liệu xếp hạng](SCORING.md).

`POST /decisions` ghi ID theo thứ tự client gửi vào `product_rank_1` đến `product_rank_4`. Bản ghi API gồm `id`, `user_id`, 4 trường rank, `recommendation` và `created_at`. Chi tiết bổ sung `products` gồm các sản phẩm tương ứng với ID đã lưu, có `rank` và thông tin danh mục tại thời điểm đọc. Chi tiết và xóa trả `404` giống nhau khi bản ghi vắng mặt hoặc thuộc tài khoản khác. Thay đổi khóa ngoại trong lúc lưu có thể trả `409`.

## Thử so sánh

Chọn hai ID cùng nhóm trong dữ liệu đang dùng. Ví dụ với hai sản phẩm thuộc nhóm Áo trong tệp mẫu, gửi `POST /comparisons` với nội dung JSON sau.

```json
{"productIds":[1,2]}
```

Gửi cùng nội dung đến `POST /recommendations` rồi đối chiếu `ranking.results` với thứ tự ban đầu.

[Ví dụ JSON](API_EXAMPLES.json) · [Kịch bản kiểm tra](../PHASE1.md) · [Tích hợp Frontend](FRONTEND_INTEGRATION_GUIDE.md)

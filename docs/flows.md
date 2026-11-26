# Luồng chạy của PhoneShop

Tài liệu ngắn để lần theo một request: **file nào gọi file nào**.

## 1. Các tầng và hướng gọi

```
Trình duyệt
   │  (trang HTML)                         (fetch từ client/*.ts)
   ▼                                          ▼
routes/web.ts                          routes/api/*.ts
   │  middleware: loadCategories, checkUser / requireAuth / requireAdmin, upload...
   ▼
controllers/   chỉ: đọc req  →  gọi service  →  render view hoặc res.json
   ▼
services/      nghiệp vụ + truy vấn DB (không biết req/res)
   ▼
models/        định nghĩa bảng + quan hệ (models/index.ts)

views/         chỉ hiển thị dữ liệu controller truyền vào (+ hàm định dạng trong utils/viewHelpers.ts)
client/        TS chạy trên trình duyệt, build ra public/js/
```

Chỉ gọi **từ trên xuống**: route → controller → service → model. Service không gọi controller, model không gọi service.

## 2. Thư mục

| Thư mục | Vai trò |
|---|---|
| `routes/` | Ánh xạ URL → middleware → controller. Không có logic. |
| `middleware/` | `authMiddleware` (đọc JWT → `req.user`), `categoryMiddleware` (`res.locals.categories` cho header), `productMiddleware` (kiểm tra form thêm sản phẩm), `uploadMiddleware` + `cloudinaryMiddleware` (ảnh). |
| `controllers/web/*PageController.ts` | Render trang HTML. |
| `controllers/api/*ApiController.ts` | API JSON cho khách đã đăng nhập. |
| `controllers/api/admin/*AdminController.ts` | API JSON cho admin. |
| `services/` | `catalogService` (xem sản phẩm), `productSearch` (phân tích chuỗi tìm kiếm), `cartService`, `orderService`, `addressService`, `categoryService`, `productAdminService`, `authService`, `reviewService`, `userLock`. |
| `models/` | Bảng Sequelize; quan hệ nối ở `models/index.ts`. Luôn import qua `models/index.js`. |
| `views/`, `views/partials/` | EJS. Partial: `header`, `pagination`, `product-card`, `order-list`, `admin-order-table`, `floating`. |
| `utils/` | `query` (đọc `req.query`), `pagination` (`countPages`, `pageOffset`), `serviceResult` (`sendResult`), `viewHelpers` (`formatPrice`, `formatDate`, `statusLabel`, `orderCode`...), `specifications`, `errors`, `http` (`notImplemented`). |
| `constants/orderStatus.ts` | Trạng thái đơn, luồng chuyển trạng thái, nhãn tiếng Việt, bộ lọc hợp lệ. |
| `client/` | `admin.ts`, `user.ts`, `profile.ts` là file đầu vào (view nạp `/js/<tên>.js`); module con ở `client/admin/`, `client/customer/`, `client/shared/`. |

## 3. Các luồng chính

### Trang chủ (có phân trang) — `GET /?page=2`
`routes/web.ts` → `loadCategories`, `checkUser` → `shopPageController.getHomePage` → `catalogService.listProductsPage` → `views/home.ejs` (+ `partials/product-card`, `partials/pagination`).
Admin vào `/` bị chuyển sang `/admin`. `page` quá lớn → chuyển về trang cuối.

### Tìm kiếm — `GET /?search=samsung 8gb`
… → `shopPageController.getHomePage` → `catalogService.searchProducts` → `productSearch.parseSearchQuery` + `buildTokenCondition` → `views/home.ejs`.

### Danh mục (có phân trang) — `GET /categories/:id?page=2`
`shopPageController.getCategoryPage` → `catalogService.getCategoryPage` → `views/category.ejs` (+ `product-card`, `pagination` với `pageBase`).

### Chi tiết sản phẩm — `GET /products/:slug`
`shopPageController.getProductPage` → `catalogService.getProductDetail` (+ `reviewService.summarizeReviews`) → `views/product-detail.ejs`.
Trình duyệt: `client/customer/quantityPicker.ts` (chọn số lượng), `client/customer/addToCart.ts` → `POST /api/cart/items`.

### Giỏ hàng — `GET /cart`, `/api/cart/items`
- Trang: `requireAuth` → `cartPageController.getCartPage` → `cartService.getCartView` → `views/cart.ejs`.
- Nút +/−: `client/customer/cartQuantity.ts` → `PATCH /api/cart/items/:productId` → `routes/api/cart.ts` → `cartApiController.updateCartItem` → `cartService.setItemQuantity`.
- Thêm: `POST /api/cart/items` → `cartApiController.addCartItem` → `cartService.addItem`.
- Xóa: nút `data-action-url` (`client/customer/actions.ts`) → `DELETE /api/cart/items/:productId` → `cartService.setItemQuantity(…, 0)`.

Giỏ hàng = một `Order` có `status = 'pending'`.

### Đặt hàng — `GET /checkout`, `POST /api/orders`
- Trang: `accountPageController.getCheckoutPage` → `cartService.getCartView` + `addressService.listAddressesForCheckout` → `views/checkout.ejs`.
- Gửi form (`data-ajax`, xử lý ở `client/customer/actions.ts`) → `POST /api/orders` → `orderApiController.placeOrder` → `orderService.placeOrder` (trừ kho, chốt giá, `pending` → `processing`).

### Đơn hàng của tôi (profile, có phân trang) — `GET /profile`, `GET /api/orders`
- Trang: `accountPageController.getProfilePage` → `orderService.countOrdersByStatus` (số trên nút lọc) + `addressService.listAddresses` → `views/profile.ejs` (`#orderList` rỗng).
- `client/profile.ts` gọi `loadOrders('all', 1)` → `GET /api/orders?status=&page=` → `orderApiController.listMyOrders` → `orderService.listCustomerOrders` → render `partials/order-list.ejs` (+ `pagination` kiểu nút) thành chuỗi HTML → JSON `{ html }` → đặt vào `#orderList`.
- Bấm nút trang / bộ lọc: click nổi lên `#orderList` → `closest('[data-page]')` → `loadOrders(currentStatus, trang)`.
- Hủy / đã nhận: `PATCH /api/orders/:id` → `orderApiController.updateOrder` → `orderService.cancelOrderByCustomer` (trả kho) / `confirmDelivered`.

### Sổ địa chỉ — `/api/me/addresses`
`routes/api/me.ts` → `addressApiController` → `addressService` (`addAddress`, `updateAddress`, `deleteAddress`).

### Đăng ký / đăng nhập — `/register`, `/login`, `/logout`
`authPageController` → `authService` (`registerUser`, `authenticate`, `createLoginToken`). JWT nằm trong cookie `token`; `middleware/authMiddleware.ts` giải mã thành `req.user`.

### Trang admin — `GET /admin`
`requireAdmin` → `adminPageController.getAdminPage` → `orderService.countOrdersByStatus` → `views/admin.ejs` → `client/admin.ts`.

### Admin: sản phẩm — `/api/admin/products`
- Danh sách / tìm: `client/admin/productTable.ts`, `productForm.ts` → `productAdminController.listProducts` → `productAdminService.listProducts`.
- Thêm: `upload.single('image')` → `requireForm` (kiểm tra + trùng tên qua `productAdminService.isProductNameTaken`) → `uploadToCloudinary` → `productAdminController.createProduct` → `productAdminService.createProduct`.
- Sửa / xóa: `productAdminController.updateProduct` / `deleteProduct` → `productAdminService` (xóa cả ảnh Cloudinary).

### Admin: danh mục — `/api/admin/categories`
`client/admin/categories.ts` → `categoryAdminController` → `categoryService`.

### Admin: đơn hàng (có phân trang) — `/api/admin/orders`
- `client/admin/orders.ts` → `GET /api/admin/orders?status=&page=` → `orderAdminController.listOrders` → `orderService.listAllOrders` → render `partials/admin-order-table.ejs` → JSON `{ html }` → đặt vào `#adminOrderList`.
- Nút "Xác nhận & giao" / "Hủy" (`client/admin/actions.ts`) → `PATCH /api/admin/orders/:id` → `orderAdminController.updateOrderStatus` → `orderService.updateStatusByAdmin`.

## 4. Quy ước đặt tên

- File TS: `camelCase` + hậu tố vai trò: `orderService.ts`, `orderApiController.ts`, `shopPageController.ts`.
- File view: `kebab-case`: `product-card.ejs`.
- Hàm: động từ đứng đầu: `listOrders`, `placeOrder`, `getCartView`.
- Biến danh sách: số nhiều (`categories`, `cartLines`); một bản ghi: số ít (`category`).
- Hằng số: `UPPER_SNAKE` (`PRODUCTS_PER_PAGE`).

## 5. Thêm một chức năng mới

1. Truy vấn / nghiệp vụ → hàm trong `services/` (trả dữ liệu hoặc `ServiceResult`).
2. Controller gọi service, rồi `res.render` / `res.json` / `sendResult`.
3. Gắn URL trong `routes/`.
4. View chỉ in dữ liệu; cần định dạng thì thêm vào `utils/viewHelpers.ts`.
5. JS phía trình duyệt → module mới trong `client/…` và import trong file đầu vào tương ứng.
6. Chạy `npm run typecheck`.

## 6. Ghi chú: những điểm giữ nguyên có chủ ý

- JWT dùng `userName` trong khi bảng dùng `username`: đổi sẽ làm cookie cũ hiện tên trống.
- Vài trang HTML trả lỗi dạng JSON (`/checkout`, tìm kiếm, `/products/:slug` khi 404/500).
- `productMiddleware` báo "Tên **danh mục** không được để trống" cho form sản phẩm.
- Kiểm tra trùng tên khi tạo danh mục nằm ngoài `try` (lỗi DB ở đó do Express trả 500 mặc định).

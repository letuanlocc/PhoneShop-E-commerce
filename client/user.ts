// File đầu vào /js/user.js — nạp ở mọi trang khách (trang chủ, danh mục, sản phẩm, giỏ, thanh toán, profile).
// Mỗi module tự kiểm tra phần tử của nó có trên trang hay không; thứ tự giữ như trước khi tách.
import './customer/addToCart.js';       // trang sản phẩm: nút "Thêm vào giỏ"
import './customer/cartQuantity.js';    // trang giỏ hàng: nút +/-
import './customer/favorite.js';        // nút trái tim trên thẻ sản phẩm
import './customer/quantityPicker.js';  // trang sản phẩm: chọn số lượng
import './customer/actions.js';         // nút data-action-url và form data-ajax dùng chung

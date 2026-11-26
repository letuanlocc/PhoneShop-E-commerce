### Luồng hoạt động của phân trang
+ Ví Dụ: Luồng phân trang của profile user
-> User vào profile/#orders -> url http://localhost:3000/api/orders?status=all&page=1
-> Trang render order dựa trên paritals/order-list.ejs -> trong trang này có nút phân trang ở partials/pagination.ejs
-> gửi data-page thông qua orderlist và xử lý orderList ở profie.ts -> orderList bắt nút và nhảy qua loadOrders gửi fetch về getOrders trong Ordercontroller
-> OrderContronllers gửi page và totalPages về cho partilas để render ra danh sách sản phẩm bằng html, sau đó controllers gửi nó về lại profile.ts để đưa vào orderList


### bonus
② profile.js chạy từ trên xuống
   → tới dòng loadOrders('all', 1)   ← tự động, không cần bấm
   → fetch('/api/orders?status=all&page=1')

③ server: getMyOrders
   → res.render('partials/order-list', { orders, pagination }, (err, html) => …)
   → order-list.ejs vẽ 3 đơn + nút phân trang
   → gửi { html, ... }

④ profile.js nhận kết quả
   → orderList.innerHTML = data.html  ← đơn hàng xuất hiện  
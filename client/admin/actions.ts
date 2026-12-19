// Trang admin: nút gọi API dùng chung, ví dụ "Xác nhận & giao", "Hủy" trong bảng đơn hàng.
//   <button data-action-url="/api/admin/orders/12" data-method="PATCH" data-body='{"status":"shipping"}'>
// Khác bản phía khách (customer/actions.ts): dùng alert và tải lại trang ngay.
import { closestTarget } from '../dom.js';
import type { ApiMessage } from '../types.js';
import { getTokenCSRF } from '../shared/tokenCSRF.js'

document.addEventListener('click', async (event) => {
    const button = closestTarget(event, '[data-action-url]');
    const token = await getTokenCSRF()

    if (!button) return;

    try {
        const response = await fetch(button.dataset.actionUrl ?? '', {
            method: button.dataset.method || 'POST',
            headers: { 'Content-Type': 'application/json', "x-csrf-token": token},
            body: button.dataset.body ?? null   // đã là chuỗi JSON; null nếu không có
        });

        const data: ApiMessage = await response.json().catch(() => ({}));

        if (!response.ok) {
            alert(data.error || "Có lỗi xảy ra");
            return;
        }

        alert(data.message || "Thành công");
        window.location.reload();
    } catch (err) {
        console.error("Lỗi thao tác:", err);
        alert("Có lỗi xảy ra");
    }
});

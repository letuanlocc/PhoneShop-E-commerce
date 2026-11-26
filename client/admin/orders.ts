// Trang admin, tab Đơn hàng: lọc theo trạng thái + phân trang.
// GET /api/admin/orders trả HTML (bảng + nút trang) render từ partials/admin-order-table.ejs.
import { byId, closestTarget } from '../dom.js';
import type { OrderListResponse } from '../types.js';

const adminOrderFilters = document.querySelectorAll<HTMLElement>('#adminOrderFilters [data-filter]');
const adminOrderList = byId('adminOrderList');   // khung chứa bảng đơn hàng + thanh phân trang

let currentStatus = 'all';   // bộ lọc đang chọn

async function loadOrders(status: string, page: number): Promise<void> {
    try {
        const response = await fetch(`/api/admin/orders?status=${status}&page=${page}`);

        if (!response.ok) {
            throw new Error('Lỗi tải đơn hàng');
        }

        const data: OrderListResponse = await response.json();

        adminOrderList.innerHTML = data.html;
    } catch (err) {
        console.error(err);
    }
}

loadOrders('all', 1);

adminOrderFilters.forEach((button) => {
    button.addEventListener("click", () => {
        adminOrderFilters.forEach((other) => other.classList.toggle('active', other === button));
        currentStatus = button.dataset.filter ?? 'all';
        loadOrders(currentStatus, 1);
    });
});

// Bấm nút trang (data-page) trong khung đơn hàng; khung không bị thay nên listener luôn còn
adminOrderList.addEventListener('click', (e) => {
    const pageButton = closestTarget(e, '[data-page]');
    if (!pageButton) return;
    loadOrders(currentStatus, Number(pageButton.dataset.page));
});

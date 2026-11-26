// Các hàm định dạng dùng trong view EJS.
// Được gắn vào app.locals (xem app.ts) nên mọi view/partial gọi thẳng được: <%= formatPrice(x) %>

import { ORDER_STATUS_LABELS } from '../constants/orderStatus.js';

// 29990000 -> "29.990.000đ" (thiếu giá trị -> "0đ")
const formatPrice = (value: unknown): string =>
    `${Number(value || 0).toLocaleString('vi-VN')}đ`;

// Giá trên thẻ / trang chi tiết sản phẩm: giá không hợp lệ thì hiện "Giá liên hệ"
const formatProductPrice = (price: unknown): string =>
    price == null || String(price).trim() === '' || !Number.isFinite(Number(price))
        ? 'Giá liên hệ'
        : `${Number(price).toLocaleString('vi-VN')}đ`;

// Ngày kiểu Việt Nam: 26/11/2026 (thiếu giá trị -> chuỗi rỗng)
const formatDate = (value: unknown): string =>
    value ? new Date(value as string | Date).toLocaleDateString('vi-VN') : '';

// 'processing' -> "Chờ xác nhận" (không có nhãn thì giữ nguyên mã)
const statusLabel = (status: string): string =>
    ORDER_STATUS_LABELS[status] || status;

// 12 -> "DH0012"
const orderCode = (id: number): string =>
    `DH${String(id).padStart(4, '0')}`;

export const viewHelpers = { formatPrice, formatProductPrice, formatDate, statusLabel, orderCode };

// Trang chi tiết sản phẩm: nút "Thêm vào giỏ" (POST /api/cart/items).
import { findById } from '../dom.js';
import { showToast } from '../shared/toast.js';
import type { ApiMessage } from '../types.js';
let pendingKey: string | null = null; 
const addCart = findById<HTMLButtonElement>('addCart');
if (addCart) {
    addCart.addEventListener("click", async () => {
        pendingKey ??= crypto.randomUUID();
        try {
            const response = await fetch(`/api/cart/items`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Idempotency-Key": pendingKey,
                },
                body: JSON.stringify({
                    productId: addCart.dataset.productId,
                    quantity: Number(findById('qtyValue')?.textContent) || 1
                })
            });

            // Chưa đăng nhập: server chuyển hướng sang /login
            if (response.redirected) {
                window.location.href = response.url;
                return;
            }
            const data: ApiMessage = await response.json();

            if (!response.ok) {
                showToast(data.error || "Có lỗi xảy ra", 'error');
                return;
            }
            pendingKey = null
            showToast(data.message || "Đã thêm sản phẩm vào giỏ hàng!");
        } catch (err) {
            console.error("Lỗi update:", err);
            showToast("Có lỗi xảy ra khi thêm sản phẩm vào giỏ hàng", 'error');
        }
    });
}

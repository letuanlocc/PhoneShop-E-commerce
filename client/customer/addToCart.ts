// Trang chi tiết sản phẩm: nút "Thêm vào giỏ" (POST /api/cart/items).
import { findById } from '../dom.js';
import { showToast } from '../shared/toast.js';
import { storage } from '../shared/storage.js';
import type { ApiMessage } from '../types.js';
import { createKey, removeKey, useKey} from '../shared/idempotentKey.js';
import { getTokenCSRF } from '../shared/tokenCSRF.js'

const addCart = findById<HTMLButtonElement>('addCart');
if (addCart) {
    addCart.addEventListener("click", async () => {
        const key = useKey('addToCart');
        const token = await getTokenCSRF()

        addCart.disabled = true;
        try {
            const response = await fetch(`/api/cart/items`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Idempotency-Key": key,
                    "x-csrf-token": token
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

            if (response.ok || (response.status >= 400 && response.status < 500 && response.status !== 409)) {
                removeKey('addToCart');
            }
            
            if (!response.ok) {
                showToast(data.error || "Có lỗi xảy ra", 'error');
                return;
            }

            showToast(data.message || "Đã thêm sản phẩm vào giỏ hàng!");
        } catch (err) {
            console.error("Lỗi update:", err);
            showToast("Có lỗi xảy ra khi thêm sản phẩm vào giỏ hàng", 'error');
        }finally{
            addCart.disabled = false;
        }
    });
}

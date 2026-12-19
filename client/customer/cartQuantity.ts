// Trang giỏ hàng: nút +/- đổi số lượng (PATCH /api/cart/items/:productId { quantity }).
import { showToast } from '../shared/toast.js';
import type { ApiMessage } from '../types.js';
import { getTokenCSRF } from '../shared/tokenCSRF.js'

async function changeCartQuantity(button: HTMLElement, step: number): Promise<void> {
    const stepper = button.closest<HTMLElement>('.qty-stepper');
    if (!stepper) return;
    const quantity = Number(stepper.dataset.quantity) + step;
    const token = await getTokenCSRF()

    try {
        const response = await fetch(`/api/cart/items/${stepper.dataset.productId}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "x-csrf-token": token

            },
            body: JSON.stringify({ quantity: Math.max(0, quantity) })
        });

        if (response.redirected) {
            window.location.href = response.url;
            return;
        }
        const data: ApiMessage = await response.json();

        if (!response.ok) {
            showToast(data.error || "Có lỗi xảy ra", 'error');
            return;
        }

        window.location.reload();
    } catch (err) {
        console.error("Lỗi cập nhật giỏ hàng:", err);
        showToast("Có lỗi xảy ra khi cập nhật giỏ hàng", 'error');
    }
}

document.querySelectorAll<HTMLButtonElement>('.remove-cart-item').forEach((button) => {
    button.addEventListener("click", () => changeCartQuantity(button, -1));
});

document.querySelectorAll<HTMLButtonElement>('.add-cart-item').forEach((button) => {
    button.addEventListener("click", () => changeCartQuantity(button, 1));
});

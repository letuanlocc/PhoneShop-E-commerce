// Trang chi tiết sản phẩm: chọn số lượng trước khi thêm vào giỏ (không vượt quá tồn kho data-max).
import { byId, findById } from '../dom.js';

const qtyValue = findById('qtyValue');
if (qtyValue) {
    const qtyWarn = byId('qtyWarn');
    const qtyMax = Number(qtyValue.dataset.max);

    byId('qtyMinus').addEventListener('click', () => {
        qtyValue.textContent = String(Math.max(1, Number(qtyValue.textContent) - 1));
        qtyWarn.hidden = true;
    });
    byId('qtyPlus').addEventListener('click', () => {
        const next = Number(qtyValue.textContent) + 1;
        if (Number.isFinite(qtyMax) && qtyMax > 0 && next > qtyMax) {
            qtyWarn.hidden = false;
            return;
        }
        qtyValue.textContent = String(next);
        qtyWarn.hidden = true;
    });
}

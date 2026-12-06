// Xử lý dùng chung cho mọi trang khách:
//   - Nút gọi API:  <button data-action-url="/..." data-method="DELETE" data-body='{...}'>
//   - Form gửi JSON: <form data-ajax action="/api/..." method="POST" data-method="PATCH" data-redirect="/profile#orders">
// Thành công: hiện thông báo rồi tải lại / chuyển trang. Lỗi: hiện thông báo lỗi.
import { closestTarget } from '../dom.js';
import { showToast } from '../shared/toast.js';
import { sendJson } from '../shared/serviceJson.js'
import { storage } from '../shared/storage.js';
import { useKey, removeKey,  createKey} from '../shared/idempotentKey.js';
// Gửi JSON; trả null nếu server chuyển hướng (thường là sang /login).
// async function sendJson(url: string, method: string, body?: unknown): Promise<{ ok: boolean; data: ApiMessage } | null> {
//     const response = await fetch(url, {
//         method,
//         headers: { "Content-Type": "application/json" },
//         body: body === undefined ? null : JSON.stringify(body)
//     });

//     if (response.redirected) {
//         window.location.href = response.url;
//         return null;
//     }

//     let data: ApiMessage = {};
//     try {
//         data = await response.json();
//     } catch (err) {
//         data = {};
//     }
//     return { ok: response.ok, data };
// }

document.addEventListener('click', async (event) => {
    const button = closestTarget(event, '[data-action-url]');
    if (!button) return;

    try {
        const body = button.dataset.body ? JSON.parse(button.dataset.body) : undefined;
        const result = await sendJson(button.dataset.actionUrl ?? '', button.dataset.method || 'POST', body);
        if (!result) return;

        if (!result.ok) {
            showToast(result.data.error || "Có lỗi xảy ra", 'error');
            return;
        }

        showToast(result.data.message || "Thành công");
        if (!button.hasAttribute('data-no-reload')) {
            setTimeout(() => window.location.reload(), 600);
        }
    } catch (err) {
        console.error("Lỗi thao tác:", err);
        showToast("Có lỗi xảy ra", 'error');
    }
});

// data-method dùng cho PATCH/DELETE vì thẻ form HTML chỉ hỗ trợ GET/POST.
document.addEventListener('submit', async (event) => {
    const form = closestTarget<HTMLFormElement>(event, 'form[data-ajax]');
    if (!form) return;
    event.preventDefault();

    try {
        const body = Object.fromEntries(new FormData(form));
        const method = (form.dataset.method || form.getAttribute('method') || 'POST').toUpperCase();
        const url = form.getAttribute('action') ?? '';

        const key = form.hasAttribute('data-idempotent') ? useKey('place_order') : undefined;
        
        const result = await sendJson(url, method, body, key);
        if (!result) return;

        if (!result.ok) {
            showToast(result.data.error || "Có lỗi xảy ra", 'error');
            return;
        }

        if(key){
            removeKey('place_order');
        }
        
        showToast(result.data.message || "Thành công");
        setTimeout(() => {
            if (form.dataset.redirect) {
                window.location.href = form.dataset.redirect;
            } else {
                window.location.reload();
            }
        }, 600);
    } catch (err) {
        console.error("Lỗi gửi form:", err);
        showToast("Có lỗi xảy ra", 'error');
    }
});

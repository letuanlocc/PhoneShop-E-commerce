// Thêm/xóa sản phẩm yêu thích bằng nút trái tim.
import { showToast } from '../shared/toast.js';
import type { ApiMessage } from '../types.js';
import { getTokenCSRF } from '../shared/tokenCSRF.js'

document.querySelectorAll<HTMLButtonElement>('.favorite[data-favorite-url]').forEach((button) => {
    button.addEventListener("click", async(event) => {
        const pressed = button.getAttribute('aria-pressed') === 'true';

        const productId = Number(button.dataset.productId);
        const baseUrl = button.dataset.favoriteUrl ?? '';
        const url = pressed ? `${baseUrl}/${productId}` : baseUrl;
        const method = pressed ? 'DELETE' : 'POST';

        button.setAttribute('aria-pressed', String(!pressed));


        button.disabled = true;

        try {
            if(!pressed){
                const on = await addFavorite(url, productId, !pressed, method);
                if (!on) {
                    button.setAttribute('aria-pressed', String(pressed));
                }
            }else{
                const off = await removeFavorite(url, !pressed, method);
                if (!off) {
                    button.setAttribute('aria-pressed', String(pressed));
                } else if (!button.hasAttribute('data-no-reload')) {
                    setTimeout(() => window.location.reload(), 100);
                }
            }
        } finally {
            setTimeout(()=>{
                button.disabled = false;
            },500)
        }
        });
        });

async function addFavorite(url: string, productId: number, status: boolean, method: string): Promise<boolean> {
    const token = await getTokenCSRF()
    try{   
        const response = await fetch(url ,{
            method: method,
            headers: {
                "Content-Type": "application/json",
                "x-csrf-token": token
            },
            body: JSON.stringify({ productId, status })
        })
        if (response.redirected) {
            window.location.href = response.url;

            return false;
        }
        const data: ApiMessage = await response.json();

        if (!response.ok) {
            showToast(data.error || "Có lỗi xảy ra", 'error');
            return false;
        }

        showToast(data.message || "Đã thêm sản phẩm vào yêu thích!");
        return true;
    }catch(err){
        console.error("Lỗi khi thêm yêu thích", err);
        showToast("Có lỗi xảy ra khi thêm vào yêu thích", 'error');

        return false;
    }
}


async function removeFavorite (url: string, status: boolean, method: string): Promise<boolean> {
    const token = await getTokenCSRF()
    try{   
        const response = await fetch(url ,{
            method: method,
            headers: {
                "Content-Type": "application/json",
                "x-csrf-token": token

            },
            body: JSON.stringify({status})
        })
        if (response.redirected) {
            window.location.href = response.url;

            return false;
        }
        const data: ApiMessage = await response.json();

        if (!response.ok) {
            showToast(data.error || "Có lỗi xảy ra", 'error');
            return false;
        }

        showToast(data.message || "Đã xóa sản phẩm yêu thích!");
        return true;
    }catch(err){
        console.error("Lỗi khi xóa yêu thích:", err);
        showToast("Có lỗi xảy ra khi xóa yêu thích", 'error');

        return false
    }
}


// Trang admin, tab Sản phẩm: thêm / xóa danh mục.
import { byId } from '../dom.js';
import type { ApiMessage } from '../types.js';
import { getTokenCSRF } from '../shared/tokenCSRF.js'

const categoryName = byId<HTMLInputElement>("categoryName");
const categoryToDelete = byId<HTMLSelectElement>("categoryToDelete");
const addCategoryBtn = byId<HTMLButtonElement>("addCategoryBtn");
const deleteCategoryBtn = byId<HTMLButtonElement>("deleteCategoryBtn");

addCategoryBtn.addEventListener("click", async () => {
    const token = await getTokenCSRF()
    try {
        const response = await fetch(`/api/admin/categories`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-csrf-token": token
            },
            body: JSON.stringify({ name: categoryName.value.trim() })
        });

        const data: ApiMessage = await response.json();

        if (!response.ok) {
            alert(data.error);
            return;
        }
        alert(data.message);
    } catch (error) {
        alert("Có lỗi xảy ra khi thêm category");
    }
});

deleteCategoryBtn.addEventListener("click", async () => {
    const token = await getTokenCSRF()
    const isConfirmed = confirm("Bạn có chắc chắn muốn xóa sản phẩm này không?");
    if (!isConfirmed) {
        return;
    }
    const categoryId = categoryToDelete.value;
    if (!categoryId) {
        alert("Chọn danh mục cần xóa");
        return;
    }
    try {
        const response = await fetch(`/api/admin/categories/${categoryId}`, {
            headers: {"x-csrf-token": token},
            method: "DELETE"
        });

        const data: ApiMessage = await response.json();

        if (!response.ok) {
            alert(data.error);
            return;
        }

        alert(data.message);
        window.location.href = "/admin";
    } catch (error) {
        console.error("Lỗi xóa danh mục:", error);
    }
});

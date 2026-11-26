// Trang admin, tab Sản phẩm: bảng tất cả sản phẩm có phân trang (GET /api/admin/products?page=).
// Bấm "Sửa"/"Xóa" trên một dòng sẽ đổ sản phẩm đó lên form (productForm.ts).
import { buildPageButtons, byId, closestTarget } from '../dom.js';
import { fillProductForm } from './productForm.js';
import type { AdminProduct, ApiMessage, ProductListResponse } from '../types.js';

const viewProductBtn = byId<HTMLButtonElement>("viewProductBtn");
const productTableContainer = byId("productTableContainer");
const productTableBody = byId<HTMLTableSectionElement>('productTableBody');
const productPagination = byId('productPagination');

// Nút ẩn/hiện bảng; lần hiện nào cũng tải lại trang 1
viewProductBtn.addEventListener("click", async () => {
    if (productTableContainer.style.display === 'none') {
        productTableContainer.style.display = 'block';
        viewProductBtn.innerText = 'Ẩn bảng sản phẩm';

        await loadProducts(1);
    } else {
        productTableContainer.style.display = 'none';
        viewProductBtn.innerText = 'Xem tất cả sản phẩm';
    }
});

async function loadProducts(page: number): Promise<void> {
    try {
        const response = await fetch(`/api/admin/products?page=${page}`);
        const result: ProductListResponse = await response.json();

        if (response.ok && result.products) {
            productTableBody.innerHTML = ''; // Xóa sạch dữ liệu cũ

            result.products.forEach((product) => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${product.id}</td>
                    <td>${product.name}</td>
                    <td>${product.price}</td>
                    <td>${product.stock}</td>
                    <td>
                        <button class="btn-edit" data-id="${product.id}">Sửa</button>
                        <button class="btn-delete" data-id="${product.id}">Xóa</button>
                    </td>
                `;
                productTableBody.appendChild(row);
            });

            renderPagination(result.pagination.page, result.pagination.totalPages);
        } else {
            alert(result.error || "Không thể tải danh sách sản phẩm");
        }
    } catch (error) {
        console.error('Lỗi kết nối:', error);
    }
}

function renderPagination(page: number, totalPages: number): void {
    productPagination.innerHTML = totalPages > 1 ? buildPageButtons(page, totalPages) : '';
}

productPagination.addEventListener('click', async (event) => {
    const button = closestTarget(event, 'button[data-page]');

    if (!button) return;

    const page = Number(button.dataset.page);

    await loadProducts(page);
});

productTableBody.addEventListener("click", async (e) => {
    const button = closestTarget(e, '.btn-edit, .btn-delete');
    if (!button) return;

    const id = button.getAttribute('data-id');
    try {
        const response = await fetch(`/api/admin/products/${id}`);

        const data: AdminProduct & ApiMessage = await response.json();

        if (!response.ok) {
            alert(data.error);
            return;
        }

        fillProductForm(data);
        alert("Tìm kiếm thành công trả về kết quả trên form");

    } catch (err) {
        alert("Có lỗi xảy ra khi tìm kiếm");
    }
});

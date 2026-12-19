// Trang admin, tab Sản phẩm: form tìm / thêm / sửa / xóa một sản phẩm.
import { byId } from '../dom.js';
import type { AdminProduct, ApiMessage, ProductListResponse } from '../types.js';
import { getTokenCSRF } from '../shared/tokenCSRF.js'

// Sản phẩm đang được chọn trên form (sau khi tìm hoặc bấm "Sửa" ở bảng). null = chưa chọn.
let productId: number | null = null;

const productName = byId<HTMLInputElement>("productName");
const price = byId<HTMLInputElement>("price");
const specifications = byId<HTMLTextAreaElement>("specifications");
const image = byId<HTMLInputElement>("image");
const category = byId<HTMLSelectElement>("category");
const stock = byId<HTMLInputElement>("stock");
const searchProductBtn = byId<HTMLButtonElement>("searchProductBtn");
const updateProductBtn = byId<HTMLButtonElement>("updateProductBtn");
const addProductBtn = byId<HTMLButtonElement>("addProductBtn");
const deleteProductBtn = byId<HTMLButtonElement>("deleteProductBtn");

// Đổ dữ liệu một sản phẩm lên form sửa (dùng cả ở productTable.ts)
export function fillProductForm(product: AdminProduct): void {
    productId = product.id;
    productName.value = product.name;
    price.value = product.price;
    specifications.value = JSON.stringify(product.specifications || {}, null, 2);
    stock.value = String(product.stock);
    category.value = product.category_id?.toString() || "";
}

// Tìm theo tên chính xác
searchProductBtn.addEventListener("click", async () => {
    const name = productName.value.trim();

    if (!name) {
        alert("Nhập tên sản phẩm cần tìm");
        return;
    }

    try {
        const response = await fetch(
            `/api/admin/products?name=${encodeURIComponent(name)}`
        );

        const result: ProductListResponse = await response.json();

        if (!response.ok) {
            alert(result.error);
            return;
        }

        const product = result.products?.[0];
        if (!product) {
            productId = null;
            alert("Không tìm thấy sản phẩm");
            return;
        }

        fillProductForm(product);
        alert("Đã tìm thấy sản phẩm");

    } catch (error) {
        console.error("Lỗi tìm sản phẩm:", error);
        alert("Có lỗi xảy ra khi tìm sản phẩm");
    }
});

// Sửa sản phẩm đang chọn (gửi JSON)
updateProductBtn.addEventListener("click", async () => {
    const token = await getTokenCSRF()
    if (!productId) {
        alert("Hãy tìm sản phẩm trước");
        return;
    }

    const productData = {
        name: productName.value.trim(),
        price: price.value,
        specifications: specifications.value,
        category_id: category.value,
        stock: stock.value
    };

    try {
        const response = await fetch(`/api/admin/products/${productId}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "x-csrf-token": token
            },
            body: JSON.stringify(productData)
        });

        const data: ApiMessage = await response.json();

        if (!response.ok) {
            alert(data.error);
            return;
        }

        alert(data.message);
        window.location.href = "/admin";
    } catch (error) {
        console.error("Lỗi update:", error);
        alert("Có lỗi xảy ra khi update sản phẩm");
    }
});

// Thêm sản phẩm mới (gửi multipart để kèm được ảnh)
addProductBtn.addEventListener("click", async () => {
    const formData = new FormData();
    const token = await getTokenCSRF()

    formData.append("name", productName.value.trim());
    formData.append("price", price.value);
    formData.append("specifications", specifications.value);
    formData.append("category_id", category.value);
    formData.append("stock", stock.value);

    const file = image.files?.[0];
    if (file) {
        formData.append("image", file);
    }

    try {
        const response = await fetch(`/api/admin/products`, {
            method: "POST",
            headers: {"x-csrf-token": token},
            body: formData
        });

        const data: ApiMessage = await response.json();

        if (!response.ok) {
            alert(data.error);
            return;
        }

        alert(data.message);
        location.reload();
    } catch (error) {
        console.error("Lỗi kết nối", error);
        alert("Có lỗi xảy ra khi thêm sản phẩm");
    }

});

// Xóa sản phẩm đang chọn
deleteProductBtn.addEventListener("click", async () => {
    const token = await getTokenCSRF()
    const isConfirmed = confirm("Bạn có chắc chắn muốn xóa sản phẩm này không?");

    if (!productId) {
        alert("Hãy tìm sản phẩm trước");
        return;
    }

    if (!isConfirmed) {
        return;
    }
    try {
        const response = await fetch(`/api/admin/products/${productId}`, {
            headers: {"x-csrf-token": token},
            method: "DELETE"
        });

        const data: ApiMessage = await response.json();

        if (!response.ok) {
            alert(data.error);
            return;
        }
        alert(data.message);
        location.reload();
    } catch (error) {
        alert("Có lỗi xảy ra khi xóa sản phẩm");
    }
});

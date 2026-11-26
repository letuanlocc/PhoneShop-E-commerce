// API sản phẩm phía admin (/api/admin/products). Nghiệp vụ nằm ở services/productAdminService.ts.
import type { Request, Response } from 'express';
import * as productAdminService from '../../../services/productAdminService.js';
import { parseSpecifications } from '../../../utils/specifications.js';
import { errorMessage } from '../../../utils/errors.js';
import { queryPage, queryString } from '../../../utils/query.js';

// Lấy các trường sản phẩm từ body (form thêm hoặc JSON sửa)
const productInputFrom = (body: Request['body']): productAdminService.ProductInput => ({
    name: body.name,
    price: body.price,
    category_id: body.category_id,
    stock: body.stock
});

// GET /api/admin/products        ?name=  (trùng tên chính xác) | ?search=  (tìm gần đúng) | ?page=
const listProducts = async (req: Request, res: Response) => {
    try {
        const page = queryPage(req.query.page);
        const { products, totalPages } = await productAdminService.listProducts({
            name: queryString(req.query.name)?.trim(),
            search: queryString(req.query.search)?.trim(),
            page
        });
        return res.status(200).json({
            products,
            pagination: { page, totalPages }
        });
    } catch (error) {
        console.error("Lỗi lấy danh sách sản phẩm:", error);
        return res.status(500).json({ error: "Lỗi lấy danh sách sản phẩm" });
    }
};

// GET /api/admin/products/:id
const getProduct = async (req: Request, res: Response) => {
    try {
        const product = await productAdminService.getProductWithSpecifications(String(req.params.id));
        if (!product) {
            return res.status(404).json({
                error: "Không có dữ liệu nào được tìm thấy"
            });
        }
        res.json(product);
    } catch (error) {
        return res.status(500).json({
            error: "Lỗi hệ thống khi tìm kiếm danh mục"
        });
    }
};

// POST /api/admin/products        multipart/form-data (có thể kèm ảnh "image")
// Trước đó: upload (multer) -> requireForm (kiểm tra) -> uploadToCloudinary (gán req.imageUrl, req.publicId)
const createProduct = async (req: Request, res: Response) => {
    try {
        let specifications;
        try {
            specifications = parseSpecifications(req.body.specifications);
        } catch (error) {
            return res.status(400).json({ error: errorMessage(error) });
        }

        const product = await productAdminService.createProduct(
            productInputFrom(req.body),
            { url: req.imageUrl, publicId: req.publicId },
            specifications
        );
        return res.status(201).json({
            message: "Thêm sản phẩm thành công!",
            data: product
        });
    } catch (error) {
        return res.status(500).json({
            error: "Lỗi hệ thống"
        });
    }
};

// PATCH /api/admin/products/:id      body: { name, price, category_id, stock, specifications }
const updateProduct = async (req: Request, res: Response) => {
    try {
        const product = await productAdminService.findProduct(String(req.params.id));
        if (!product) {
            return res.status(404).json({
                error: "Không tìm thấy sản phẩm"
            });
        }

        let specifications;
        try {
            specifications = parseSpecifications(req.body.specifications);
        } catch (error) {
            return res.status(400).json({ error: errorMessage(error) });
        }

        await productAdminService.updateProduct(product, productInputFrom(req.body), specifications);

        return res.status(200).json({
            message: "Cập nhật sản phẩm thành công",
            product
        });
    } catch (err) {
        console.error("Lỗi cập nhật sản phẩm:", err);
        return res.status(500).json({
            error: "Lỗi cập nhật sản phẩm"
        });
    }
};

// DELETE /api/admin/products/:id
const deleteProduct = async (req: Request, res: Response) => {
    try {
        const deleted = await productAdminService.deleteProduct(String(req.params.id));
        if (!deleted) {
            return res.status(404).json({ error: "Sản phẩm không tồn tại" });
        }
        return res.status(200).json({
            message: "Xóa thành công"
        });
    } catch (error) {
        return res.status(500).json({
            error: "Lỗi hệ thống khi xóa sản phẩm"
        });
    }
};

export { listProducts, getProduct, createProduct, updateProduct, deleteProduct };

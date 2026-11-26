// API danh mục phía admin (/api/admin/categories). Nghiệp vụ nằm ở services/categoryService.ts.
import type { Request, Response } from 'express';
import * as categoryService from '../../../services/categoryService.js';

// GET /api/admin/categories
const listCategories = async (req: Request, res: Response) => {
    try {
        const categories = await categoryService.listCategories();
        return res.status(200).json({ categories });
    } catch (error) {
        console.error("Lỗi lấy danh sách danh mục:", error);
        return res.status(500).json({ error: "Lỗi lấy danh sách danh mục" });
    }
};

// GET /api/admin/categories/:id
const getCategory = async (req: Request, res: Response) => {
    try {
        const category = await categoryService.findCategory(String(req.params.id));
        if (!category) {
            return res.status(404).json({ error: "Danh mục không tồn tại" });
        }
        return res.status(200).json({ category });
    } catch (error) {
        console.error("Lỗi lấy danh mục:", error);
        return res.status(500).json({ error: "Lỗi lấy danh mục" });
    }
};

// POST /api/admin/categories        body: { name }
const createCategory = async (req: Request, res: Response) => {
    const name: string | undefined = req.body.name?.trim();
    if (!name) {
        return res.status(400).json({
            error: "Tên danh mục không dược để trống"
        });
    }

    // Lưu ý: kiểm tra trùng tên nằm ngoài try như code cũ (lỗi DB ở đây do Express trả 500 mặc định)
    if (await categoryService.findCategoryByName(name)) {
        return res.status(400).json({
            error: "Tên danh mục đã tồn tại"
        });
    }
    try {
        const category = await categoryService.createCategory(name);
        return res.status(201).json({
            message: "Thêm danh mục thành công",
            data: category
        });
    } catch (error) {
        return res.status(500).json({
            error: "Lỗi hệ thống"
        });
    }
};

// DELETE /api/admin/categories/:id
const deleteCategory = async (req: Request, res: Response) => {
    try {
        const deleted = await categoryService.deleteCategory(String(req.params.id));
        if (!deleted) {
            return res.status(404).json({
                error: "Danh mục không tồn tại"
            });
        }
        return res.status(200).json({
            message: "Xóa thành công"
        });
    } catch (error) {
        return res.status(500).json({
            error: "Lỗi hệ thống khi xóa danh mục"
        });
    }
};

export { listCategories, getCategory, createCategory, deleteCategory };

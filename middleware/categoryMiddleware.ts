import type { Request, Response, NextFunction } from 'express';
import * as categoryService from '../services/categoryService.js';

// Nạp danh sách danh mục cho mọi trang HTML (menu "Danh mục" ở header, ô chọn ở trang admin).
// View đọc qua biến `Categories` (res.locals tự được gộp vào dữ liệu khi render).
export const loadCategories = async (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET') return next();   // POST (login, logout...) không render trang có header

    try {
        res.locals.Categories = await categoryService.listCategoriesForMenu();
    } catch (error) {
        // Không chặn request: controller phía sau tự xử lý lỗi DB và trả trang lỗi của nó như trước.
        console.error("Lỗi tải danh mục cho header:", error);
        res.locals.Categories = [];
    }
    next();
};

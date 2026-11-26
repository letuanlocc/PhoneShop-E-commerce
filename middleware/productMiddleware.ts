import type { Request, Response, NextFunction } from 'express';
import * as productAdminService from '../services/productAdminService.js';
import { errorMessage } from '../utils/errors.js';

// Kiểm tra form thêm sản phẩm. Chạy TRƯỚC uploadToCloudinary để không upload ảnh khi dữ liệu sai.
const requireForm = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { name, price, stock } = req.body;
        if (!name || name.trim() === "") {
            return res.status(400).json({
                error: "Tên danh mục không được để trống"
            });
        }
        if (await productAdminService.isProductNameTaken(name)) {
            return res.status(400).json({
                error: "Sản phẩm đã tồn tại"
            });
        }
        if (price < 0 || price === "") {
            return res.status(400).json({
                error: "Giá không hợp lệ phải lớn hơn 0"
            });
        }
        if (stock < 0 || stock === "") {
            return res.status(400).json({
                error: "Tồn kho không hợp lệ phải lớn hơn 0"
            });
        }
        next();
    } catch (error) {
        console.error("CHI TIẾT LỖI MIDDLWARE:", errorMessage(error));
        return res.status(500).json({
            error: "Lỗi hệ thống"
        });
    }
};

export { requireForm };

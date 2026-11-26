import type { Request, Response } from 'express';
import * as orderService from '../../services/orderService.js';

// GET /admin
// View admin.ejs cần: categories (từ middleware loadCategories), user, error, success, orderCounts
const getAdminPage = async (req: Request, res: Response) => {
    try {
        // Chỉ cần số lượng theo trạng thái; danh sách đơn được tải (phân trang) qua GET /api/admin/orders
        const orderCounts = await orderService.countOrdersByStatus();

        return res.render('admin', {
            user: req.user,
            error: req.query.error,
            success: req.query.success,
            orderCounts
        });
    } catch (error) {
        console.error("Lỗi tải trang quản trị:", error);
        return res.status(500).send("Internal Server Error");
    }
};

export { getAdminPage };

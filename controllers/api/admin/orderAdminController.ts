// API đơn hàng phía admin (/api/admin/orders). Nghiệp vụ nằm ở services/orderService.ts.
import type { Request, Response } from 'express';
import * as orderService from '../../../services/orderService.js';
import { ORDER_FILTERS } from '../../../constants/orderStatus.js';
import { queryPage, queryString } from '../../../utils/query.js';
import { sendResult } from '../../../utils/serviceResult.js';

// PATCH /api/admin/orders/:id      body: { status }
// Admin chỉ chuyển: processing -> shipping, hoặc -> cancelled.
// 'delivered' do khách xác nhận (PATCH /api/orders/:id).
const updateOrderStatus = async (req: Request, res: Response) => {
    const orderId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({ error: "Mã đơn không hợp lệ" });
    }
    if (status !== 'shipping' && status !== 'cancelled') {
        return res.status(400).json({ error: "Admin chỉ được chuyển sang shipping hoặc cancelled" });
    }

    try {
        const result = await orderService.updateStatusByAdmin(orderId, status);
        return sendResult(res, result);
    } catch (error) {
        console.error("Lỗi hệ thống khi xử lý:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi xử lý" });
    }
};

// GET /api/admin/orders?status=all&page=1
// Trả HTML bảng đơn + phân trang (partials/admin-order-table.ejs) để client/admin.ts đặt vào #adminOrderList.
const listOrders = async (req: Request, res: Response) => {
    const status = queryString(req.query.status) ?? '';
    const page = queryPage(req.query.page);

    try {
        if (!ORDER_FILTERS.includes(status)) return res.status(400).json({ error: "Trạng thái không hợp lệ" });

        const { orders, totalPages } = await orderService.listAllOrders(status, page);

        res.render('partials/admin-order-table', {
            orders,
            pagination: { page, totalPages }
        }, (err, html) => {
            if (err) { console.error(err); return res.status(500).json({ error: 'Lỗi hệ thống' }); }
            res.json({ html, empty: orders.length === 0, page, totalPages });
        });
    } catch (error) {
        console.error("Lỗi khi tải đơn hàng:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi tải đơn hàng" });
    }
};

export { updateOrderStatus, listOrders };

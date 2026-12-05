// API đơn hàng của khách đang đăng nhập (/api/orders). Nghiệp vụ nằm ở services/orderService.ts.
import type { Request, Response } from 'express';
import * as orderService from '../../services/orderService.js';
import { ORDER_FILTERS } from '../../constants/orderStatus.js';
import { queryPage, queryString } from '../../utils/query.js';
import { sendResult } from '../../utils/serviceResult.js';

// POST /api/orders        body: { name, phone, address } hoặc { address_id }
// Đặt hàng: chốt giỏ hàng thành đơn 'processing'.
const placeOrder = async (req: Request, res: Response) => {
    const key = req.header("Idempotency-Key")!;
    try {
        const result = await orderService.placeOrder(Number(req.user?.userId), key, req.body);
        return sendResult(res, result);
    } catch (error) {
        console.error("Lỗi đặt hàng:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi đặt hàng" });
    }
};

// PATCH /api/orders/:id      body: { status: 'cancelled' | 'delivered' }
// Khách chỉ được hủy đơn chờ xác nhận, hoặc xác nhận đã nhận đơn đang giao.
const updateOrder = async (req: Request, res: Response) => {
    const status = req.body.status;

    if (status === 'cancelled') {
        try {
            const result = await orderService.cancelOrderByCustomer(req.user!.userId, Number(req.params.id));
            return sendResult(res, result);
        } catch (error) {
            console.error("Lỗi hủy đơn:", error);
            return res.status(500).json({ error: "Lỗi hệ thống khi hủy đơn" });
        }
    }

    if (status === 'delivered') {
        try {
            const result = await orderService.confirmDelivered(req.user!.userId, Number(req.params.id));
            return sendResult(res, result);
        } catch (error) {
            console.error("Lỗi giao hàng:", error);
            return res.status(500).json({ error: "Lỗi hệ thống khi giao hàng" });
        }
    }

    return res.status(400).json({ error: "Trạng thái không hợp lệ" });
};

// GET /api/orders?status=all&page=1
// Trả HTML danh sách đơn (partials/order-list.ejs) để client/profile.ts đặt vào #orderList.
const listMyOrders = async (req: Request, res: Response) => {
    const status = queryString(req.query.status) ?? '';
    const page = queryPage(req.query.page);
    try {
        if (!ORDER_FILTERS.includes(status)) return res.status(400).json({ error: "Trạng thái không hợp lệ" });

        const { orders, totalPages } = await orderService.listCustomerOrders(req.user!.userId, status, page); 

        // render có callback: lấy chuỗi HTML về thay vì gửi thẳng, rồi bọc vào JSON
        res.render('partials/order-list', {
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

export { placeOrder, updateOrder, listMyOrders };

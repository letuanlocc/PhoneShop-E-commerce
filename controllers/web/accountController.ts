import type { Request, Response } from 'express';
import { Product, OrderItem, Order, Address } from '../../models/index.js';
import * as orderService from '../../services/orderService.js';

// GET /profile
const getProfilePage = async (req: Request, res: Response) => {
    const userId = req.data!.userId;
    try {
        // Chỉ cần số đơn cho các nút lọc; danh sách đơn do client/profile.ts tải qua GET /api/orders
        const orderCounts = await orderService.countOrdersByStatus(userId);

        const addresses = await Address.findAll({
            where: { user_id: userId },
            order: [['is_default', 'DESC'], ['createdAt', 'DESC']]
        });

        return res.render('profile', {
            user: req.data,
            // TODO: lấy dữ liệu thật của khách hàng
            addresses,       // [{ id, name, phone, address, is_default }]
            orderCounts,     // { all, processing, shipping, delivered, cancelled }
            favorites: [],   // [Product]
            reviews: [],     // [{ id, rating, content, createdAt, Product }]
            pending: []      // sản phẩm đã giao nhưng chưa đánh giá: [{ id, Product, order_id }]
        });
    } catch (error) {
        console.error("Lỗi tải trang tài khoản:", error);
        return res.status(500).send("Lỗi hệ thống khi tải trang tài khoản");
    }
};

// GET /checkout
const getCheckoutPage = async (req: Request, res: Response) => {
    const userId = req.data!.userId;
    try {
        const order = await Order.findOne({
            where: {
                user_id: userId,
                status: "pending"
            },
            include: [{
                model: OrderItem,
                include: [Product]
            }]
        });
        const addresses = await Address.findAll({
            where: { user_id: userId },
            order: [['is_default', 'DESC']]
        });

        res.render('checkout', {
            user: req.data,
            cartItems: order ? order.OrderItems : [],
            addresses
        });
    } catch (error) {
        console.error("Lỗi khi lấy giỏ hàng:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi lấy giỏ hàng" });
    }
};

export { getProfilePage, getCheckoutPage };

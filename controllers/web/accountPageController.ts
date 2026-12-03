import type { Request, Response } from 'express';
import * as addressService from '../../services/addressService.js';
import * as orderService from '../../services/orderService.js';
import * as cartService from '../../services/cartService.js';
import * as favorite from '../../services/favoriteService.js';
// GET /profile
const getProfilePage = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    try {
        // Chỉ cần số đơn cho các nút lọc; danh sách đơn do client/profile.ts tải qua GET /api/orders
        const orderCounts = await orderService.countOrdersByStatus(userId);

        const addresses = await addressService.listAddresses(userId);

        const favorites = await favorite.listFavoriteByProduct(userId)
        
        return res.render('profile', {
            user: req.user,
            // TODO: lấy dữ liệu thật của khách hàng
            addresses,       // [{ id, name, phone, address, is_default }]
            orderCounts, 
            favorites,   // { all, processing, shipping, delivered, cancelled }
               // [Product]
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
    const userId = req.user!.userId;
    try {
        const { cartLines, cartTotal } = await cartService.getCartView(userId);
        const addresses = await addressService.listAddressesForCheckout(userId);

        res.render('checkout', {
            user: req.user,
            cartLines,
            cartTotal,
            addresses,
            defaultAddressId: addressService.pickDefaultAddressId(addresses)
        });
    } catch (error) {
        console.error("Lỗi khi lấy giỏ hàng:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi lấy giỏ hàng" });
    }
};

export { getProfilePage, getCheckoutPage };

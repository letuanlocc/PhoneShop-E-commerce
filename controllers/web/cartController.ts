import type { Request, Response } from 'express';
import * as cartService from '../../services/cartService.js';

// GET /cart
const getCartPage = async (req: Request, res: Response) => {
    try {
        const { cartLines, cartTotal } = await cartService.getCartView(req.user!.userId);
        return res.render('cart', {
            cartLines,
            cartTotal,
            user: req.user
        });
    } catch (error) {
        console.error("Lỗi tải giỏ hàng:", error);
        return res.status(500).send("Lỗi hệ thống khi tải giỏ hàng");
    }
};

export { getCartPage };

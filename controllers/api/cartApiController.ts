// API giỏ hàng của người đang đăng nhập (/api/cart). Nghiệp vụ nằm ở services/cartService.ts.
import type { Request, Response } from 'express';
import * as cartService from '../../services/cartService.js';
import { sendResult } from '../../utils/serviceResult.js';

const isPositiveInteger = (value: number) => Number.isInteger(value) && value > 0;

// POST /api/cart/items        body: { productId, quantity }
// Thêm sản phẩm vào giỏ (đã có thì cộng dồn số lượng).
const addCartItem = async (req: Request, res: Response) => {
    const productId = Number(req.body.productId);
    const quantity = Number(req.body.quantity);
    const userId = Number(req.user?.userId);
    const key = req.header("Idempotency-Key")!;

    if (!isPositiveInteger(productId)) {
        return res.status(400).json({ error: "Mã sản phẩm không hợp lệ" });
    }
    if (!isPositiveInteger(quantity)) {
        return res.status(400).json({ error: "Số lượng phải là số nguyên dương" });
    }
    if (!isPositiveInteger(userId)) {
        return res.status(401).json({ error: "Vui lòng đăng nhập lại" });
    }

    try {
        const result = await cartService.addItem(userId, productId, quantity, key);
        return sendResult(res, result);
    } catch (error) {
        console.error("Lỗi thêm sản phẩm vào giỏ hàng:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi thêm vào giỏ hàng" });
    }
};

// Dùng chung cho đổi số lượng và xóa món (quantity = 0).
const setQuantity = async (res: Response, userId: number, productId: number, quantity: number) => {
    try {
        const result = await cartService.setItemQuantity(userId, productId, quantity);
        return sendResult(res, result);
    } catch (error) {
        console.error("Lỗi cập nhật giỏ hàng:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi cập nhật giỏ hàng" });
    }
};

// PATCH /api/cart/items/:productId      body: { quantity }
// Đổi số lượng của một món (nút +/- ở giỏ hàng). quantity = 0 là xóa món.
const updateCartItem = async (req: Request, res: Response) => {
    const productId = Number(req.params.productId);
    const quantity = Number(req.body.quantity);
    const userId = Number(req.user?.userId);

    if (!isPositiveInteger(productId)) {
        return res.status(400).json({ error: "Mã sản phẩm không hợp lệ" });
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
        return res.status(400).json({ error: "Số lượng không hợp lệ" });
    }
    if (!isPositiveInteger(userId)) {
        return res.status(401).json({ error: "Vui lòng đăng nhập lại" });
    }

    return setQuantity(res, userId, productId, quantity);
};

// DELETE /api/cart/items/:productId
// Xóa hẳn một món khỏi giỏ.
const removeCartItem = async (req: Request, res: Response) => {
    const productId = Number(req.params.productId);
    const userId = Number(req.user?.userId);

    if (!isPositiveInteger(productId)) {
        return res.status(400).json({ error: "Mã sản phẩm không hợp lệ" });
    }
    if (!isPositiveInteger(userId)) {
        return res.status(401).json({ error: "Vui lòng đăng nhập lại" });
    }

    return setQuantity(res, userId, productId, 0);
};

export { addCartItem, updateCartItem, removeCartItem };

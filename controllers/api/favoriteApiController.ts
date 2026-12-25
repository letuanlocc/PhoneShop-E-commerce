
import type { Request, Response } from 'express';
import { notImplemented } from '../../utils/http.js';
import * as productAdminService from '../../services/productAdminService.js';
import  Favorite  from '../../models/Favorite.js'
import { sendResult } from '../../utils/serviceResult.js';
import * as favoriteService from '../../services/favoriteService.js';
const isPositiveInteger = (value: number) => Number.isInteger(value) && value > 0;
// Sản phẩm yêu thích của người đang đăng nhập.
// Cần thêm model: Favorite { user_id, product_id } (unique theo cặp user_id + product_id).

// POST /api/me/favorites          body: { productId }
const addFavorite = async(req: Request ,res: Response) => {
    const userId = Number(req.user?.userId);
    const productId = req.body.productId

    if (!isPositiveInteger(productId)) {
        return res.status(400).json({ error: "Mã sản phẩm không hợp lệ" });
    }

    if (!isPositiveInteger(userId)) {
        return res.status(401).json({ error: "Người dùng không hợp lệ" });
    }

    const product = await productAdminService.findProduct(String(productId));
        if (!product) {
            return res.status(404).json({
                error: "Không tìm thấy sản phẩm"
            });
        }
    try{
        const result = await favoriteService.addFavorite(userId, productId)
        return sendResult(res, result);
        
    }catch (error) {
        console.error("Lỗi khi thêm vào yêu thích:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi thêm vào yêu thích" });
    }
}


const removeFavorite = async(req: Request ,res: Response) => {
    const userId = Number(req.user?.userId);
    const productId = Number(req.params.productId)

    if (!isPositiveInteger(productId)) {
        return res.status(400).json({ error: "Mã sản phẩm không hợp lệ" });
    }

    const product = await productAdminService.findProduct(String(productId));
        if (!product) {
            return res.status(404).json({
                   error: "Không tìm thấy sản phẩm"
            });
        }
    try{
        const result = await favoriteService.removeFavorite(userId, productId)
        return sendResult(res, result);
    }catch(error){
        console.error("Lỗi khi xóa yêu thích:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi xóa yêu thích" });
    }
};

// GET /api/me/favorite
const getFavoriteIds = async (req: Request, res: Response) => {
    const userId = Number(req.user?.userId);

    if (!isPositiveInteger(userId)) {
        return res.status(401).json({ error: "Người dùng không hợp lệ" });
    }

    try {
        const result = await favoriteService.listFavoriteById(userId);
        return res.status(200).json(result);
    } catch (error) {
        console.error("Lỗi khi lấy danh sách yêu thích:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi lấy danh sách yêu thích" });
    }
};

export { getFavoriteIds, addFavorite, removeFavorite };

// /api/me: tài khoản của người đang đăng nhập
import { Router } from 'express';
import { requireAuth } from '../../middleware/authMiddleware.js';
import * as profile from '../../controllers/api/profileApiController.js';
import * as address from '../../controllers/api/addressApiController.js';
import * as favorite from '../../controllers/api/favoriteApiController.js';
import { postApiLimiter } from '../../middleware/rateLimiter.js';

const router = Router();

router.use(requireAuth);

// Thông tin cá nhân
router.patch('/', profile.updateProfile);

// Sổ địa chỉ
router.post('/addresses', postApiLimiter, address.addAddress);
router.patch('/addresses/:id', address.updateAddress);
router.delete('/addresses/:id', postApiLimiter, address.deleteAddress);

// Sản phẩm yêu thích
router.get('/favorite', favorite.getFavoriteIds);
router.post('/favorite', postApiLimiter, favorite.addFavorite);
router.delete('/favorite/:productId', postApiLimiter, favorite.removeFavorite)

export default router;

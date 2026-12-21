// /api/cart: giỏ hàng của người đang đăng nhập
import { Router } from 'express';
import { requireAuth } from '../../middleware/authMiddleware.js';
import * as cart from '../../controllers/api/cartApiController.js';
import { idempotency } from '../../middleware/idempotencyMiddleware.js';
import { postApiLimiter } from '../../middleware/rateLimiter.js';

const router = Router();

router.use(requireAuth);

router.post('/items', postApiLimiter, idempotency, cart.addCartItem);                    // thêm sản phẩm (cộng dồn)
router.patch('/items/:productId', cart.updateCartItem);     // đổi số lượng
router.delete('/items/:productId', postApiLimiter, cart.removeCartItem);    // xóa khỏi giỏ

export default router;

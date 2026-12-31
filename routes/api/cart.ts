// /api/cart: giỏ hàng của người đang đăng nhập
import { Router } from 'express';
import { requireAuth } from '../../middleware/authMiddleware.js';
import * as cart from '../../controllers/api/cartApiController.js';
import { idempotency } from '../../middleware/idempotencyMiddleware.js';
import { postApiLimiter } from '../../middleware/rateLimiter.js';
import { validateData } from '../../middleware/validateMiddleware.js';
import { addCartItemSchema, updateCartItemSchema } from '../../schemas/cart.schema.js';

const router = Router();

router.use(requireAuth);

router.post('/items', postApiLimiter, validateData(addCartItemSchema), idempotency, cart.addCartItem);                    // thêm sản phẩm (cộng dồn)
router.patch('/items/:productId', validateData(updateCartItemSchema), cart.updateCartItem);     // đổi số lượng
router.delete('/items/:productId', postApiLimiter, cart.removeCartItem);    // xóa khỏi giỏ

export default router;

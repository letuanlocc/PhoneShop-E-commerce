// /api/orders: đơn hàng của người đang đăng nhập
import { Router } from 'express';
import { requireAuth } from '../../middleware/authMiddleware.js';
import * as order from '../../controllers/api/orderApiController.js';
import { idempotency } from '../../middleware/idempotencyMiddleware.js';
import { validateData } from '../../middleware/validateMiddleware.js'
import { addressSchema } from "../../schemas/address.schema.js";
import { postApiLimiter } from '../../middleware/rateLimiter.js';

const router = Router();

router.use(requireAuth);

router.post('/', postApiLimiter, validateData(addressSchema) ,idempotency, order.placeOrder);         // đặt hàng từ giỏ
router.get('/', order.listMyOrders);
router.patch('/:id', order.updateOrder);    // { status: 'cancelled' | 'delivered' }

export default router;

// Đánh giá sản phẩm
import { Router } from 'express';
import { requireAuth } from '../../middleware/authMiddleware.js';
import * as review from '../../controllers/api/reviewApiController.js';
import { postApiLimiter } from '../../middleware/rateLimiter.js';

const router = Router();

router.post('/products/:productId/reviews', requireAuth, postApiLimiter, review.createReview);
router.delete('/reviews/:id', requireAuth, postApiLimiter, review.deleteReview);

export default router;

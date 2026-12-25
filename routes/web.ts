// Các trang HTML (render bằng EJS) và form đăng nhập/đăng ký.
import { Router } from 'express';
import { checkUser, requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { loadCategories } from '../middleware/categoryMiddleware.js';
import { validateFormData } from '../middleware/validateMiddleware.js'
import * as shop from '../controllers/web/shopPageController.js';
import * as cart from '../controllers/web/cartPageController.js';
import * as account from '../controllers/web/accountPageController.js';
import * as admin from '../controllers/web/adminPageController.js';
import * as auth from '../controllers/web/authPageController.js';
import { registerSchema, loginSchema} from "../schemas/user.schema.js";
import { loginEmailIpLimiter, loginEmailLimiter, postApiLimiter, registerLimiter, loginlIpLimiter, testApiLimiter } from '../middleware/rateLimiter.js'

const router = Router();

// Mọi trang đều cần danh sách danh mục cho header
router.use(loadCategories);

// Cửa hàng
router.get('/', checkUser, shop.getHomePage);
router.get('/categories/:id', checkUser, shop.getCategoryPage);
router.get('/products/:slug', checkUser, shop.getProductPage);

// Khách hàng
router.get('/cart', requireAuth, cart.getCartPage);
router.get('/checkout', requireAuth, account.getCheckoutPage);
router.get('/profile', requireAuth, account.getProfilePage);

// Quản trị
router.get('/admin', checkUser, requireAdmin, admin.getAdminPage);

// Đăng nhập / đăng ký (form HTML)
router.get('/register', auth.showRegister);
router.post('/register', registerLimiter, validateFormData(registerSchema, 'register'), auth.register);
router.get('/login', auth.showLogin);
router.post('/login', loginlIpLimiter ,validateFormData(loginSchema, 'login'), loginEmailIpLimiter, loginEmailLimiter, auth.login);
router.post('/logout', postApiLimiter, auth.logout);

router.post('/test-rate-limit', testApiLimiter , (req, res) => {
    res.status(400).json({
        used: req.rateLimit?.used,
        remaining: req.rateLimit?.remaining
    });
});

export default router;

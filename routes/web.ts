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
import { registerSchema } from "../schemas/user.schema.js";
import { authLimiter } from '../middleware/rateLimiter.js'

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
router.post('/register', authLimiter, validateFormData(registerSchema, 'register'), auth.register);
router.get('/login', auth.showLogin);
router.post('/login', authLimiter,  auth.login);
router.post('/logout', auth.logout);

export default router;

// /api/admin: các API chỉ admin được gọi
import { Router } from 'express';
import { requireAdmin } from '../../middleware/authMiddleware.js';
import upload from '../../middleware/uploadMiddleware.js';
import uploadToCloudinary from '../../middleware/cloudinaryMiddleware.js';
import { validateData } from '../../middleware/validateMiddleware.js'
import * as product from '../../controllers/api/admin/productAdminController.js';
import * as category from '../../controllers/api/admin/categoryAdminController.js';
import * as order from '../../controllers/api/admin/orderAdminController.js';
import * as price from '../../controllers/api/admin/priceAdminController.js';
import * as competitor from '../../controllers/api/admin/competitorAdminController.js';
import { productSchema  } from "../../schemas/product.schema.js";
import { categorySchema  } from "../../schemas/category.schema.js";
import { postApiLimiter } from '../../middleware/rateLimiter.js';


const router = Router();

router.use(requireAdmin);

// Sản phẩm
router.route('/products')
    .get(product.listProducts)
    .post(postApiLimiter, upload.single('image'), validateData(productSchema), uploadToCloudinary, product.createProduct);
    
router.route('/products/:id')
    .get(product.getProduct)
    .patch(validateData(productSchema), product.updateProduct)
    .delete(postApiLimiter, product.deleteProduct);

// Danh mục
router.route('/categories')
    .get(category.listCategories)
    .post(postApiLimiter, validateData(categorySchema), category.createCategory);
router.route('/categories/:id')
    .get(category.getCategory)
    .delete(postApiLimiter, category.deleteCategory);

// Đơn hàng
router.get('/orders', order.listOrders);
router.patch('/orders/:id', order.updateOrderStatus);      // { status }

// Giá
router.route('/products/:id/price-changes')
    .get(price.listPriceChanges)
    .post(postApiLimiter, price.createPriceChange);
router.post('/bulk-price-changes/preview', postApiLimiter, price.previewBulkPriceChange);
router.post('/bulk-price-changes', postApiLimiter, price.applyBulkPriceChange);
router.get('/price-comparisons', price.listPriceComparisons);

// Giá đối thủ
router.route('/products/:id/competitor-prices')
    .get(competitor.listCompetitorPrices)
    .post(postApiLimiter, competitor.addCompetitorPrice);
router.post('/competitor-prices/import', postApiLimiter, competitor.importCompetitorPrices);
router.delete('/competitor-prices/:id', postApiLimiter, competitor.deleteCompetitorPrice);

export default router;

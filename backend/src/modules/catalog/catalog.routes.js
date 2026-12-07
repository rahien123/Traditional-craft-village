import { Router } from 'express';
import { validate } from '../../common/middleware/validate.middleware.js';
import { listProductsQuerySchema, productSlugParamsSchema } from './catalog.validator.js';
import {
  getCategories,
  getPublicProducts,
  getPublicProductDetail,
} from './catalog.controller.js';

const router = Router();

// #23 Danh sách phân loại (Public)
router.get('/categories', getCategories);

// #24 Danh sách sản phẩm công khai (Public)
router.get('/products', validate({ query: listProductsQuerySchema }), getPublicProducts);

// Lưu ý: #25 GET /products/me (Artisan) sẽ khai báo ngay tại đây (TRƯỚC /products/:slug) ở Phase 2

// #26 Chi tiết sản phẩm công khai theo slug (Public)
router.get(
  '/products/:slug',
  validate({ params: productSlugParamsSchema }),
  getPublicProductDetail
);

export default router;

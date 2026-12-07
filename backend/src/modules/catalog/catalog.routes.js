import { Router } from 'express';
import { ROLES } from '../../common/constants/roles.js';
import { authMiddleware } from '../../common/middleware/auth.middleware.js';
import { requireRole } from '../../common/middleware/role.middleware.js';
import { validate } from '../../common/middleware/validate.middleware.js';
import {
  listProductsQuerySchema,
  listMyProductsQuerySchema,
  productSlugParamsSchema,
  productIdParamsSchema,
  createProductBodySchema,
  updateProductBodySchema,
} from './catalog.validator.js';
import {
  getCategories,
  getPublicProducts,
  getMyProducts,
  getPublicProductDetail,
  createProduct,
  updateProduct,
  deleteProduct,
} from './catalog.controller.js';

const router = Router();

// #23 Danh sách phân loại (Public)
router.get('/categories', getCategories);

// #24 Danh sách sản phẩm công khai (Public)
router.get('/products', validate({ query: listProductsQuerySchema }), getPublicProducts);

// #25 Danh sách mọi sản phẩm của xưởng mình (kể cả đã ẩn) — BẮT BUỘC khai báo trước /products/:slug
router.get(
  '/products/me',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ query: listMyProductsQuerySchema }),
  getMyProducts
);

// #26 Chi tiết sản phẩm công khai theo slug (Public)
router.get(
  '/products/:slug',
  validate({ params: productSlugParamsSchema }),
  getPublicProductDetail
);

// #27 Đăng sản phẩm mới (Artisan)
router.post(
  '/products',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ body: createProductBodySchema }),
  createProduct
);

// #28 Cập nhật sản phẩm của xưởng mình (Artisan)
router.put(
  '/products/:id',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ params: productIdParamsSchema, body: updateProductBodySchema }),
  updateProduct
);

// #29 Ẩn mềm sản phẩm của xưởng mình (Artisan)
router.delete(
  '/products/:id',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ params: productIdParamsSchema }),
  deleteProduct
);

export default router;

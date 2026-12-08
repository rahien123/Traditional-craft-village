import { Router } from 'express';
import { ROLES } from '../../common/constants/roles.js';
import { authMiddleware } from '../../common/middleware/auth.middleware.js';
import { requireRole } from '../../common/middleware/role.middleware.js';
import { validate } from '../../common/middleware/validate.middleware.js';
import {
  listNewsQuerySchema,
  newsIdParamsSchema,
  createNewsBodySchema,
  updateNewsBodySchema,
} from './news.validator.js';
import { getNewsList, postNews, putNews, removeNews } from './news.controller.js';

const router = Router();

// #8 Danh sách tin cộng đồng (Public)
router.get('/', validate({ query: listNewsQuerySchema }), getNewsList);

// #9 Tạo tin tức (Admin)
router.post(
  '/',
  authMiddleware,
  requireRole(ROLES.ADMIN),
  validate({ body: createNewsBodySchema }),
  postNews
);

// #10 Cập nhật tin tức (Admin)
router.put(
  '/:id',
  authMiddleware,
  requireRole(ROLES.ADMIN),
  validate({ params: newsIdParamsSchema, body: updateNewsBodySchema }),
  putNews
);

// #11 Xoá tin tức (Admin)
router.delete(
  '/:id',
  authMiddleware,
  requireRole(ROLES.ADMIN),
  validate({ params: newsIdParamsSchema }),
  removeNews
);

export default router;

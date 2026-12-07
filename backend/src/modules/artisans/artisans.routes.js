import { Router } from 'express';
import { ROLES } from '../../common/constants/roles.js';
import { authMiddleware } from '../../common/middleware/auth.middleware.js';
import { requireRole } from '../../common/middleware/role.middleware.js';
import { validate } from '../../common/middleware/validate.middleware.js';
import {
  listArtisansQuerySchema,
  artisanSlugParamsSchema,
  updateMyArtisanProfileSchema,
} from './artisans.validator.js';
import {
  getPublicArtisans,
  getPublicArtisanDetail,
  updateMyArtisanProfile,
} from './artisans.controller.js';

const router = Router();

// #20 Danh sách xưởng & dữ liệu bản đồ số (Public)
router.get('/', validate({ query: listArtisansQuerySchema }), getPublicArtisans);

// #22 Cập nhật hồ sơ xưởng của chính nghệ nhân đang đăng nhập (Artisan)
router.put(
  '/me',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ body: updateMyArtisanProfileSchema }),
  updateMyArtisanProfile
);

// #21 Chi tiết hồ sơ xưởng công khai theo slug (Public)
router.get('/:slug', validate({ params: artisanSlugParamsSchema }), getPublicArtisanDetail);

export default router;

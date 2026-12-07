import { Router } from 'express';
import { validate } from '../../common/middleware/validate.middleware.js';
import { listArtisansQuerySchema, artisanSlugParamsSchema } from './artisans.validator.js';
import { getPublicArtisans, getPublicArtisanDetail } from './artisans.controller.js';

const router = Router();

// #20 Danh sách xưởng & dữ liệu bản đồ số (Public)
router.get('/', validate({ query: listArtisansQuerySchema }), getPublicArtisans);

// Lưu ý: #22 PUT /me (Artisan) sẽ khai báo tại đây ở Phase 2

// #21 Chi tiết hồ sơ xưởng công khai theo slug (Public)
router.get('/:slug', validate({ params: artisanSlugParamsSchema }), getPublicArtisanDetail);

export default router;

import { Router } from 'express';
import { ROLES } from '../../common/constants/roles.js';
import { authMiddleware } from '../../common/middleware/auth.middleware.js';
import { requireRole } from '../../common/middleware/role.middleware.js';
import { validate } from '../../common/middleware/validate.middleware.js';
import {
  listAdminArtisansQuerySchema,
  adminArtisanUserIdParamsSchema,
  updateArtisanStatusBodySchema,
} from './admin.validator.js';
import { listArtisans, updateStatus } from './admin.controller.js';

const router = Router();

// #6 Danh sách hộ gia đình để kiểm duyệt (Admin)
router.get(
  '/artisans',
  authMiddleware,
  requireRole(ROLES.ADMIN),
  validate({ query: listAdminArtisansQuerySchema }),
  listArtisans
);

// #7 Duyệt hoặc khoá hộ gia đình (Admin)
router.patch(
  '/artisans/:userId/status',
  authMiddleware,
  requireRole(ROLES.ADMIN),
  validate({
    params: adminArtisanUserIdParamsSchema,
    body: updateArtisanStatusBodySchema,
  }),
  updateStatus
);

export default router;

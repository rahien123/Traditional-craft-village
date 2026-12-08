import { Router } from 'express';
import { ROLES } from '../../common/constants/roles.js';
import { authMiddleware } from '../../common/middleware/auth.middleware.js';
import { requireRole } from '../../common/middleware/role.middleware.js';
import { validate } from '../../common/middleware/validate.middleware.js';
import {
  batchIdParamsSchema,
  batchLogParamsSchema,
  traceBatchCodeParamsSchema,
  createBatchBodySchema,
  updateBatchBodySchema,
  createLogBodySchema,
  updateLogBodySchema,
} from './batches.validator.js';
import {
  getMyBatches,
  postBatch,
  getBatchDetail,
  putBatch,
  postBatchLog,
  putBatchLog,
  removeBatchLog,
  traceBatch,
} from './batches.controller.js';

const router = Router();

// #12 Danh sách lô sản xuất của xưởng mình (Artisan)
router.get('/batches', authMiddleware, requireRole(ROLES.ARTISAN), getMyBatches);

// #13 Tạo lô sản xuất mới (Artisan)
router.post(
  '/batches',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ body: createBatchBodySchema }),
  postBatch
);

// #14 Chi tiết lô sản xuất của mình (Artisan)
router.get(
  '/batches/:id',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ params: batchIdParamsSchema }),
  getBatchDetail
);

// #15 Cập nhật lô sản xuất của mình (Artisan)
router.put(
  '/batches/:id',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ params: batchIdParamsSchema, body: updateBatchBodySchema }),
  putBatch
);

// #16 Thêm mốc nhật ký sản xuất (Artisan)
router.post(
  '/batches/:id/logs',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ params: batchIdParamsSchema, body: createLogBodySchema }),
  postBatchLog
);

// #17 Sửa mốc nhật ký sản xuất (Artisan)
router.put(
  '/batches/:id/logs/:logId',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ params: batchLogParamsSchema, body: updateLogBodySchema }),
  putBatchLog
);

// #18 Xoá mốc nhật ký sản xuất (Artisan)
router.delete(
  '/batches/:id/logs/:logId',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ params: batchLogParamsSchema }),
  removeBatchLog
);

// #19 Landing Page Truy xuất nguồn gốc công khai theo batchCode (Public)
router.get('/trace/:batchCode', validate({ params: traceBatchCodeParamsSchema }), traceBatch);

export default router;

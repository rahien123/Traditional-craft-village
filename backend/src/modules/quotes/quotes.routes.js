import { Router } from 'express';
import { ROLES } from '../../common/constants/roles.js';
import { authMiddleware } from '../../common/middleware/auth.middleware.js';
import { requireRole } from '../../common/middleware/role.middleware.js';
import { validate } from '../../common/middleware/validate.middleware.js';
import {
  listQuotesQuerySchema,
  quoteIdParamsSchema,
  createQuoteBodySchema,
  updateQuoteBodySchema,
  sendQuoteBodySchema,
  upsertBidBodySchema,
} from './quotes.validator.js';
import {
  getQuotes,
  getQuoteDetail,
  createQuote,
  updateQuote,
  sendQuote,
  upsertBid,
} from './quotes.controller.js';

const router = Router();

// #30 Danh sách đơn báo giá theo vai trò (Auth)
router.get('/', authMiddleware, validate({ query: listQuotesQuerySchema }), getQuotes);

// #31 Chi tiết đơn báo giá kèm chào giá (Auth, bid kín qua quote.presenter.js)
router.get('/:id', authMiddleware, validate({ params: quoteIdParamsSchema }), getQuoteDetail);

// #32 Tạo đơn báo giá nháp (Buyer)
router.post(
  '/',
  authMiddleware,
  requireRole(ROLES.BUYER),
  validate({ body: createQuoteBodySchema }),
  createQuote
);

// #33 Cập nhật đơn báo giá nháp (Buyer)
router.put(
  '/:id',
  authMiddleware,
  requireRole(ROLES.BUYER),
  validate({ params: quoteIdParamsSchema, body: updateQuoteBodySchema }),
  updateQuote
);

// #34 Gửi đơn báo giá tới các hộ phù hợp hoặc danh sách hộ được chọn (Buyer / Admin)
router.post(
  '/:id/send',
  authMiddleware,
  requireRole(ROLES.BUYER, ROLES.ADMIN),
  validate({ params: quoteIdParamsSchema, body: sendQuoteBodySchema }),
  sendQuote
);

// #35 Nghệ nhân gửi hoặc sửa chào giá (Artisan)
router.post(
  '/:id/bids',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ params: quoteIdParamsSchema, body: upsertBidBodySchema }),
  upsertBid
);

// Phase 4 (#36 POST /:id/accept, #37 PATCH /:id/bids/:bidId/status, #38 PATCH /:id/cancel) sẽ được bổ sung tiếp tại đây

export default router;

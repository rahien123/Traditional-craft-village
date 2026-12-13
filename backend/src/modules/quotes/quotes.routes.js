import { Router } from 'express';
import { ROLES } from '../../common/constants/roles.js';
import { authMiddleware } from '../../common/middleware/auth.middleware.js';
import { requireRole } from '../../common/middleware/role.middleware.js';
import { validate } from '../../common/middleware/validate.middleware.js';
import {
  listQuotesQuerySchema,
  quoteIdParamsSchema,
  quoteBidParamsSchema,
  createQuoteBodySchema,
  updateQuoteBodySchema,
  sendQuoteBodySchema,
  upsertBidBodySchema,
  acceptQuoteBodySchema,
  updateBidStatusBodySchema,
  cancelQuoteBodySchema,
} from './quotes.validator.js';
import {
  getQuotes,
  getQuoteDetail,
  createQuote,
  updateQuote,
  sendQuote,
  upsertBid,
  acceptQuote,
  updateBidStatus,
  cancelQuote,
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

// #36 Chốt phân bổ đơn cho một hoặc nhiều hộ (Buyer / Admin)
router.post(
  '/:id/accept',
  authMiddleware,
  requireRole(ROLES.BUYER, ROLES.ADMIN),
  validate({ params: quoteIdParamsSchema, body: acceptQuoteBodySchema }),
  acceptQuote
);

// #37 Hộ cập nhật tiến độ sản xuất bid và đồng bộ trạng thái đơn cha (Artisan)
router.patch(
  '/:id/bids/:bidId/status',
  authMiddleware,
  requireRole(ROLES.ARTISAN),
  validate({ params: quoteBidParamsSchema, body: updateBidStatusBodySchema }),
  updateBidStatus
);

// #38 Huỷ đơn báo giá trước khi vào sản xuất (Buyer / Admin)
router.patch(
  '/:id/cancel',
  authMiddleware,
  requireRole(ROLES.BUYER, ROLES.ADMIN),
  validate({ params: quoteIdParamsSchema, body: cancelQuoteBodySchema }),
  cancelQuote
);

export default router;

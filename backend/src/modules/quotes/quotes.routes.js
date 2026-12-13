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
} from './quotes.validator.js';
import { getQuotes, getQuoteDetail, createQuote, updateQuote } from './quotes.controller.js';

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

// Phase 3 (#34 POST /:id/send, #35 POST /:id/bids) & Phase 4 (#36-#38) sẽ được bổ sung tiếp tại đây

export default router;

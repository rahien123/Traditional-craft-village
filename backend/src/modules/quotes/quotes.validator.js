import { z } from 'zod';
import { QUOTE_STATUS, BID_STATUS } from '../../common/constants/quote-status.js';

const MAX_UNIT_PRICE_VND = 2_000_000_000;
const MAX_QUANTITY = 1_000_000;
const MAX_TARGET_BUDGET_VND = 1_000_000_000_000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const QUOTE_STATUS_VALUES = Object.values(QUOTE_STATUS);

/**
 * Tính mốc 00:00:00 của ngày hôm nay theo múi giờ Việt Nam (UTC+7), độc lập với timezone máy chủ.
 * @param {Date} [now]
 * @returns {Date}
 */
export function getStartOfTodayVietnam(now = new Date()) {
  const vnNow = new Date(now.getTime() + VN_OFFSET_MS);
  const vnMidnightUtcMs =
    Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate()) - VN_OFFSET_MS;
  return new Date(vnMidnightUtcMs);
}

const positiveIntId = (label) =>
  z.coerce
    .number({ invalid_type_error: `${label} must be a positive integer` })
    .int(`${label} must be a positive integer`)
    .positive(`${label} must be a positive integer`);

const strictPositiveInt = (label) =>
  z
    .number({
      required_error: `${label} is required`,
      invalid_type_error: `${label} must be a positive integer`,
    })
    .int(`${label} must be a positive integer`)
    .positive(`${label} must be a positive integer`);

const futureDeliveryDeadlineSchema = z.coerce
  .date({
    required_error: 'Delivery deadline is required',
    invalid_type_error: 'Invalid delivery deadline',
  })
  .refine((date) => date.getTime() > Date.now(), {
    message: 'Delivery deadline must be in the future',
  });

const versionSchema = z
  .number({
    required_error: 'Quote version is required',
    invalid_type_error: 'Quote version must be a non-negative integer',
  })
  .int('Quote version must be a non-negative integer')
  .min(0, 'Quote version must be greater than or equal to 0');

/**
 * #30 GET /quotes — query lọc trạng thái và phân trang (limit mặc định 10).
 */
export const listQuotesQuerySchema = z.object({
  status: z
    .enum(QUOTE_STATUS_VALUES, {
      errorMap: () => ({ message: 'Invalid quote request status' }),
    })
    .optional(),
  page: z.coerce
    .number({ invalid_type_error: 'Page must be a positive integer' })
    .int('Page must be a positive integer')
    .min(1, 'Page must be at least 1')
    .default(1),
  limit: z.coerce
    .number({ invalid_type_error: 'Limit must be an integer' })
    .int('Limit must be an integer')
    .min(1, 'Limit must be at least 1')
    .max(50, 'Limit must be at most 50')
    .default(10),
});

/**
 * Params :id cho các route /quotes/:id...
 */
export const quoteIdParamsSchema = z.object({
  id: positiveIntId('Quote request ID'),
});

/**
 * Params :id và :bidId cho #37 PATCH /quotes/:id/bids/:bidId/status.
 */
export const quoteBidParamsSchema = z.object({
  id: positiveIntId('Quote request ID'),
  bidId: positiveIntId('Bid ID'),
});

/**
 * #32 POST /quotes — Buyer tạo đơn báo giá nháp.
 */
export const createQuoteBodySchema = z
  .object({
    title: z
      .string({ required_error: 'Title is required' })
      .trim()
      .min(2, 'Title must be between 2 and 120 characters')
      .max(120, 'Title must be between 2 and 120 characters'),
    description: z
      .string({ required_error: 'Description is required' })
      .trim()
      .min(1, 'Description cannot be empty')
      .max(5000, 'Description must be at most 5000 characters'),
    categoryId: strictPositiveInt('Category ID').nullish(),
    totalQuantity: z
      .number({
        required_error: 'Total quantity is required',
        invalid_type_error: 'Total quantity must be a positive integer',
      })
      .int('Total quantity must be a positive integer')
      .min(1, 'Total quantity must be at least 1')
      .max(MAX_QUANTITY, 'Total quantity must be at most 1,000,000'),
    targetBudget: z
      .number({ invalid_type_error: 'Target budget must be a valid number' })
      .finite('Target budget must be a valid number')
      .positive('Target budget must be greater than 0')
      .max(MAX_TARGET_BUDGET_VND, 'Target budget must be at most 1,000,000,000,000 VND')
      .nullish(),
    deliveryDeadline: futureDeliveryDeadlineSchema,
  })
  .strict();

/**
 * #33 PUT /quotes/:id — Buyer sửa đơn nháp (ít nhất 1 trường).
 */
export const updateQuoteBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Title must be between 2 and 120 characters')
      .max(120, 'Title must be between 2 and 120 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .min(1, 'Description cannot be empty')
      .max(5000, 'Description must be at most 5000 characters')
      .optional(),
    categoryId: strictPositiveInt('Category ID').nullish(),
    totalQuantity: z
      .number({ invalid_type_error: 'Total quantity must be a positive integer' })
      .int('Total quantity must be a positive integer')
      .min(1, 'Total quantity must be at least 1')
      .max(MAX_QUANTITY, 'Total quantity must be at most 1,000,000')
      .optional(),
    targetBudget: z
      .number({ invalid_type_error: 'Target budget must be a valid number' })
      .finite('Target budget must be a valid number')
      .positive('Target budget must be greater than 0')
      .max(MAX_TARGET_BUDGET_VND, 'Target budget must be at most 1,000,000,000,000 VND')
      .nullish(),
    deliveryDeadline: futureDeliveryDeadlineSchema.optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'At least one field is required for update',
  });

/**
 * #34 POST /quotes/:id/send — Buyer/Admin gửi mời hộ (cho phép body rỗng {}).
 */
export const sendQuoteBodySchema = z
  .object({
    artisanIds: z
      .array(strictPositiveInt('Artisan ID'))
      .min(1, 'Artisan IDs must contain at least 1 artisan')
      .max(50, 'At most 50 artisans can be invited at once')
      .optional(),
  })
  .strict();

/**
 * #35 POST /quotes/:id/bids — Nghệ nhân gửi hoặc sửa chào giá.
 */
export const upsertBidBodySchema = z
  .object({
    unitPrice: z
      .number({
        required_error: 'Unit price is required',
        invalid_type_error: 'Unit price must be an integer in VND',
      })
      .int('Unit price must be an integer in VND')
      .min(1, 'Unit price must be greater than 0')
      .max(MAX_UNIT_PRICE_VND, 'Unit price must be at most 2,000,000,000 VND'),
    offeredQuantity: z
      .number({
        required_error: 'Offered quantity is required',
        invalid_type_error: 'Offered quantity must be a positive integer',
      })
      .int('Offered quantity must be a positive integer')
      .min(1, 'Offered quantity must be at least 1')
      .max(MAX_QUANTITY, 'Offered quantity must be at most 1,000,000'),
    estimatedCompletionDate: z.coerce
      .date({
        required_error: 'Estimated completion date is required',
        invalid_type_error: 'Invalid estimated completion date',
      })
      .refine((date) => date.getTime() >= getStartOfTodayVietnam().getTime(), {
        message: 'Estimated completion date cannot be before today',
      }),
    note: z.string().trim().max(5000, 'Note must be at most 5000 characters').nullish(),
  })
  .strict();

const allocationItemSchema = z
  .object({
    bidId: strictPositiveInt('Bid ID'),
    acceptedQuantity: z
      .number({
        required_error: 'Accepted quantity is required',
        invalid_type_error: 'Accepted quantity must be a positive integer',
      })
      .int('Accepted quantity must be a positive integer')
      .min(1, 'Accepted quantity must be at least 1')
      .max(MAX_QUANTITY, 'Accepted quantity must be at most 1,000,000'),
  })
  .strict();

/**
 * #36 POST /quotes/:id/accept — Buyer/Admin chốt phân bổ (chặn trùng bidId).
 */
export const acceptQuoteBodySchema = z
  .object({
    version: versionSchema,
    allocations: z
      .array(allocationItemSchema, { required_error: 'Allocations list is required' })
      .min(1, 'At least one bid must be selected for allocation')
      .max(50, 'At most 50 bids can be allocated at once')
      .refine((list) => new Set(list.map((a) => a.bidId)).size === list.length, {
        message: 'Allocations must not contain duplicate bids',
      }),
  })
  .strict();

/**
 * #37 PATCH /quotes/:id/bids/:bidId/status — Nghệ nhân cập nhật tiến độ sản xuất.
 */
export const updateBidStatusBodySchema = z
  .object({
    status: z.enum([BID_STATUS.IN_PRODUCTION, BID_STATUS.DELIVERED], {
      errorMap: () => ({
        message: 'Status must be IN_PRODUCTION or DELIVERED',
      }),
    }),
  })
  .strict();

/**
 * #38 PATCH /quotes/:id/cancel — Buyer/Admin huỷ đơn (yêu cầu version).
 */
export const cancelQuoteBodySchema = z
  .object({
    version: versionSchema,
  })
  .strict();

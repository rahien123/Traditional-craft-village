import { QUOTE_STATUS, BID_STATUS } from '../../common/constants/quote-status.js';
import { USER_STATUS } from '../../common/constants/roles.js';
import { BadRequestError } from '../../common/errors/AppError.js';

/**
 * Bảng chuyển trạng thái hợp lệ cho QuoteRequest (Single Source of Truth theo docs/02).
 */
export const QUOTE_TRANSITIONS = Object.freeze({
  [QUOTE_STATUS.DRAFT]: Object.freeze([QUOTE_STATUS.SENT_TO_ARTISANS, QUOTE_STATUS.CANCELLED]),
  [QUOTE_STATUS.SENT_TO_ARTISANS]: Object.freeze([
    QUOTE_STATUS.ARTISANS_BIDDING,
    QUOTE_STATUS.CANCELLED,
  ]),
  [QUOTE_STATUS.ARTISANS_BIDDING]: Object.freeze([
    QUOTE_STATUS.BUYER_ACCEPTED,
    QUOTE_STATUS.CANCELLED,
  ]),
  [QUOTE_STATUS.BUYER_ACCEPTED]: Object.freeze([
    QUOTE_STATUS.IN_PRODUCTION,
    QUOTE_STATUS.CANCELLED,
  ]),
  [QUOTE_STATUS.IN_PRODUCTION]: Object.freeze([QUOTE_STATUS.DELIVERED]),
  [QUOTE_STATUS.DELIVERED]: Object.freeze([]),
  [QUOTE_STATUS.CANCELLED]: Object.freeze([]),
});

/**
 * Bảng chuyển trạng thái hợp lệ cho QuoteBid (Single Source of Truth theo docs/02).
 */
export const BID_TRANSITIONS = Object.freeze({
  [BID_STATUS.SUBMITTED]: Object.freeze([
    BID_STATUS.ACCEPTED,
    BID_STATUS.REJECTED,
    BID_STATUS.CANCELLED,
  ]),
  [BID_STATUS.ACCEPTED]: Object.freeze([BID_STATUS.IN_PRODUCTION, BID_STATUS.CANCELLED]),
  [BID_STATUS.IN_PRODUCTION]: Object.freeze([BID_STATUS.DELIVERED]),
  [BID_STATUS.REJECTED]: Object.freeze([]),
  [BID_STATUS.DELIVERED]: Object.freeze([]),
  [BID_STATUS.CANCELLED]: Object.freeze([]),
});

/**
 * Kiểm tra chuyển trạng thái của đơn báo giá (QuoteRequest).
 * Ném BadRequestError (400) nếu vi phạm State Machine (BR-11).
 * @param {string} from
 * @param {string} to
 */
export function assertQuoteTransition(from, to) {
  const allowed = QUOTE_TRANSITIONS[from];
  if (!allowed || !allowed.includes(to)) {
    throw new BadRequestError(`Cannot transition from ${from} to ${to}`);
  }
}

/**
 * Kiểm tra chuyển trạng thái của chào giá (QuoteBid).
 * Ném BadRequestError (400) nếu vi phạm State Machine (BR-11).
 * @param {string} from
 * @param {string} to
 */
export function assertBidTransition(from, to) {
  const allowed = BID_TRANSITIONS[from];
  if (!allowed || !allowed.includes(to)) {
    throw new BadRequestError(`Cannot transition from ${from} to ${to}`);
  }
}

/**
 * Kiểm tra tính hợp lệ của bảng phân bổ khi Buyer/Admin chốt đơn (BR-09, BR-10).
 * - Phải có ít nhất 1 phân bổ, không trùng bidId.
 * - Mọi bidId được chọn phải tồn tại trong danh sách bid SUBMITTED của đơn.
 * - Mọi hộ được chọn phải có tài khoản đang ACTIVE.
 * - 1 <= acceptedQuantity <= offeredQuantity với từng hộ.
 * - Tổng acceptedQuantity <= totalQuantity (cho phép chốt một phần).
 *
 * @param {{
 *   allocations: Array<{ bidId: number, acceptedQuantity: number }>,
 *   bids: Array<{
 *     id: number,
 *     offeredQuantity: number,
 *     status: string,
 *     artisan: { shopName: string, user?: { status: string } }
 *   }>,
 *   totalQuantity: number
 * }} params
 * @returns {{ totalAllocated: number }}
 */
export function validateAllocations({ allocations, bids, totalQuantity }) {
  if (!Array.isArray(allocations) || allocations.length === 0) {
    throw new BadRequestError('At least one bid must be selected to accept the quote');
  }

  const seenBidIds = new Set();
  for (const item of allocations) {
    if (seenBidIds.has(item.bidId)) {
      throw new BadRequestError('Allocations must not contain duplicate bids');
    }
    seenBidIds.add(item.bidId);
  }

  const bidById = new Map((bids || []).map((bid) => [bid.id, bid]));
  let totalAllocated = 0;

  for (const item of allocations) {
    const bid = bidById.get(item.bidId);
    if (!bid || bid.status !== BID_STATUS.SUBMITTED) {
      throw new BadRequestError('Selected bid is invalid or no longer in SUBMITTED status');
    }

    const shopName = bid.artisan?.shopName || `#${bid.id}`;
    if (bid.artisan?.user?.status !== USER_STATUS.ACTIVE) {
      throw new BadRequestError(`Artisan ${shopName} is no longer active`);
    }

    if (!Number.isInteger(item.acceptedQuantity) || item.acceptedQuantity < 1) {
      throw new BadRequestError('Allocated quantity must be a positive integer');
    }

    if (item.acceptedQuantity > bid.offeredQuantity) {
      throw new BadRequestError(`Accepted quantity for ${shopName} exceeds offered quantity`);
    }

    totalAllocated += item.acceptedQuantity;
  }

  if (totalAllocated > totalQuantity) {
    throw new BadRequestError('Total allocated quantity exceeds requested quantity');
  }

  return { totalAllocated };
}

import { ROLES } from '../../common/constants/roles.js';
import { BID_STATUS } from '../../common/constants/quote-status.js';

const ALLOCATED_BID_STATUSES = new Set([
  BID_STATUS.ACCEPTED,
  BID_STATUS.IN_PRODUCTION,
  BID_STATUS.DELIVERED,
]);

/**
 * Chuẩn hoá hình dạng một chào giá (Bid) theo docs/06.
 * @param {object} bid
 */
export function toBid(bid) {
  return {
    id: bid.id,
    artisanId: bid.artisanId,
    artisan: {
      shopName: bid.artisan.shopName,
      slug: bid.artisan.slug,
    },
    unitPrice: bid.unitPrice,
    offeredQuantity: bid.offeredQuantity,
    acceptedQuantity: bid.acceptedQuantity ?? null,
    estimatedCompletionDate: bid.estimatedCompletionDate,
    note: bid.note ?? null,
    status: bid.status,
    createdAt: bid.createdAt,
    updatedAt: bid.updatedAt,
  };
}

/**
 * Dựng dữ liệu cho một phần tử trong danh sách GET /quotes theo đúng vai trò người xem (BR-08).
 * - Buyer: không có `buyer`, `bidCount` là tổng bid của đơn.
 * - Artisan: có `buyer`, `bidCount` chỉ là 0 hoặc 1 (bid của chính mình), kèm `myBidStatus`.
 * - Admin: có `buyer`, `bidCount` là tổng bid của đơn.
 *
 * @param {object} quote
 * @param {{ id: number, role: string, artisanId?: number }} viewer
 */
export function toQuoteListItem(quote, viewer) {
  const isArtisan = viewer.role === ROLES.ARTISAN;
  const isAdmin = viewer.role === ROLES.ADMIN;

  const item = {
    id: quote.id,
    title: quote.title,
    status: quote.status,
    totalQuantity: quote.totalQuantity,
    deliveryDeadline: quote.deliveryDeadline,
    version: quote.version,
    createdAt: quote.createdAt,
    category: quote.category ? { id: quote.category.id, name: quote.category.name } : null,
  };

  if (isAdmin || isArtisan) {
    item.buyer = quote.buyer ? { id: quote.buyer.id, fullName: quote.buyer.fullName } : null;
  }

  if (isArtisan) {
    const bids = Array.isArray(quote.bids) ? quote.bids : [];
    const myBid = bids.find((b) => b.artisanId === viewer.artisanId) ?? null;
    item.bidCount = myBid ? 1 : 0;
    item.myBidStatus = myBid ? myBid.status : null;
  } else {
    item.bidCount = quote._count?.bids ?? (Array.isArray(quote.bids) ? quote.bids.length : 0);
  }

  return item;
}

/**
 * Dựng chi tiết đơn báo giá (QuoteDetail) — NƠI DUY NHẤT lọc chào giá kín (BR-08).
 * - Artisan chỉ nhận bid của chính mình + `myBidStatus`, KHÔNG nhận `invitedCount`/`allocatedQuantity`.
 * - Buyer/Admin nhận toàn bộ `bids`, `invitedCount`, và `allocatedQuantity` (tính động từ bid đã chốt).
 *
 * @param {object} quote
 * @param {{ id: number, role: string, artisanId?: number }} viewer
 */
export function toQuoteDetail(quote, viewer) {
  const isArtisan = viewer.role === ROLES.ARTISAN;
  const isAdmin = viewer.role === ROLES.ADMIN;
  const allBids = Array.isArray(quote.bids) ? quote.bids : [];

  const detail = {
    id: quote.id,
    title: quote.title,
    description: quote.description,
    status: quote.status,
    totalQuantity: quote.totalQuantity,
    targetBudget: quote.targetBudget ?? null,
    deliveryDeadline: quote.deliveryDeadline,
    version: quote.version,
    createdAt: quote.createdAt,
    category: quote.category ? { id: quote.category.id, name: quote.category.name } : null,
  };

  if (isAdmin || isArtisan) {
    detail.buyer = quote.buyer ? { id: quote.buyer.id, fullName: quote.buyer.fullName } : null;
  }

  if (isArtisan) {
    const myBids = allBids.filter((b) => b.artisanId === viewer.artisanId);
    detail.myBidStatus = myBids[0]?.status ?? null;
    detail.bids = myBids.map(toBid);
  } else {
    detail.invitedCount =
      quote._count?.invitations ??
      (Array.isArray(quote.invitations) ? quote.invitations.length : 0);
    detail.allocatedQuantity = allBids.reduce((sum, bid) => {
      if (ALLOCATED_BID_STATUSES.has(bid.status) && typeof bid.acceptedQuantity === 'number') {
        return sum + bid.acceptedQuantity;
      }
      return sum;
    }, 0);
    detail.bids = allBids.map(toBid);
  }

  return detail;
}

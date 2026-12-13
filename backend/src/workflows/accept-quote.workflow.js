import prisma from '../infrastructure/database/prisma.client.js';
import { ROLES } from '../common/constants/roles.js';
import { QUOTE_STATUS, BID_STATUS } from '../common/constants/quote-status.js';
import { ConflictError, NotFoundError } from '../common/errors/AppError.js';
import { assertOwner } from '../common/utils/ownership.util.js';
import {
  assertQuoteTransition,
  assertBidTransition,
  validateAllocations,
} from '../modules/quotes/quote-state-machine.js';
import { toQuoteDetail } from '../modules/quotes/quote.presenter.js';
import { QUOTE_DETAIL_INCLUDE } from '../modules/quotes/quotes.service.js';

/**
 * #36 POST /quotes/:id/accept
 * Buyer (owner) or Admin accepts and allocates a quote request to one or more artisans.
 * Follows "lock root first (with version & status), read/validate bids inside transaction after"
 * using tx exclusively so any validation error rolls back the lock.
 *
 * @param {{ id: number, role: string }} user
 * @param {number} quoteId
 * @param {{ version: number, allocations: Array<{ bidId: number, acceptedQuantity: number }> }} input
 */
export async function acceptQuote(user, quoteId, { version, allocations }) {
  const quote = await prisma.quoteRequest.findUnique({
    where: { id: quoteId },
    select: {
      id: true,
      buyerId: true,
      status: true,
      totalQuantity: true,
    },
  });

  if (!quote) {
    throw new NotFoundError();
  }

  if (user.role === ROLES.BUYER) {
    assertOwner(quote.buyerId === user.id);
  }

  assertQuoteTransition(quote.status, QUOTE_STATUS.BUYER_ACCEPTED);

  const updated = await prisma.$transaction(async (tx) => {
    // 1. Lock root QuoteRequest first with optimistic version and expected status
    const locked = await tx.quoteRequest.updateMany({
      where: {
        id: quoteId,
        version,
        status: QUOTE_STATUS.ARTISANS_BIDDING,
      },
      data: {
        status: QUOTE_STATUS.BUYER_ACCEPTED,
        version: { increment: 1 },
      },
    });

    if (locked.count === 0) {
      throw new ConflictError('Quote request was updated elsewhere, please reload');
    }

    // 2. Read selected SUBMITTED bids AFTER holding the row lock and validate allocations
    const ids = allocations.map((a) => a.bidId);
    const bids = await tx.quoteBid.findMany({
      where: {
        id: { in: ids },
        quoteRequestId: quoteId,
        status: BID_STATUS.SUBMITTED,
      },
      include: {
        artisan: {
          select: {
            id: true,
            shopName: true,
            user: { select: { status: true } },
          },
        },
      },
    });

    validateAllocations({
      allocations,
      bids,
      totalQuantity: quote.totalQuantity,
    });

    // 3. Apply bid transitions: selected -> ACCEPTED, remaining SUBMITTED -> REJECTED
    assertBidTransition(BID_STATUS.SUBMITTED, BID_STATUS.ACCEPTED);
    assertBidTransition(BID_STATUS.SUBMITTED, BID_STATUS.REJECTED);

    for (const allocation of allocations) {
      await tx.quoteBid.update({
        where: { id: allocation.bidId },
        data: {
          status: BID_STATUS.ACCEPTED,
          acceptedQuantity: allocation.acceptedQuantity,
        },
      });
    }

    await tx.quoteBid.updateMany({
      where: {
        quoteRequestId: quoteId,
        status: BID_STATUS.SUBMITTED,
        id: { notIn: ids },
      },
      data: {
        status: BID_STATUS.REJECTED,
      },
    });

    // 4. Reload full detail for presenter
    return tx.quoteRequest.findUnique({
      where: { id: quoteId },
      include: QUOTE_DETAIL_INCLUDE,
    });
  });

  return toQuoteDetail(updated, user);
}

import prisma from '../infrastructure/database/prisma.client.js';
import { ROLES, USER_STATUS } from '../common/constants/roles.js';
import { QUOTE_STATUS } from '../common/constants/quote-status.js';
import { BadRequestError, ConflictError, NotFoundError } from '../common/errors/AppError.js';
import { assertOwner } from '../common/utils/ownership.util.js';
import { assertQuoteTransition } from '../modules/quotes/quote-state-machine.js';
import { toQuoteDetail } from '../modules/quotes/quote.presenter.js';
import { QUOTE_DETAIL_INCLUDE } from '../modules/quotes/quotes.service.js';

/**
 * #34 POST /quotes/:id/send
 * Buyer (owner) or Admin sends a DRAFT quote request to eligible ACTIVE artisans.
 * Follows "lock root first, read/write inside transaction after" using tx exclusively.
 *
 * @param {{ id: number, role: string }} user
 * @param {number} quoteId
 * @param {{ artisanIds?: number[] }} [options]
 */
export async function sendQuote(user, quoteId, { artisanIds } = {}) {
  const quote = await prisma.quoteRequest.findUnique({
    where: { id: quoteId },
    select: {
      id: true,
      buyerId: true,
      categoryId: true,
      status: true,
      deliveryDeadline: true,
    },
  });

  if (!quote) {
    throw new NotFoundError();
  }

  if (user.role === ROLES.BUYER) {
    assertOwner(quote.buyerId === user.id);
  }

  assertQuoteTransition(quote.status, QUOTE_STATUS.SENT_TO_ARTISANS);

  if (quote.deliveryDeadline.getTime() <= Date.now()) {
    throw new BadRequestError('Delivery deadline must be in the future');
  }

  const updated = await prisma.$transaction(async (tx) => {
    // 1. Lock root quote request first and bump version
    const locked = await tx.quoteRequest.updateMany({
      where: {
        id: quoteId,
        status: QUOTE_STATUS.DRAFT,
      },
      data: {
        status: QUOTE_STATUS.SENT_TO_ARTISANS,
        version: { increment: 1 },
      },
    });

    if (locked.count === 0) {
      throw new ConflictError('Quote request was updated elsewhere, please reload');
    }

    // 2. Find eligible ACTIVE artisans via tx
    let artisans = [];

    if (Array.isArray(artisanIds) && artisanIds.length > 0) {
      const uniqueIds = [...new Set(artisanIds)];
      artisans = await tx.artisanProfile.findMany({
        where: {
          id: { in: uniqueIds },
          user: { status: USER_STATUS.ACTIVE },
        },
        select: { id: true },
      });
    } else {
      if (quote.categoryId !== null) {
        artisans = await tx.artisanProfile.findMany({
          where: {
            user: { status: USER_STATUS.ACTIVE },
            products: {
              some: {
                categoryId: quote.categoryId,
                isActive: true,
              },
            },
          },
          select: { id: true },
        });
      }

      if (artisans.length === 0) {
        artisans = await tx.artisanProfile.findMany({
          where: {
            user: { status: USER_STATUS.ACTIVE },
          },
          select: { id: true },
        });
      }
    }

    if (artisans.length === 0) {
      throw new BadRequestError('No eligible active artisans found to invite');
    }

    // 3. Create invitations inside transaction
    await tx.quoteInvitation.createMany({
      data: artisans.map((artisan) => ({
        quoteRequestId: quoteId,
        artisanId: artisan.id,
      })),
      skipDuplicates: true,
    });

    // 4. Reload full detail for presenter
    return tx.quoteRequest.findUnique({
      where: { id: quoteId },
      include: QUOTE_DETAIL_INCLUDE,
    });
  });

  return toQuoteDetail(updated, user);
}

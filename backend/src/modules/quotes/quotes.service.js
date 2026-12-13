import prisma from '../../infrastructure/database/prisma.client.js';
import { ROLES } from '../../common/constants/roles.js';
import { QUOTE_STATUS, BID_STATUS } from '../../common/constants/quote-status.js';
import { BadRequestError, ConflictError, NotFoundError } from '../../common/errors/AppError.js';
import { assertOwner } from '../../common/utils/ownership.util.js';
import { assertQuoteTransition, assertBidTransition } from './quote-state-machine.js';
import { toQuoteListItem, toQuoteDetail, toBid } from './quote.presenter.js';

export const QUOTE_DETAIL_INCLUDE = {
  category: { select: { id: true, name: true } },
  buyer: { select: { id: true, fullName: true } },
  bids: {
    include: {
      artisan: { select: { shopName: true, slug: true } },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
  _count: { select: { invitations: true } },
};

/**
 * Verify that categoryId exists in the database; throws 400 if missing.
 * @param {number} categoryId
 */
async function ensureCategoryExists(categoryId) {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });
  if (!category) {
    throw new BadRequestError('Referenced category does not exist');
  }
}

/**
 * #30 GET /quotes
 * Scope quote list by viewer role:
 * - BUYER: own quotes
 * - ARTISAN: invited quotes (naturally excludes DRAFT)
 * - ADMIN: all quotes
 * @param {{ id: number, role: string, artisanId?: number }} user
 * @param {{ status?: string, page: number, limit: number }} filters
 */
export async function listQuotes(user, { status, page, limit }) {
  const where = {};

  if (user.role === ROLES.BUYER) {
    where.buyerId = user.id;
  } else if (user.role === ROLES.ARTISAN) {
    assertOwner(Boolean(user.artisanId));
    where.invitations = { some: { artisanId: user.artisanId } };
  }

  if (status) {
    where.status = status;
  }

  const select = {
    id: true,
    title: true,
    status: true,
    totalQuantity: true,
    deliveryDeadline: true,
    version: true,
    createdAt: true,
    category: { select: { id: true, name: true } },
    buyer: { select: { id: true, fullName: true } },
  };

  if (user.role === ROLES.ARTISAN) {
    select.bids = {
      where: { artisanId: user.artisanId },
      select: { artisanId: true, status: true },
    };
  } else {
    select._count = { select: { bids: true } };
  }

  const skip = (page - 1) * limit;

  const [quotes, total] = await Promise.all([
    prisma.quoteRequest.findMany({
      where,
      select,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.quoteRequest.count({ where }),
  ]);

  return {
    items: quotes.map((quote) => toQuoteListItem(quote, user)),
    meta: { page, limit, total },
  };
}

/**
 * #31 GET /quotes/:id
 * Return quote detail scoped by role (returns 404 if not owner / not invited).
 * Blind bidding is enforced exclusively inside quote.presenter.js.
 * @param {{ id: number, role: string, artisanId?: number }} user
 * @param {number} quoteId
 */
export async function getQuoteDetail(user, quoteId) {
  if (user.role === ROLES.ARTISAN) {
    assertOwner(Boolean(user.artisanId));
  }

  const include = {
    ...QUOTE_DETAIL_INCLUDE,
    ...(user.role === ROLES.ARTISAN
      ? {
          invitations: {
            where: { artisanId: user.artisanId },
            select: { id: true },
          },
        }
      : {}),
  };

  const quote = await prisma.quoteRequest.findUnique({
    where: { id: quoteId },
    include,
  });

  if (!quote) {
    throw new NotFoundError();
  }

  if (user.role === ROLES.BUYER) {
    assertOwner(quote.buyerId === user.id);
  } else if (user.role === ROLES.ARTISAN) {
    assertOwner(Array.isArray(quote.invitations) && quote.invitations.length > 0);
  }

  return toQuoteDetail(quote, user);
}

/**
 * #32 POST /quotes
 * Buyer creates a new quote request in DRAFT status (version = 0).
 * @param {{ id: number, role: string }} user
 * @param {object} input
 */
export async function createQuote(user, input) {
  if (input.categoryId !== undefined && input.categoryId !== null) {
    await ensureCategoryExists(input.categoryId);
  }

  const created = await prisma.quoteRequest.create({
    data: {
      buyerId: user.id,
      categoryId: input.categoryId ?? null,
      title: input.title,
      description: input.description,
      totalQuantity: input.totalQuantity,
      targetBudget: input.targetBudget ?? null,
      deliveryDeadline: input.deliveryDeadline,
      status: QUOTE_STATUS.DRAFT,
      version: 0,
    },
    include: QUOTE_DETAIL_INCLUDE,
  });

  return toQuoteDetail(created, user);
}

/**
 * #33 PUT /quotes/:id
 * Buyer updates own DRAFT quote request, locking with updateMany (status = DRAFT) + version++.
 * @param {{ id: number, role: string }} user
 * @param {number} quoteId
 * @param {object} input
 */
export async function updateQuote(user, quoteId, input) {
  const existing = await prisma.quoteRequest.findUnique({
    where: { id: quoteId },
    select: { id: true, buyerId: true, status: true },
  });

  assertOwner(Boolean(existing) && existing.buyerId === user.id);

  if (existing.status !== QUOTE_STATUS.DRAFT) {
    throw new BadRequestError('Only DRAFT quote requests can be updated');
  }

  if (input.categoryId !== undefined && input.categoryId !== null) {
    await ensureCategoryExists(input.categoryId);
  }

  const data = {
    version: { increment: 1 },
  };
  const allowedFields = [
    'title',
    'description',
    'categoryId',
    'totalQuantity',
    'targetBudget',
    'deliveryDeadline',
  ];

  for (const field of allowedFields) {
    if (input[field] !== undefined) {
      data[field] = input[field];
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const locked = await tx.quoteRequest.updateMany({
      where: {
        id: quoteId,
        buyerId: user.id,
        status: QUOTE_STATUS.DRAFT,
      },
      data,
    });

    if (locked.count === 0) {
      throw new ConflictError('Quote request was updated elsewhere, please reload');
    }

    return tx.quoteRequest.findUnique({
      where: { id: quoteId },
      include: QUOTE_DETAIL_INCLUDE,
    });
  });

  return toQuoteDetail(updated, user);
}

/**
 * #35 POST /quotes/:id/bids
 * Invited artisan submits a new bid (201) or updates own SUBMITTED bid (200).
 * Locks parent QuoteRequest first and increments version; first bid transitions
 * SENT_TO_ARTISANS -> ARTISANS_BIDDING.
 *
 * @param {{ id: number, role: string, artisanId?: number }} user
 * @param {number} quoteId
 * @param {{ unitPrice: number, offeredQuantity: number, estimatedCompletionDate: Date, note?: string | null }} input
 */
export async function upsertBid(user, quoteId, input) {
  assertOwner(Boolean(user.artisanId));

  const invitation = await prisma.quoteInvitation.findUnique({
    where: {
      quoteRequestId_artisanId: {
        quoteRequestId: quoteId,
        artisanId: user.artisanId,
      },
    },
    include: {
      quoteRequest: {
        select: { status: true },
      },
    },
  });

  assertOwner(Boolean(invitation));

  const biddableStatuses = [QUOTE_STATUS.SENT_TO_ARTISANS, QUOTE_STATUS.ARTISANS_BIDDING];
  if (!biddableStatuses.includes(invitation.quoteRequest.status)) {
    throw new BadRequestError('Quote request is not accepting bids');
  }

  if (invitation.quoteRequest.status === QUOTE_STATUS.SENT_TO_ARTISANS) {
    assertQuoteTransition(QUOTE_STATUS.SENT_TO_ARTISANS, QUOTE_STATUS.ARTISANS_BIDDING);
  }

  return prisma.$transaction(async (tx) => {
    // 1. Lock parent QuoteRequest and increment version
    const locked = await tx.quoteRequest.updateMany({
      where: {
        id: quoteId,
        status: { in: biddableStatuses },
      },
      data: {
        version: { increment: 1 },
      },
    });

    if (locked.count === 0) {
      throw new ConflictError('Quote request was updated elsewhere, please reload');
    }

    // 2. Ensure existing bid (if any) is still SUBMITTED
    const key = {
      quoteRequestId_artisanId: {
        quoteRequestId: quoteId,
        artisanId: user.artisanId,
      },
    };
    const existing = await tx.quoteBid.findUnique({
      where: key,
      select: { id: true, status: true },
    });

    if (existing && existing.status !== BID_STATUS.SUBMITTED) {
      throw new ConflictError('This bid can no longer be modified');
    }

    const isCreate = !existing;
    const bidData = {
      unitPrice: input.unitPrice,
      offeredQuantity: input.offeredQuantity,
      estimatedCompletionDate: input.estimatedCompletionDate,
      note: input.note ?? null,
    };

    // 3. Create or update bid
    const bid = await tx.quoteBid.upsert({
      where: key,
      create: {
        quoteRequestId: quoteId,
        artisanId: user.artisanId,
        status: BID_STATUS.SUBMITTED,
        ...bidData,
      },
      update: bidData,
      include: {
        artisan: { select: { shopName: true, slug: true } },
      },
    });

    // 4. First bid moves quote from SENT_TO_ARTISANS to ARTISANS_BIDDING
    await tx.quoteRequest.updateMany({
      where: {
        id: quoteId,
        status: QUOTE_STATUS.SENT_TO_ARTISANS,
      },
      data: {
        status: QUOTE_STATUS.ARTISANS_BIDDING,
      },
    });

    return { bid: toBid(bid), isCreate };
  });
}

/**
 * #37 PATCH /quotes/:id/bids/:bidId/status
 * Bid owner updates production progress (ACCEPTED -> IN_PRODUCTION -> DELIVERED)
 * and synchronizes parent QuoteRequest status inside the same transaction.
 *
 * @param {{ id: number, role: string, artisanId?: number }} user
 * @param {number} quoteId
 * @param {number} bidId
 * @param {string} nextStatus
 */
export async function updateBidStatus(user, quoteId, bidId, nextStatus) {
  assertOwner(Boolean(user.artisanId));

  const bid = await prisma.quoteBid.findFirst({
    where: {
      id: bidId,
      quoteRequestId: quoteId,
      artisanId: user.artisanId,
    },
    include: {
      quoteRequest: {
        select: { status: true },
      },
    },
  });

  assertOwner(Boolean(bid));
  assertBidTransition(bid.status, nextStatus);

  const activeStatuses = [QUOTE_STATUS.BUYER_ACCEPTED, QUOTE_STATUS.IN_PRODUCTION];
  if (!activeStatuses.includes(bid.quoteRequest.status)) {
    throw new BadRequestError('Quote request is not in an active production state');
  }

  const updated = await prisma.$transaction(async (tx) => {
    // 1. Lock parent QuoteRequest and increment version
    const locked = await tx.quoteRequest.updateMany({
      where: {
        id: quoteId,
        status: { in: activeStatuses },
      },
      data: {
        version: { increment: 1 },
      },
    });

    if (locked.count === 0) {
      throw new ConflictError('Quote request was updated elsewhere, please reload');
    }

    // 2. Conditional bid update
    const bidUpdated = await tx.quoteBid.updateMany({
      where: {
        id: bidId,
        quoteRequestId: quoteId,
        artisanId: user.artisanId,
        status: bid.status,
      },
      data: {
        status: nextStatus,
      },
    });

    if (bidUpdated.count === 0) {
      throw new ConflictError('Bid was updated elsewhere, please reload');
    }

    // 3. Synchronize parent QuoteRequest status
    if (nextStatus === BID_STATUS.IN_PRODUCTION) {
      assertQuoteTransition(QUOTE_STATUS.BUYER_ACCEPTED, QUOTE_STATUS.IN_PRODUCTION);
      await tx.quoteRequest.updateMany({
        where: {
          id: quoteId,
          status: QUOTE_STATUS.BUYER_ACCEPTED,
        },
        data: {
          status: QUOTE_STATUS.IN_PRODUCTION,
        },
      });
    } else if (nextStatus === BID_STATUS.DELIVERED) {
      const selectedBids = await tx.quoteBid.findMany({
        where: {
          quoteRequestId: quoteId,
          status: {
            in: [BID_STATUS.ACCEPTED, BID_STATUS.IN_PRODUCTION, BID_STATUS.DELIVERED],
          },
        },
        select: { status: true },
      });

      if (
        selectedBids.length > 0 &&
        selectedBids.every((item) => item.status === BID_STATUS.DELIVERED)
      ) {
        assertQuoteTransition(QUOTE_STATUS.IN_PRODUCTION, QUOTE_STATUS.DELIVERED);
        await tx.quoteRequest.updateMany({
          where: {
            id: quoteId,
            status: QUOTE_STATUS.IN_PRODUCTION,
          },
          data: {
            status: QUOTE_STATUS.DELIVERED,
          },
        });
      }
    }

    // 4. Reload full detail for presenter
    return tx.quoteRequest.findUnique({
      where: { id: quoteId },
      include: QUOTE_DETAIL_INCLUDE,
    });
  });

  return toQuoteDetail(updated, user);
}

/**
 * #38 PATCH /quotes/:id/cancel
 * Buyer (owner) or Admin cancels a quote request before IN_PRODUCTION.
 * Transitions SUBMITTED/ACCEPTED bids to CANCELLED while preserving REJECTED bids (BR-12).
 *
 * @param {{ id: number, role: string }} user
 * @param {number} quoteId
 * @param {{ version: number }} input
 */
export async function cancelQuote(user, quoteId, { version }) {
  const quote = await prisma.quoteRequest.findUnique({
    where: { id: quoteId },
    select: { id: true, buyerId: true, status: true },
  });

  if (!quote) {
    throw new NotFoundError();
  }

  if (user.role === ROLES.BUYER) {
    assertOwner(quote.buyerId === user.id);
  }

  assertQuoteTransition(quote.status, QUOTE_STATUS.CANCELLED);

  const cancellableStatuses = [
    QUOTE_STATUS.DRAFT,
    QUOTE_STATUS.SENT_TO_ARTISANS,
    QUOTE_STATUS.ARTISANS_BIDDING,
    QUOTE_STATUS.BUYER_ACCEPTED,
  ];

  const updated = await prisma.$transaction(async (tx) => {
    const locked = await tx.quoteRequest.updateMany({
      where: {
        id: quoteId,
        version,
        status: { in: cancellableStatuses },
      },
      data: {
        status: QUOTE_STATUS.CANCELLED,
        version: { increment: 1 },
      },
    });

    if (locked.count === 0) {
      throw new ConflictError('Quote request was updated elsewhere, please reload');
    }

    assertBidTransition(BID_STATUS.SUBMITTED, BID_STATUS.CANCELLED);
    assertBidTransition(BID_STATUS.ACCEPTED, BID_STATUS.CANCELLED);

    await tx.quoteBid.updateMany({
      where: {
        quoteRequestId: quoteId,
        status: { in: [BID_STATUS.SUBMITTED, BID_STATUS.ACCEPTED] },
      },
      data: {
        status: BID_STATUS.CANCELLED,
      },
    });

    return tx.quoteRequest.findUnique({
      where: { id: quoteId },
      include: QUOTE_DETAIL_INCLUDE,
    });
  });

  return toQuoteDetail(updated, user);
}

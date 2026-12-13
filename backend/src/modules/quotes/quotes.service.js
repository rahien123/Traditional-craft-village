import prisma from '../../infrastructure/database/prisma.client.js';
import { ROLES } from '../../common/constants/roles.js';
import { QUOTE_STATUS } from '../../common/constants/quote-status.js';
import { BadRequestError, ConflictError, NotFoundError } from '../../common/errors/AppError.js';
import { assertOwner } from '../../common/utils/ownership.util.js';
import { toQuoteListItem, toQuoteDetail } from './quote.presenter.js';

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

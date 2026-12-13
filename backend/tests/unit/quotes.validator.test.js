import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { QUOTE_STATUS, BID_STATUS } from '../../src/common/constants/quote-status.js';
import {
  getStartOfTodayVietnam,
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
} from '../../src/modules/quotes/quotes.validator.js';

describe('Unit Test: quotes.validator.js', () => {
  it('computes start of today in Vietnam timezone (UTC+7) across UTC midnight boundaries', () => {
    const beforeVnMidnight = new Date('2026-12-13T16:59:59.000Z'); // 2026-12-13 23:59:59+07:00
    assert.strictEqual(
      getStartOfTodayVietnam(beforeVnMidnight).toISOString(),
      '2026-12-12T17:00:00.000Z'
    );

    const atVnMidnight = new Date('2026-12-13T17:00:00.000Z'); // 2026-12-14 00:00:00+07:00
    assert.strictEqual(
      getStartOfTodayVietnam(atVnMidnight).toISOString(),
      '2026-12-13T17:00:00.000Z'
    );
  });

  it('validates listQuotesQuerySchema with default limit=10 and route params', () => {
    assert.deepStrictEqual(listQuotesQuerySchema.parse({}), { page: 1, limit: 10 });
    assert.deepStrictEqual(
      listQuotesQuerySchema.parse({
        status: QUOTE_STATUS.ARTISANS_BIDDING,
        page: '2',
        limit: '25',
      }),
      { status: QUOTE_STATUS.ARTISANS_BIDDING, page: 2, limit: 25 }
    );
    assert.strictEqual(listQuotesQuerySchema.safeParse({ status: 'INVALID' }).success, false);
    assert.strictEqual(listQuotesQuerySchema.safeParse({ limit: '51' }).success, false);

    assert.deepStrictEqual(quoteIdParamsSchema.parse({ id: '12' }), { id: 12 });
    assert.strictEqual(quoteIdParamsSchema.safeParse({ id: '0' }).success, false);
    assert.deepStrictEqual(quoteBidParamsSchema.parse({ id: '12', bidId: '3' }), {
      id: 12,
      bidId: 3,
    });
    assert.strictEqual(quoteBidParamsSchema.safeParse({ id: '12', bidId: '-1' }).success, false);
  });

  it('validates createQuoteBodySchema (#32) including future deadline, bounds, and non-null description', () => {
    const future = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
    const past = new Date(Date.now() - 60 * 1000).toISOString();

    const valid = createQuoteBodySchema.safeParse({
      title: 'Đặt 5.000 cốc in logo',
      description: 'Cốc sứ trắng 300ml',
      categoryId: 2,
      totalQuantity: 5000,
      targetBudget: 250_000_000,
      deliveryDeadline: future,
    });
    assert.strictEqual(valid.success, true);

    assert.strictEqual(
      createQuoteBodySchema.safeParse({
        title: 'Đặt cốc',
        description: null,
        totalQuantity: 100,
        deliveryDeadline: future,
      }).success,
      false
    );

    assert.strictEqual(
      createQuoteBodySchema.safeParse({
        title: 'Đặt cốc',
        description: 'Mô tả hợp lệ',
        totalQuantity: 100,
        deliveryDeadline: past,
      }).success,
      false
    );

    assert.strictEqual(
      createQuoteBodySchema.safeParse({
        title: 'Đặt cốc',
        description: 'Mô tả hợp lệ',
        totalQuantity: 100,
        targetBudget: 1_000_000_000_001,
        deliveryDeadline: future,
      }).success,
      false
    );

    assert.strictEqual(
      createQuoteBodySchema.safeParse({
        title: 'Đặt cốc',
        description: 'Mô tả hợp lệ',
        totalQuantity: 100,
        deliveryDeadline: future,
        extraField: true,
      }).success,
      false
    );
  });

  it('validates updateQuoteBodySchema (#33) requires at least 1 field and enforces strict fields', () => {
    assert.strictEqual(updateQuoteBodySchema.safeParse({}).success, false);
    assert.strictEqual(updateQuoteBodySchema.safeParse({ title: undefined }).success, false);
    assert.strictEqual(
      updateQuoteBodySchema.safeParse({ categoryId: null, targetBudget: null }).success,
      true
    );
    assert.strictEqual(
      updateQuoteBodySchema.safeParse({ title: 'Tiêu đề mới', status: 'SENT_TO_ARTISANS' }).success,
      false
    );
  });

  it('validates sendQuoteBodySchema (#34) allows empty body and rejects empty or oversized artisanIds', () => {
    assert.strictEqual(sendQuoteBodySchema.safeParse({}).success, true);
    assert.strictEqual(sendQuoteBodySchema.safeParse({ artisanIds: [1, 2] }).success, true);
    assert.strictEqual(sendQuoteBodySchema.safeParse({ artisanIds: [] }).success, false);
    assert.strictEqual(
      sendQuoteBodySchema.safeParse({
        artisanIds: Array.from({ length: 51 }, (_, i) => i + 1),
      }).success,
      false
    );
  });

  it('validates upsertBidBodySchema (#35) unitPrice limits and Vietnam today boundary', () => {
    const todayVn = getStartOfTodayVietnam().toISOString();
    const yesterdayVn = new Date(getStartOfTodayVietnam().getTime() - 1000).toISOString();

    assert.strictEqual(
      upsertBidBodySchema.safeParse({
        unitPrice: 42000,
        offeredQuantity: 3000,
        estimatedCompletionDate: todayVn,
        note: null,
      }).success,
      true
    );

    assert.strictEqual(
      upsertBidBodySchema.safeParse({
        unitPrice: 2_000_000_001,
        offeredQuantity: 100,
        estimatedCompletionDate: todayVn,
      }).success,
      false
    );

    assert.strictEqual(
      upsertBidBodySchema.safeParse({
        unitPrice: 42000.5,
        offeredQuantity: 100,
        estimatedCompletionDate: todayVn,
      }).success,
      false
    );

    assert.strictEqual(
      upsertBidBodySchema.safeParse({
        unitPrice: 42000,
        offeredQuantity: 100,
        estimatedCompletionDate: yesterdayVn,
      }).success,
      false
    );
  });

  it('validates acceptQuoteBodySchema (#36), updateBidStatusBodySchema (#37), and cancelQuoteBodySchema (#38)', () => {
    assert.strictEqual(
      acceptQuoteBodySchema.safeParse({
        version: 0,
        allocations: [
          { bidId: 1, acceptedQuantity: 3000 },
          { bidId: 2, acceptedQuantity: 2000 },
        ],
      }).success,
      true
    );

    assert.strictEqual(
      acceptQuoteBodySchema.safeParse({
        version: -1,
        allocations: [{ bidId: 1, acceptedQuantity: 100 }],
      }).success,
      false
    );

    assert.strictEqual(
      acceptQuoteBodySchema.safeParse({
        version: 1,
        allocations: [
          { bidId: 1, acceptedQuantity: 100 },
          { bidId: 1, acceptedQuantity: 200 },
        ],
      }).success,
      false
    );

    assert.strictEqual(
      updateBidStatusBodySchema.safeParse({ status: BID_STATUS.IN_PRODUCTION }).success,
      true
    );
    assert.strictEqual(
      updateBidStatusBodySchema.safeParse({ status: BID_STATUS.DELIVERED }).success,
      true
    );
    assert.strictEqual(
      updateBidStatusBodySchema.safeParse({ status: BID_STATUS.ACCEPTED }).success,
      false
    );
    assert.strictEqual(
      updateBidStatusBodySchema.safeParse({ status: BID_STATUS.CANCELLED }).success,
      false
    );

    assert.strictEqual(cancelQuoteBodySchema.safeParse({ version: 4 }).success, true);
    assert.strictEqual(cancelQuoteBodySchema.safeParse({}).success, false);
    assert.strictEqual(cancelQuoteBodySchema.safeParse({ version: 4, extra: 1 }).success, false);
  });
});

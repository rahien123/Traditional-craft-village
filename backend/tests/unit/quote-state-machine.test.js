import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { QUOTE_STATUS, BID_STATUS } from '../../src/common/constants/quote-status.js';
import { USER_STATUS } from '../../src/common/constants/roles.js';
import { BadRequestError } from '../../src/common/errors/AppError.js';
import {
  QUOTE_TRANSITIONS,
  BID_TRANSITIONS,
  assertQuoteTransition,
  assertBidTransition,
  validateAllocations,
} from '../../src/modules/quotes/quote-state-machine.js';

describe('Unit Test: quote-state-machine.js', () => {
  it('allows every valid QuoteStatus transition defined in QUOTE_TRANSITIONS', () => {
    for (const [from, targets] of Object.entries(QUOTE_TRANSITIONS)) {
      for (const to of targets) {
        assert.doesNotThrow(() => assertQuoteTransition(from, to));
      }
    }
  });

  it('rejects invalid QuoteStatus transitions with BadRequestError (400)', () => {
    const invalidPairs = [
      [QUOTE_STATUS.DRAFT, QUOTE_STATUS.BUYER_ACCEPTED],
      [QUOTE_STATUS.DRAFT, QUOTE_STATUS.ARTISANS_BIDDING],
      [QUOTE_STATUS.SENT_TO_ARTISANS, QUOTE_STATUS.BUYER_ACCEPTED],
      [QUOTE_STATUS.ARTISANS_BIDDING, QUOTE_STATUS.IN_PRODUCTION],
      [QUOTE_STATUS.BUYER_ACCEPTED, QUOTE_STATUS.DELIVERED],
      [QUOTE_STATUS.IN_PRODUCTION, QUOTE_STATUS.CANCELLED],
      [QUOTE_STATUS.DELIVERED, QUOTE_STATUS.CANCELLED],
      [QUOTE_STATUS.CANCELLED, QUOTE_STATUS.DRAFT],
      ['UNKNOWN_STATUS', QUOTE_STATUS.DRAFT],
    ];

    for (const [from, to] of invalidPairs) {
      assert.throws(
        () => assertQuoteTransition(from, to),
        (err) => {
          assert.ok(err instanceof BadRequestError);
          assert.strictEqual(err.status, 400);
          assert.strictEqual(err.message, `Cannot transition from ${from} to ${to}`);
          return true;
        }
      );
    }
  });

  it('allows every valid BidStatus transition defined in BID_TRANSITIONS', () => {
    for (const [from, targets] of Object.entries(BID_TRANSITIONS)) {
      for (const to of targets) {
        assert.doesNotThrow(() => assertBidTransition(from, to));
      }
    }
  });

  it('rejects invalid BidStatus transitions including terminal states with BadRequestError (400)', () => {
    const invalidPairs = [
      [BID_STATUS.SUBMITTED, BID_STATUS.IN_PRODUCTION],
      [BID_STATUS.SUBMITTED, BID_STATUS.DELIVERED],
      [BID_STATUS.ACCEPTED, BID_STATUS.DELIVERED],
      [BID_STATUS.ACCEPTED, BID_STATUS.REJECTED],
      [BID_STATUS.IN_PRODUCTION, BID_STATUS.CANCELLED],
      [BID_STATUS.REJECTED, BID_STATUS.ACCEPTED],
      [BID_STATUS.DELIVERED, BID_STATUS.CANCELLED],
      [BID_STATUS.CANCELLED, BID_STATUS.SUBMITTED],
      ['UNKNOWN_STATUS', BID_STATUS.ACCEPTED],
    ];

    for (const [from, to] of invalidPairs) {
      assert.throws(
        () => assertBidTransition(from, to),
        (err) => {
          assert.ok(err instanceof BadRequestError);
          assert.strictEqual(err.status, 400);
          assert.strictEqual(err.message, `Cannot transition from ${from} to ${to}`);
          return true;
        }
      );
    }
  });

  it('validates full and partial allocations when all bids and artisans are valid', () => {
    const bids = [
      {
        id: 10,
        offeredQuantity: 3000,
        status: BID_STATUS.SUBMITTED,
        artisan: { shopName: 'Gốm Minh Long', user: { status: USER_STATUS.ACTIVE } },
      },
      {
        id: 11,
        offeredQuantity: 2500,
        status: BID_STATUS.SUBMITTED,
        artisan: { shopName: 'Gốm Hương Giang', user: { status: USER_STATUS.ACTIVE } },
      },
    ];

    const full = validateAllocations({
      allocations: [
        { bidId: 10, acceptedQuantity: 3000 },
        { bidId: 11, acceptedQuantity: 2000 },
      ],
      bids,
      totalQuantity: 5000,
    });
    assert.deepStrictEqual(full, { totalAllocated: 5000 });

    const partial = validateAllocations({
      allocations: [{ bidId: 10, acceptedQuantity: 1500 }],
      bids,
      totalQuantity: 5000,
    });
    assert.deepStrictEqual(partial, { totalAllocated: 1500 });
  });

  it('rejects empty, duplicate, non-SUBMITTED, or invalid-quantity allocations', () => {
    const bids = [
      {
        id: 10,
        offeredQuantity: 3000,
        status: BID_STATUS.SUBMITTED,
        artisan: { shopName: 'Gốm Minh Long', user: { status: USER_STATUS.ACTIVE } },
      },
      {
        id: 12,
        offeredQuantity: 1000,
        status: BID_STATUS.REJECTED,
        artisan: { shopName: 'Gốm Khác', user: { status: USER_STATUS.ACTIVE } },
      },
    ];

    assert.throws(
      () => validateAllocations({ allocations: [], bids, totalQuantity: 5000 }),
      (err) => err instanceof BadRequestError && err.status === 400
    );

    assert.throws(
      () =>
        validateAllocations({
          allocations: [
            { bidId: 10, acceptedQuantity: 500 },
            { bidId: 10, acceptedQuantity: 500 },
          ],
          bids,
          totalQuantity: 5000,
        }),
      (err) => err instanceof BadRequestError && err.status === 400
    );

    assert.throws(
      () =>
        validateAllocations({
          allocations: [{ bidId: 999, acceptedQuantity: 500 }],
          bids,
          totalQuantity: 5000,
        }),
      (err) => err instanceof BadRequestError && err.status === 400
    );

    assert.throws(
      () =>
        validateAllocations({
          allocations: [{ bidId: 12, acceptedQuantity: 500 }],
          bids,
          totalQuantity: 5000,
        }),
      (err) => err instanceof BadRequestError && err.status === 400
    );

    assert.throws(
      () =>
        validateAllocations({
          allocations: [{ bidId: 10, acceptedQuantity: 0 }],
          bids,
          totalQuantity: 5000,
        }),
      (err) => err instanceof BadRequestError && err.status === 400
    );

    assert.throws(
      () =>
        validateAllocations({
          allocations: [{ bidId: 10, acceptedQuantity: 100.5 }],
          bids,
          totalQuantity: 5000,
        }),
      (err) => err instanceof BadRequestError && err.status === 400
    );
  });

  it('rejects inactive artisan, quantity over offeredQuantity, and sum over totalQuantity with exact messages', () => {
    const bids = [
      {
        id: 10,
        offeredQuantity: 3000,
        status: BID_STATUS.SUBMITTED,
        artisan: { shopName: 'Gốm Minh Long', user: { status: USER_STATUS.SUSPENDED } },
      },
      {
        id: 11,
        offeredQuantity: 2500,
        status: BID_STATUS.SUBMITTED,
        artisan: { shopName: 'Gốm Hương Giang', user: { status: USER_STATUS.ACTIVE } },
      },
      {
        id: 13,
        offeredQuantity: 4000,
        status: BID_STATUS.SUBMITTED,
        artisan: { shopName: 'Gốm Đình Đô', user: { status: USER_STATUS.ACTIVE } },
      },
    ];

    assert.throws(
      () =>
        validateAllocations({
          allocations: [{ bidId: 10, acceptedQuantity: 1000 }],
          bids,
          totalQuantity: 5000,
        }),
      (err) =>
        err instanceof BadRequestError &&
        err.message === 'Artisan Gốm Minh Long is no longer active'
    );

    assert.throws(
      () =>
        validateAllocations({
          allocations: [{ bidId: 11, acceptedQuantity: 2501 }],
          bids,
          totalQuantity: 5000,
        }),
      (err) =>
        err instanceof BadRequestError &&
        err.message === 'Accepted quantity for Gốm Hương Giang exceeds offered quantity'
    );

    assert.throws(
      () =>
        validateAllocations({
          allocations: [
            { bidId: 11, acceptedQuantity: 2500 },
            { bidId: 13, acceptedQuantity: 2600 },
          ],
          bids,
          totalQuantity: 5000,
        }),
      (err) =>
        err instanceof BadRequestError &&
        err.message === 'Total allocated quantity exceeds requested quantity'
    );
  });
});

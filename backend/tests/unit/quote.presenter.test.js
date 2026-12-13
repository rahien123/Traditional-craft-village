import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ROLES } from '../../src/common/constants/roles.js';
import { QUOTE_STATUS, BID_STATUS } from '../../src/common/constants/quote-status.js';
import { toQuoteListItem, toQuoteDetail } from '../../src/modules/quotes/quote.presenter.js';

const NOW = new Date('2026-12-13T10:00:00.000Z');
const DEADLINE = new Date('2027-01-20T00:00:00.000Z');

function makeSampleQuote() {
  return {
    id: 42,
    title: 'Đặt 5.000 cốc in logo',
    description: 'Cốc sứ men trắng cao cấp',
    status: QUOTE_STATUS.BUYER_ACCEPTED,
    totalQuantity: 5000,
    targetBudget: 250000000,
    deliveryDeadline: DEADLINE,
    version: 4,
    createdAt: NOW,
    category: { id: 2, name: 'Ấm chén trà' },
    buyer: { id: 7, fullName: 'Nguyễn Văn Doanh' },
    _count: { invitations: 8, bids: 4 },
    bids: [
      {
        id: 101,
        artisanId: 1,
        artisan: { shopName: 'Gốm Minh Long', slug: 'gom-minh-long' },
        unitPrice: 42000,
        offeredQuantity: 3000,
        acceptedQuantity: 3000,
        estimatedCompletionDate: DEADLINE,
        note: 'Bao gồm hộp',
        status: BID_STATUS.IN_PRODUCTION,
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        id: 102,
        artisanId: 2,
        artisan: { shopName: 'Gốm Hương Giang', slug: 'gom-huong-giang' },
        unitPrice: 44000,
        offeredQuantity: 2500,
        acceptedQuantity: 2000,
        estimatedCompletionDate: DEADLINE,
        note: null,
        status: BID_STATUS.ACCEPTED,
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        id: 103,
        artisanId: 3,
        artisan: { shopName: 'Xưởng Gốm Đình Đô', slug: 'xuong-gom-dinh-do' },
        unitPrice: 50000,
        offeredQuantity: 1000,
        acceptedQuantity: 999,
        estimatedCompletionDate: DEADLINE,
        note: null,
        status: BID_STATUS.REJECTED,
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        id: 104,
        artisanId: 4,
        artisan: { shopName: 'Gốm Mai Trang', slug: 'gom-mai-trang' },
        unitPrice: 48000,
        offeredQuantity: 1500,
        acceptedQuantity: null,
        estimatedCompletionDate: DEADLINE,
        note: null,
        status: BID_STATUS.SUBMITTED,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
  };
}

describe('Unit Test: quote.presenter.js', () => {
  it('shapes QuoteListItem for BUYER without buyer field or myBidStatus', () => {
    const quote = makeSampleQuote();
    const item = toQuoteListItem(quote, { id: 7, role: ROLES.BUYER });

    assert.strictEqual(item.id, 42);
    assert.strictEqual(item.bidCount, 4);
    assert.strictEqual('buyer' in item, false);
    assert.strictEqual('myBidStatus' in item, false);
    assert.deepStrictEqual(item.category, { id: 2, name: 'Ấm chén trà' });
  });

  it('shapes QuoteListItem for ADMIN with buyer and total bidCount', () => {
    const quote = makeSampleQuote();
    const item = toQuoteListItem(quote, { id: 1, role: ROLES.ADMIN });

    assert.strictEqual(item.bidCount, 4);
    assert.deepStrictEqual(item.buyer, { id: 7, fullName: 'Nguyễn Văn Doanh' });
    assert.strictEqual('myBidStatus' in item, false);
  });

  it('shapes QuoteListItem for ARTISAN with buyer, own bidCount (0 or 1), and myBidStatus', () => {
    const quote = makeSampleQuote();

    const withBid = toQuoteListItem(quote, { id: 10, role: ROLES.ARTISAN, artisanId: 2 });
    assert.deepStrictEqual(withBid.buyer, { id: 7, fullName: 'Nguyễn Văn Doanh' });
    assert.strictEqual(withBid.bidCount, 1);
    assert.strictEqual(withBid.myBidStatus, BID_STATUS.ACCEPTED);

    const withoutBid = toQuoteListItem(quote, { id: 99, role: ROLES.ARTISAN, artisanId: 99 });
    assert.strictEqual(withoutBid.bidCount, 0);
    assert.strictEqual(withoutBid.myBidStatus, null);
  });

  it('enforces blind bidding in toQuoteDetail for ARTISAN (no competitor bids, no invitedCount/allocatedQuantity)', () => {
    const quote = makeSampleQuote();
    const detail = toQuoteDetail(quote, { id: 10, role: ROLES.ARTISAN, artisanId: 2 });

    assert.deepStrictEqual(detail.buyer, { id: 7, fullName: 'Nguyễn Văn Doanh' });
    assert.strictEqual(detail.myBidStatus, BID_STATUS.ACCEPTED);
    assert.strictEqual(detail.bids.length, 1);
    assert.strictEqual(detail.bids[0].artisanId, 2);
    assert.strictEqual('invitedCount' in detail, false);
    assert.strictEqual('allocatedQuantity' in detail, false);

    const noBidDetail = toQuoteDetail(quote, { id: 99, role: ROLES.ARTISAN, artisanId: 99 });
    assert.strictEqual(noBidDetail.myBidStatus, null);
    assert.deepStrictEqual(noBidDetail.bids, []);
  });

  it('shapes QuoteDetail for BUYER and ADMIN with all bids, invitedCount, and dynamic allocatedQuantity', () => {
    const quote = makeSampleQuote();
    quote.bids.push({
      id: 105,
      artisanId: 5,
      artisan: { shopName: 'Gốm Bảo Long', slug: 'gom-bao-long' },
      unitPrice: 41000,
      offeredQuantity: 1000,
      acceptedQuantity: 500,
      estimatedCompletionDate: DEADLINE,
      note: null,
      status: BID_STATUS.DELIVERED,
      createdAt: NOW,
      updatedAt: NOW,
    });

    const buyerDetail = toQuoteDetail(quote, { id: 7, role: ROLES.BUYER });
    assert.strictEqual('buyer' in buyerDetail, false);
    assert.strictEqual('bidCount' in buyerDetail, false);
    assert.strictEqual('myBidStatus' in buyerDetail, false);
    assert.strictEqual(buyerDetail.invitedCount, 8);
    // Sum includes IN_PRODUCTION (3000) + ACCEPTED (2000) + DELIVERED (500) = 5500; ignores REJECTED/SUBMITTED
    assert.strictEqual(buyerDetail.allocatedQuantity, 5500);
    assert.strictEqual(buyerDetail.bids.length, 5);

    const adminDetail = toQuoteDetail(quote, { id: 1, role: ROLES.ADMIN });
    assert.deepStrictEqual(adminDetail.buyer, { id: 7, fullName: 'Nguyễn Văn Doanh' });
    assert.strictEqual(adminDetail.invitedCount, 8);
    assert.strictEqual(adminDetail.allocatedQuantity, 5500);
  });
});

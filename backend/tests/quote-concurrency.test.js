import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import prisma from '../src/infrastructure/database/prisma.client.js';
import { signToken } from '../src/common/utils/jwt.util.js';
import { QUOTE_STATUS, BID_STATUS } from '../src/common/constants/quote-status.js';

function authCookie(user) {
  return `vcraft_token=${signToken({ sub: user.id, role: user.role })}`;
}

describe('Concurrency Test: Quotes Race Conditions (Promise.all)', () => {
  let server;
  let baseUrl;
  let buyer1;
  let artisan1;
  let artisan2;
  let category;
  const createdQuoteIds = [];

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    [buyer1, artisan1, artisan2, category] = await Promise.all([
      prisma.user.findUnique({ where: { email: 'buyer@uet.vnu.edu.vn' } }),
      prisma.user.findUnique({
        where: { email: 'gom.minhlong@vcraft.vn' },
        include: { artisanProfile: true },
      }),
      prisma.user.findUnique({
        where: { email: 'gom.huonggiang@vcraft.vn' },
        include: { artisanProfile: true },
      }),
      prisma.category.findFirst({ orderBy: { id: 'asc' } }),
    ]);
  });

  after(async () => {
    if (createdQuoteIds.length > 0) {
      await prisma.quoteRequest.deleteMany({
        where: { id: { in: createdQuoteIds } },
      });
    }
    await new Promise((resolve) => {
      server.close(resolve);
    });
    await prisma.$disconnect();
  });

  async function createBiddingQuote({ withSecondBid = true } = {}) {
    const quote = await prisma.quoteRequest.create({
      data: {
        buyerId: buyer1.id,
        categoryId: category.id,
        title: `Concurrent quote ${Date.now()}`,
        description: 'Concurrency test quote request',
        totalQuantity: 5000,
        deliveryDeadline: new Date(Date.now() + 30 * 24 * 3600 * 1000),
        status: QUOTE_STATUS.ARTISANS_BIDDING,
        version: withSecondBid ? 3 : 2,
      },
    });
    createdQuoteIds.push(quote.id);

    await prisma.quoteInvitation.createMany({
      data: [
        { quoteRequestId: quote.id, artisanId: artisan1.artisanProfile.id },
        { quoteRequestId: quote.id, artisanId: artisan2.artisanProfile.id },
      ],
    });

    const completionDate = new Date(Date.now() + 15 * 24 * 3600 * 1000);
    const bid1 = await prisma.quoteBid.create({
      data: {
        quoteRequestId: quote.id,
        artisanId: artisan1.artisanProfile.id,
        unitPrice: 42000,
        offeredQuantity: 3000,
        estimatedCompletionDate: completionDate,
        status: BID_STATUS.SUBMITTED,
      },
    });

    let bid2 = null;
    if (withSecondBid) {
      bid2 = await prisma.quoteBid.create({
        data: {
          quoteRequestId: quote.id,
          artisanId: artisan2.artisanProfile.id,
          unitPrice: 44000,
          offeredQuantity: 2500,
          estimatedCompletionDate: completionDate,
          status: BID_STATUS.SUBMITTED,
        },
      });
    }

    return { quote, bid1, bid2 };
  }

  it('1. Parallel POST /accept with identical version yields exactly one 200 and one 409', async () => {
    const { quote, bid1, bid2 } = await createBiddingQuote({ withSecondBid: true });

    const payload = JSON.stringify({
      version: 3,
      allocations: [
        { bidId: bid1.id, acceptedQuantity: 3000 },
        { bidId: bid2.id, acceptedQuantity: 2000 },
      ],
    });

    const [res1, res2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
        body: payload,
      }),
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
        body: payload,
      }),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    assert.deepStrictEqual(statuses, [200, 409]);

    const finalQuote = await prisma.quoteRequest.findUnique({
      where: { id: quote.id },
      select: { status: true, version: true },
    });
    assert.strictEqual(finalQuote.status, QUOTE_STATUS.BUYER_ACCEPTED);
    assert.strictEqual(finalQuote.version, 4);
  });

  it('2. Parallel POST /accept and POST /bids never leaves a SUBMITTED bid inside a BUYER_ACCEPTED quote', async () => {
    const { quote, bid1 } = await createBiddingQuote({ withSecondBid: false });
    const completionDate = new Date(Date.now() + 16 * 24 * 3600 * 1000).toISOString();

    const [acceptRes, bidRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
        body: JSON.stringify({
          version: 2,
          allocations: [{ bidId: bid1.id, acceptedQuantity: 3000 }],
        }),
      }),
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan2) },
        body: JSON.stringify({
          unitPrice: 41000,
          offeredQuantity: 2000,
          estimatedCompletionDate: completionDate,
        }),
      }),
    ]);

    const finalQuote = await prisma.quoteRequest.findUnique({
      where: { id: quote.id },
      include: { bids: true },
    });

    if (acceptRes.status === 200) {
      assert.ok(bidRes.status === 409 || bidRes.status === 400);
      assert.strictEqual(finalQuote.status, QUOTE_STATUS.BUYER_ACCEPTED);
      assert.strictEqual(
        finalQuote.bids.filter((b) => b.status === BID_STATUS.SUBMITTED).length,
        0
      );
    } else {
      assert.strictEqual(acceptRes.status, 409);
      assert.strictEqual(bidRes.status, 201);
      assert.strictEqual(finalQuote.status, QUOTE_STATUS.ARTISANS_BIDDING);
      assert.strictEqual(finalQuote.version, 3);
      assert.strictEqual(
        finalQuote.bids.filter((b) => b.status === BID_STATUS.SUBMITTED).length,
        2
      );
    }
  });

  it('3. Parallel PATCH /cancel and PATCH /bids/:bidId/status (IN_PRODUCTION) yields consistent winner and 409/400 loser', async () => {
    const quote = await prisma.quoteRequest.create({
      data: {
        buyerId: buyer1.id,
        categoryId: category.id,
        title: `Concurrent cancel vs prod ${Date.now()}`,
        description: 'Concurrency test cancel vs start production',
        totalQuantity: 3000,
        deliveryDeadline: new Date(Date.now() + 30 * 24 * 3600 * 1000),
        status: QUOTE_STATUS.BUYER_ACCEPTED,
        version: 4,
      },
    });
    createdQuoteIds.push(quote.id);

    const bid = await prisma.quoteBid.create({
      data: {
        quoteRequestId: quote.id,
        artisanId: artisan1.artisanProfile.id,
        unitPrice: 42000,
        offeredQuantity: 3000,
        acceptedQuantity: 3000,
        estimatedCompletionDate: new Date(Date.now() + 15 * 24 * 3600 * 1000),
        status: BID_STATUS.ACCEPTED,
      },
    });

    const [cancelRes, prodRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/cancel`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
        body: JSON.stringify({ version: 4 }),
      }),
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids/${bid.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
        body: JSON.stringify({ status: BID_STATUS.IN_PRODUCTION }),
      }),
    ]);

    const finalQuote = await prisma.quoteRequest.findUnique({
      where: { id: quote.id },
      include: { bids: true },
    });

    if (cancelRes.status === 200) {
      assert.ok(prodRes.status === 409 || prodRes.status === 400);
      assert.strictEqual(finalQuote.status, QUOTE_STATUS.CANCELLED);
      assert.strictEqual(finalQuote.bids[0].status, BID_STATUS.CANCELLED);
    } else {
      assert.strictEqual(prodRes.status, 200);
      assert.ok(cancelRes.status === 409 || cancelRes.status === 400);
      assert.strictEqual(finalQuote.status, QUOTE_STATUS.IN_PRODUCTION);
      assert.strictEqual(finalQuote.bids[0].status, BID_STATUS.IN_PRODUCTION);
    }
  });

  it('4. Two artisans concurrently marking final DELIVERED both succeed (200) and sync parent quote to DELIVERED', async () => {
    const quote = await prisma.quoteRequest.create({
      data: {
        buyerId: buyer1.id,
        categoryId: category.id,
        title: `Concurrent final delivery ${Date.now()}`,
        description: 'Both artisans mark DELIVERED simultaneously',
        totalQuantity: 5000,
        deliveryDeadline: new Date(Date.now() + 30 * 24 * 3600 * 1000),
        status: QUOTE_STATUS.IN_PRODUCTION,
        version: 6,
      },
    });
    createdQuoteIds.push(quote.id);

    const completionDate = new Date(Date.now() + 15 * 24 * 3600 * 1000);
    const [bid1, bid2] = await Promise.all([
      prisma.quoteBid.create({
        data: {
          quoteRequestId: quote.id,
          artisanId: artisan1.artisanProfile.id,
          unitPrice: 42000,
          offeredQuantity: 3000,
          acceptedQuantity: 3000,
          estimatedCompletionDate: completionDate,
          status: BID_STATUS.IN_PRODUCTION,
        },
      }),
      prisma.quoteBid.create({
        data: {
          quoteRequestId: quote.id,
          artisanId: artisan2.artisanProfile.id,
          unitPrice: 44000,
          offeredQuantity: 2000,
          acceptedQuantity: 2000,
          estimatedCompletionDate: completionDate,
          status: BID_STATUS.IN_PRODUCTION,
        },
      }),
    ]);

    const [res1, res2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids/${bid1.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
        body: JSON.stringify({ status: BID_STATUS.DELIVERED }),
      }),
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids/${bid2.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan2) },
        body: JSON.stringify({ status: BID_STATUS.DELIVERED }),
      }),
    ]);

    assert.strictEqual(res1.status, 200);
    assert.strictEqual(res2.status, 200);

    const finalQuote = await prisma.quoteRequest.findUnique({
      where: { id: quote.id },
      include: { bids: true },
    });
    assert.strictEqual(finalQuote.status, QUOTE_STATUS.DELIVERED);
    assert.ok(finalQuote.bids.every((b) => b.status === BID_STATUS.DELIVERED));
  });

  it('5. Parallel PUT /quotes/:id and POST /quotes/:id/send prevents overwriting an already-sent quote', async () => {
    const initialTitle = `Draft race initial ${Date.now()}`;
    const updatedTitle = `Draft race updated ${Date.now()}`;

    const quote = await prisma.quoteRequest.create({
      data: {
        buyerId: buyer1.id,
        categoryId: category.id,
        title: initialTitle,
        description: 'Concurrency test edit draft vs send',
        totalQuantity: 1000,
        deliveryDeadline: new Date(Date.now() + 30 * 24 * 3600 * 1000),
        status: QUOTE_STATUS.DRAFT,
        version: 0,
      },
    });
    createdQuoteIds.push(quote.id);

    const [putRes, sendRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
        body: JSON.stringify({ title: updatedTitle }),
      }),
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
        body: JSON.stringify({ artisanIds: [artisan1.artisanProfile.id] }),
      }),
    ]);

    const finalQuote = await prisma.quoteRequest.findUnique({
      where: { id: quote.id },
      select: { status: true, title: true, version: true },
    });

    assert.strictEqual(sendRes.status, 200);
    assert.strictEqual(finalQuote.status, QUOTE_STATUS.SENT_TO_ARTISANS);

    if (putRes.status === 200) {
      assert.strictEqual(finalQuote.title, updatedTitle);
      assert.strictEqual(finalQuote.version, 2);
    } else {
      assert.ok(putRes.status === 409 || putRes.status === 400);
      assert.strictEqual(finalQuote.title, initialTitle);
      assert.strictEqual(finalQuote.version, 1);
    }
  });
});

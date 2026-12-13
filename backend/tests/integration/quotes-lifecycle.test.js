import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../../src/app.js';
import prisma from '../../src/infrastructure/database/prisma.client.js';
import { signToken } from '../../src/common/utils/jwt.util.js';
import { QUOTE_STATUS, BID_STATUS } from '../../src/common/constants/quote-status.js';

function authCookie(user) {
  return `vcraft_token=${signToken({ sub: user.id, role: user.role })}`;
}

describe('Integration Test: Quotes Accept, Production Sync & Cancel (#36 - #38)', () => {
  let server;
  let baseUrl;
  let buyer1;
  let buyer2;
  let artisan1;
  let artisan2;
  let artisan3;
  let adminUser;
  let category;
  let seededInProdQuote;
  const createdQuoteIds = [];

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    [buyer1, buyer2, artisan1, artisan2, artisan3, adminUser, category] = await Promise.all([
      prisma.user.findUnique({ where: { email: 'buyer@uet.vnu.edu.vn' } }),
      prisma.user.findUnique({ where: { email: 'buyer2@uet.vnu.edu.vn' } }),
      prisma.user.findUnique({
        where: { email: 'gom.minhlong@vcraft.vn' },
        include: { artisanProfile: true },
      }),
      prisma.user.findUnique({
        where: { email: 'gom.huonggiang@vcraft.vn' },
        include: { artisanProfile: true },
      }),
      prisma.user.findUnique({
        where: { email: 'gom.xuong3@vcraft.vn' },
        include: { artisanProfile: true },
      }),
      prisma.user.findUnique({ where: { email: 'admin@vcraft.vn' } }),
      prisma.category.findFirst({ orderBy: { id: 'asc' } }),
    ]);

    seededInProdQuote = await prisma.quoteRequest.findFirst({
      where: { status: QUOTE_STATUS.IN_PRODUCTION },
      orderBy: { id: 'asc' },
    });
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

  it('completes full split allocation (#36), production progress sync (#37), and blocks post-production cancel (#38)', async () => {
    // 1. Create 5,000-unit quote
    const createRes = await fetch(`${baseUrl}/api/v1/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        title: 'Đơn test chia 2 xưởng 3000 + 2000',
        description: 'Kiểm tra phân bổ nhiều hộ và đồng bộ tiến độ đến DELIVERED',
        categoryId: category.id,
        totalQuantity: 5000,
        deliveryDeadline: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const { data: quote } = await createRes.json();
    createdQuoteIds.push(quote.id);

    // 2. Send to 3 artisans
    const sendRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        artisanIds: [
          artisan1.artisanProfile.id,
          artisan2.artisanProfile.id,
          artisan3.artisanProfile.id,
        ],
      }),
    });
    assert.strictEqual(sendRes.status, 200);

    const completionDate = new Date(Date.now() + 15 * 24 * 3600 * 1000).toISOString();

    // 3. All 3 artisans submit bids
    const [b1Res, b2Res, b3Res] = await Promise.all([
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
        body: JSON.stringify({
          unitPrice: 42000,
          offeredQuantity: 3000,
          estimatedCompletionDate: completionDate,
        }),
      }),
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan2) },
        body: JSON.stringify({
          unitPrice: 44000,
          offeredQuantity: 2500,
          estimatedCompletionDate: completionDate,
        }),
      }),
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan3) },
        body: JSON.stringify({
          unitPrice: 48000,
          offeredQuantity: 1500,
          estimatedCompletionDate: completionDate,
        }),
      }),
    ]);

    assert.strictEqual(b1Res.status, 201);
    assert.strictEqual(b2Res.status, 201);
    assert.strictEqual(b3Res.status, 201);
    const bid1 = (await b1Res.json()).data;
    const bid2 = (await b2Res.json()).data;
    const bid3 = (await b3Res.json()).data;

    // Fetch latest version (should be 4: 1 send + 3 bids)
    const detailRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}`, {
      headers: { Cookie: authCookie(buyer1) },
    });
    const currentQuote = (await detailRes.json()).data;
    assert.strictEqual(currentQuote.version, 4);

    // 4. Reject #36 for Artisan (403), Buyer 2 (404), stale version (409), over-allocation (400 + rollback)
    const artisanAcceptRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
      body: JSON.stringify({
        version: currentQuote.version,
        allocations: [{ bidId: bid1.id, acceptedQuantity: 3000 }],
      }),
    });
    assert.strictEqual(artisanAcceptRes.status, 403);

    const otherBuyerAcceptRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer2) },
      body: JSON.stringify({
        version: currentQuote.version,
        allocations: [{ bidId: bid1.id, acceptedQuantity: 3000 }],
      }),
    });
    assert.strictEqual(otherBuyerAcceptRes.status, 404);

    const staleAcceptRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        version: currentQuote.version - 1,
        allocations: [{ bidId: bid1.id, acceptedQuantity: 3000 }],
      }),
    });
    assert.strictEqual(staleAcceptRes.status, 409);

    const overAllocRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        version: currentQuote.version,
        allocations: [
          { bidId: bid1.id, acceptedQuantity: 3000 },
          { bidId: bid2.id, acceptedQuantity: 2500 },
        ],
      }),
    });
    assert.strictEqual(overAllocRes.status, 400);

    // Confirm rollback after over-allocation error (status & version unchanged)
    const afterFailedAccept = await prisma.quoteRequest.findUnique({
      where: { id: quote.id },
      select: { status: true, version: true },
    });
    assert.strictEqual(afterFailedAccept.status, QUOTE_STATUS.ARTISANS_BIDDING);
    assert.strictEqual(afterFailedAccept.version, currentQuote.version);

    // 5. Valid split acceptance: 3,000 + 2,000 = 5,000; bid3 -> REJECTED
    const acceptRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        version: currentQuote.version,
        allocations: [
          { bidId: bid1.id, acceptedQuantity: 3000 },
          { bidId: bid2.id, acceptedQuantity: 2000 },
        ],
      }),
    });
    assert.strictEqual(acceptRes.status, 200);
    const acceptedBody = await acceptRes.json();
    assert.strictEqual(acceptedBody.data.status, QUOTE_STATUS.BUYER_ACCEPTED);
    assert.strictEqual(acceptedBody.data.version, currentQuote.version + 1);
    assert.strictEqual(acceptedBody.data.allocatedQuantity, 5000);

    const b1After = acceptedBody.data.bids.find((b) => b.id === bid1.id);
    const b2After = acceptedBody.data.bids.find((b) => b.id === bid2.id);
    const b3After = acceptedBody.data.bids.find((b) => b.id === bid3.id);
    assert.strictEqual(b1After.status, BID_STATUS.ACCEPTED);
    assert.strictEqual(b1After.acceptedQuantity, 3000);
    assert.strictEqual(b2After.status, BID_STATUS.ACCEPTED);
    assert.strictEqual(b2After.acceptedQuantity, 2000);
    assert.strictEqual(b3After.status, BID_STATUS.REJECTED);

    // 6. #37 security & state checks: cross-artisan IDOR (404), REJECTED bid (400), skipping step (400)
    const idorStatusRes = await fetch(
      `${baseUrl}/api/v1/quotes/${quote.id}/bids/${bid1.id}/status`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan2) },
        body: JSON.stringify({ status: BID_STATUS.IN_PRODUCTION }),
      }
    );
    assert.strictEqual(idorStatusRes.status, 404);

    const rejectedBidStatusRes = await fetch(
      `${baseUrl}/api/v1/quotes/${quote.id}/bids/${bid3.id}/status`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan3) },
        body: JSON.stringify({ status: BID_STATUS.IN_PRODUCTION }),
      }
    );
    assert.strictEqual(rejectedBidStatusRes.status, 400);

    const skipStepRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids/${bid1.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
      body: JSON.stringify({ status: BID_STATUS.DELIVERED }),
    });
    assert.strictEqual(skipStepRes.status, 400);

    // 7. Production progress sync:
    // Artisan 1 -> IN_PRODUCTION: parent moves BUYER_ACCEPTED -> IN_PRODUCTION, blind bidding preserved
    const a1ProdRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids/${bid1.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
      body: JSON.stringify({ status: BID_STATUS.IN_PRODUCTION }),
    });
    assert.strictEqual(a1ProdRes.status, 200);
    const a1ProdBody = await a1ProdRes.json();
    assert.strictEqual(a1ProdBody.data.status, QUOTE_STATUS.IN_PRODUCTION);
    assert.strictEqual(a1ProdBody.data.myBidStatus, BID_STATUS.IN_PRODUCTION);
    assert.strictEqual(a1ProdBody.data.bids.length, 1);
    assert.strictEqual('allocatedQuantity' in a1ProdBody.data, false);

    // Artisan 1 -> DELIVERED: Artisan 2 is still ACCEPTED, so parent stays IN_PRODUCTION
    const a1DelivRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids/${bid1.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
      body: JSON.stringify({ status: BID_STATUS.DELIVERED }),
    });
    assert.strictEqual(a1DelivRes.status, 200);
    assert.strictEqual((await a1DelivRes.json()).data.status, QUOTE_STATUS.IN_PRODUCTION);

    // Artisan 2 -> IN_PRODUCTION -> DELIVERED: all selected bids delivered -> parent moves to DELIVERED
    const a2ProdRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids/${bid2.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan2) },
      body: JSON.stringify({ status: BID_STATUS.IN_PRODUCTION }),
    });
    assert.strictEqual(a2ProdRes.status, 200);

    const a2DelivRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids/${bid2.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan2) },
      body: JSON.stringify({ status: BID_STATUS.DELIVERED }),
    });
    assert.strictEqual(a2DelivRes.status, 200);
    const finalBody = await a2DelivRes.json();
    assert.strictEqual(finalBody.data.status, QUOTE_STATUS.DELIVERED);
    assert.strictEqual(finalBody.data.myBidStatus, BID_STATUS.DELIVERED);

    // 8. Cannot cancel DELIVERED or IN_PRODUCTION quotes (BR-13)
    const cancelDeliveredRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/cancel`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({ version: finalBody.data.version }),
    });
    assert.strictEqual(cancelDeliveredRes.status, 400);

    const cancelInProdRes = await fetch(`${baseUrl}/api/v1/quotes/${seededInProdQuote.id}/cancel`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(adminUser) },
      body: JSON.stringify({ version: seededInProdQuote.version }),
    });
    assert.strictEqual(cancelInProdRes.status, 400);
  });

  it('#38 PATCH /api/v1/quotes/:id/cancel at BUYER_ACCEPTED cancels ACCEPTED bids while preserving REJECTED bids (BR-12)', async () => {
    const createRes = await fetch(`${baseUrl}/api/v1/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        title: 'Đơn test huỷ ở BUYER_ACCEPTED',
        description: 'Chốt một phần cho 1 hộ, huỷ trước sản xuất',
        categoryId: category.id,
        totalQuantity: 5000,
        deliveryDeadline: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const { data: quote } = await createRes.json();
    createdQuoteIds.push(quote.id);

    await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        artisanIds: [artisan1.artisanProfile.id, artisan2.artisanProfile.id],
      }),
    });

    const completionDate = new Date(Date.now() + 15 * 24 * 3600 * 1000).toISOString();
    const [b1Res, b2Res] = await Promise.all([
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
        body: JSON.stringify({
          unitPrice: 40000,
          offeredQuantity: 3000,
          estimatedCompletionDate: completionDate,
        }),
      }),
      fetch(`${baseUrl}/api/v1/quotes/${quote.id}/bids`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan2) },
        body: JSON.stringify({
          unitPrice: 46000,
          offeredQuantity: 3000,
          estimatedCompletionDate: completionDate,
        }),
      }),
    ]);

    const bid1 = (await b1Res.json()).data;
    const bid2 = (await b2Res.json()).data;

    // Partial accept: select bid1 only (bid2 becomes REJECTED)
    const acceptRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(adminUser) },
      body: JSON.stringify({
        version: 3,
        allocations: [{ bidId: bid1.id, acceptedQuantity: 2500 }],
      }),
    });
    assert.strictEqual(acceptRes.status, 200);
    const accepted = (await acceptRes.json()).data;
    assert.strictEqual(accepted.allocatedQuantity, 2500);
    assert.strictEqual(accepted.status, QUOTE_STATUS.BUYER_ACCEPTED);

    // Artisan role forbidden -> 403
    const artisanCancelRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/cancel`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
      body: JSON.stringify({ version: accepted.version }),
    });
    assert.strictEqual(artisanCancelRes.status, 403);

    // Other buyer -> 404
    const otherBuyerCancelRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/cancel`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer2) },
      body: JSON.stringify({ version: accepted.version }),
    });
    assert.strictEqual(otherBuyerCancelRes.status, 404);

    // Stale version -> 409
    const staleCancelRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/cancel`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({ version: accepted.version - 1 }),
    });
    assert.strictEqual(staleCancelRes.status, 409);

    // Valid cancel -> 200: bid1 ACCEPTED -> CANCELLED, bid2 stays REJECTED
    const cancelRes = await fetch(`${baseUrl}/api/v1/quotes/${quote.id}/cancel`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({ version: accepted.version }),
    });
    assert.strictEqual(cancelRes.status, 200);
    const cancelledBody = await cancelRes.json();
    assert.strictEqual(cancelledBody.data.status, QUOTE_STATUS.CANCELLED);
    assert.strictEqual(cancelledBody.data.version, accepted.version + 1);

    const b1Final = cancelledBody.data.bids.find((b) => b.id === bid1.id);
    const b2Final = cancelledBody.data.bids.find((b) => b.id === bid2.id);
    assert.strictEqual(b1Final.status, BID_STATUS.CANCELLED);
    assert.strictEqual(b2Final.status, BID_STATUS.REJECTED);
  });
});

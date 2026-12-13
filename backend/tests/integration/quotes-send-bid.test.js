import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../../src/app.js';
import prisma from '../../src/infrastructure/database/prisma.client.js';
import { signToken } from '../../src/common/utils/jwt.util.js';
import { QUOTE_STATUS, BID_STATUS } from '../../src/common/constants/quote-status.js';

function authCookie(user) {
  return `vcraft_token=${signToken({ sub: user.id, role: user.role })}`;
}

describe('Integration Test: Quotes Send & Bid APIs (#34 - #35)', () => {
  let server;
  let baseUrl;
  let buyer1;
  let buyer2;
  let artisan1;
  let artisan2;
  let artisan3;
  let pendingArtisan;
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

    [buyer1, buyer2, artisan1, artisan2, artisan3, pendingArtisan, adminUser, category] =
      await Promise.all([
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
        prisma.user.findUnique({
          where: { email: 'gom.moi@vcraft.vn' },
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

  it('#34 POST /api/v1/quotes/:id/send enforces role (403), ownership (404), deadline check (400), and rolls back when no ACTIVE artisans match', async () => {
    // Create a DRAFT quote owned by buyer1
    const createRes = await fetch(`${baseUrl}/api/v1/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        title: 'Đơn test gửi mời hộ',
        description: 'Kiểm tra phân quyền và rollback khi gửi đơn',
        categoryId: category.id,
        totalQuantity: 1000,
        deliveryDeadline: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString(),
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const { data: draft } = await createRes.json();
    createdQuoteIds.push(draft.id);

    // Artisan role forbidden -> 403
    const artisanSendRes = await fetch(`${baseUrl}/api/v1/quotes/${draft.id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
      body: JSON.stringify({}),
    });
    assert.strictEqual(artisanSendRes.status, 403);

    // Another buyer -> 404
    const otherBuyerSendRes = await fetch(`${baseUrl}/api/v1/quotes/${draft.id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer2) },
      body: JSON.stringify({}),
    });
    assert.strictEqual(otherBuyerSendRes.status, 404);

    // Inviting only PENDING artisan must return 400 and rollback status/version to DRAFT/0
    const pendingOnlyRes = await fetch(`${baseUrl}/api/v1/quotes/${draft.id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({ artisanIds: [pendingArtisan.artisanProfile.id] }),
    });
    assert.strictEqual(pendingOnlyRes.status, 400);

    const afterRollback = await prisma.quoteRequest.findUnique({
      where: { id: draft.id },
      select: { status: true, version: true },
    });
    assert.strictEqual(afterRollback.status, QUOTE_STATUS.DRAFT);
    assert.strictEqual(afterRollback.version, 0);

    // Quote with past deliveryDeadline in DB must fail with 400
    const expiredQuote = await prisma.quoteRequest.create({
      data: {
        buyerId: buyer1.id,
        categoryId: category.id,
        title: 'Đơn hết hạn giao',
        description: 'Hạn giao trong quá khứ',
        totalQuantity: 500,
        deliveryDeadline: new Date(Date.now() - 3600 * 1000),
        status: QUOTE_STATUS.DRAFT,
        version: 0,
      },
    });
    createdQuoteIds.push(expiredQuote.id);

    const expiredSendRes = await fetch(`${baseUrl}/api/v1/quotes/${expiredQuote.id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({}),
    });
    assert.strictEqual(expiredSendRes.status, 400);
  });

  it('#34 POST /api/v1/quotes/:id/send deduplicates ACTIVE artisanIds, rejects resend (400), and supports ADMIN empty body', async () => {
    // 1. Buyer sends with explicit artisanIds (includes duplicate + PENDING)
    const draft1Res = await fetch(`${baseUrl}/api/v1/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        title: 'Đơn mời theo danh sách chọn',
        description: 'Chọn 2 hộ ACTIVE và lọc bỏ hộ PENDING',
        categoryId: category.id,
        totalQuantity: 3000,
        deliveryDeadline: new Date(Date.now() + 20 * 24 * 3600 * 1000).toISOString(),
      }),
    });
    assert.strictEqual(draft1Res.status, 201);
    const { data: quote1 } = await draft1Res.json();
    createdQuoteIds.push(quote1.id);

    const send1Res = await fetch(`${baseUrl}/api/v1/quotes/${quote1.id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        artisanIds: [
          artisan1.artisanProfile.id,
          artisan1.artisanProfile.id,
          artisan2.artisanProfile.id,
          pendingArtisan.artisanProfile.id,
        ],
      }),
    });
    assert.strictEqual(send1Res.status, 200);
    const send1Body = await send1Res.json();
    assert.strictEqual(send1Body.data.status, QUOTE_STATUS.SENT_TO_ARTISANS);
    assert.strictEqual(send1Body.data.version, 1);
    assert.strictEqual(send1Body.data.invitedCount, 2);

    // Resending non-DRAFT quote must return 400
    const resendRes = await fetch(`${baseUrl}/api/v1/quotes/${quote1.id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({}),
    });
    assert.strictEqual(resendRes.status, 400);

    // 2. Admin sends another buyer's quote with empty POST body (no Content-Type)
    const draft2Res = await fetch(`${baseUrl}/api/v1/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer2) },
      body: JSON.stringify({
        title: 'Đơn Admin gửi hộ tự động',
        description: 'Tự động lọc hộ ACTIVE theo danh mục',
        categoryId: category.id,
        totalQuantity: 1500,
        deliveryDeadline: new Date(Date.now() + 20 * 24 * 3600 * 1000).toISOString(),
      }),
    });
    assert.strictEqual(draft2Res.status, 201);
    const { data: quote2 } = await draft2Res.json();
    createdQuoteIds.push(quote2.id);

    const adminSendRes = await fetch(`${baseUrl}/api/v1/quotes/${quote2.id}/send`, {
      method: 'POST',
      headers: { Cookie: authCookie(adminUser) },
    });
    assert.strictEqual(adminSendRes.status, 200);
    const adminSendBody = await adminSendRes.json();
    assert.strictEqual(adminSendBody.data.status, QUOTE_STATUS.SENT_TO_ARTISANS);
    assert.ok(adminSendBody.data.invitedCount >= 1);
  });

  it('#35 POST /api/v1/quotes/:id/bids handles create (201), update (200), blind bidding, uninvited (404), and role/status checks', async () => {
    const draftRes = await fetch(`${baseUrl}/api/v1/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        title: 'Đơn test luồng chào giá',
        description: 'Mời 2 hộ, hộ thứ 3 không được mời',
        categoryId: category.id,
        totalQuantity: 5000,
        deliveryDeadline: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
      }),
    });
    assert.strictEqual(draftRes.status, 201);
    const { data: draft } = await draftRes.json();
    createdQuoteIds.push(draft.id);

    const sendRes = await fetch(`${baseUrl}/api/v1/quotes/${draft.id}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        artisanIds: [artisan1.artisanProfile.id, artisan2.artisanProfile.id],
      }),
    });
    assert.strictEqual(sendRes.status, 200);

    const bidPayload = {
      unitPrice: 45000,
      offeredQuantity: 3000,
      estimatedCompletionDate: new Date(Date.now() + 15 * 24 * 3600 * 1000).toISOString(),
      note: 'Chào giá lần 1',
    };

    // Buyer & Admin cannot submit bids -> 403
    const buyerBidRes = await fetch(`${baseUrl}/api/v1/quotes/${draft.id}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify(bidPayload),
    });
    assert.strictEqual(buyerBidRes.status, 403);

    // Uninvited artisan (artisan3) -> 404
    const uninvitedBidRes = await fetch(`${baseUrl}/api/v1/quotes/${draft.id}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan3) },
      body: JSON.stringify(bidPayload),
    });
    assert.strictEqual(uninvitedBidRes.status, 404);

    // First bid by artisan1 -> 201, transitions quote SENT_TO_ARTISANS -> ARTISANS_BIDDING, version 1 -> 2
    const createBid1Res = await fetch(`${baseUrl}/api/v1/quotes/${draft.id}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
      body: JSON.stringify(bidPayload),
    });
    assert.strictEqual(createBid1Res.status, 201);
    const bid1Body = await createBid1Res.json();
    assert.strictEqual(bid1Body.data.unitPrice, 45000);
    assert.strictEqual(bid1Body.data.offeredQuantity, 3000);
    assert.strictEqual(bid1Body.data.status, BID_STATUS.SUBMITTED);

    // Update own SUBMITTED bid by artisan1 -> 200, version 2 -> 3
    const updateBid1Res = await fetch(`${baseUrl}/api/v1/quotes/${draft.id}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
      body: JSON.stringify({
        ...bidPayload,
        unitPrice: 42000,
        note: 'Giảm giá thiện chí',
      }),
    });
    assert.strictEqual(updateBid1Res.status, 200);
    const updatedBid1Body = await updateBid1Res.json();
    assert.strictEqual(updatedBid1Body.data.unitPrice, 42000);
    assert.strictEqual(updatedBid1Body.data.note, 'Giảm giá thiện chí');
    assert.strictEqual(updatedBid1Body.data.status, BID_STATUS.SUBMITTED);

    // Second invited artisan (artisan2) submits bid -> 201, version 3 -> 4
    const createBid2Res = await fetch(`${baseUrl}/api/v1/quotes/${draft.id}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan2) },
      body: JSON.stringify({
        unitPrice: 44000,
        offeredQuantity: 2500,
        estimatedCompletionDate: new Date(Date.now() + 18 * 24 * 3600 * 1000).toISOString(),
        note: 'Hộ 2 chào giá',
      }),
    });
    assert.strictEqual(createBid2Res.status, 201);

    // Buyer sees status ARTISANS_BIDDING, version 4, and both bids
    const buyerDetailRes = await fetch(`${baseUrl}/api/v1/quotes/${draft.id}`, {
      headers: { Cookie: authCookie(buyer1) },
    });
    assert.strictEqual(buyerDetailRes.status, 200);
    const buyerDetail = await buyerDetailRes.json();
    assert.strictEqual(buyerDetail.data.status, QUOTE_STATUS.ARTISANS_BIDDING);
    assert.strictEqual(buyerDetail.data.version, 4);
    assert.strictEqual(buyerDetail.data.bids.length, 2);

    // Artisan2 only sees own bid (blind bidding)
    const artisan2DetailRes = await fetch(`${baseUrl}/api/v1/quotes/${draft.id}`, {
      headers: { Cookie: authCookie(artisan2) },
    });
    assert.strictEqual(artisan2DetailRes.status, 200);
    const artisan2Detail = await artisan2DetailRes.json();
    assert.strictEqual(artisan2Detail.data.bids.length, 1);
    assert.strictEqual(artisan2Detail.data.bids[0].artisanId, artisan2.artisanProfile.id);

    // Bidding on non-biddable quote (seeded IN_PRODUCTION quote where artisan1 is invited) -> 400
    const closedBidRes = await fetch(`${baseUrl}/api/v1/quotes/${seededInProdQuote.id}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
      body: JSON.stringify(bidPayload),
    });
    assert.strictEqual(closedBidRes.status, 400);
  });
});

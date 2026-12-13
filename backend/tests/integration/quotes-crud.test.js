import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../../src/app.js';
import prisma from '../../src/infrastructure/database/prisma.client.js';
import { signToken } from '../../src/common/utils/jwt.util.js';
import { QUOTE_STATUS, BID_STATUS } from '../../src/common/constants/quote-status.js';

function authCookie(user) {
  return `vcraft_token=${signToken({ sub: user.id, role: user.role })}`;
}

describe('Integration Test: Quotes CRUD & Role-Scoped Read APIs (#30 - #33)', () => {
  let server;
  let baseUrl;
  let buyer1;
  let buyer2;
  let artisan1;
  let artisan3;
  let adminUser;
  let category;
  let seededDraftQuote;
  let seededBiddingQuote;
  const createdQuoteIds = [];

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    [buyer1, buyer2, artisan1, artisan3, adminUser, category] = await Promise.all([
      prisma.user.findUnique({ where: { email: 'buyer@uet.vnu.edu.vn' } }),
      prisma.user.findUnique({ where: { email: 'buyer2@uet.vnu.edu.vn' } }),
      prisma.user.findUnique({
        where: { email: 'gom.minhlong@vcraft.vn' },
        include: { artisanProfile: true },
      }),
      prisma.user.findUnique({
        where: { email: 'gom.xuong3@vcraft.vn' },
        include: { artisanProfile: true },
      }),
      prisma.user.findUnique({ where: { email: 'admin@vcraft.vn' } }),
      prisma.category.findFirst({ orderBy: { id: 'asc' } }),
    ]);

    [seededDraftQuote, seededBiddingQuote] = await Promise.all([
      prisma.quoteRequest.findFirst({
        where: { buyerId: buyer1.id, status: QUOTE_STATUS.DRAFT },
        orderBy: { id: 'asc' },
      }),
      prisma.quoteRequest.findFirst({
        where: { buyerId: buyer1.id, status: QUOTE_STATUS.ARTISANS_BIDDING },
        orderBy: { id: 'asc' },
      }),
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

  it('#30 GET /api/v1/quotes enforces auth (401), scopes by role, filters by status, and rejects invalid status (400)', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/v1/quotes`);
    assert.strictEqual(unauthRes.status, 401);

    // Buyer 1 only sees own quotes without buyer field
    const buyer1Res = await fetch(`${baseUrl}/api/v1/quotes`, {
      headers: { Cookie: authCookie(buyer1) },
    });
    assert.strictEqual(buyer1Res.status, 200);
    const buyer1Body = await buyer1Res.json();
    assert.strictEqual(buyer1Body.success, true);
    assert.ok(buyer1Body.meta.total >= 2);
    for (const q of buyer1Body.data) {
      assert.strictEqual('buyer' in q, false);
      assert.strictEqual('myBidStatus' in q, false);
      assert.ok(typeof q.bidCount === 'number');
    }

    // Buyer 2 sees only Buyer 2's quotes (not Buyer 1's)
    const buyer2Res = await fetch(`${baseUrl}/api/v1/quotes`, {
      headers: { Cookie: authCookie(buyer2) },
    });
    assert.strictEqual(buyer2Res.status, 200);
    const buyer2Body = await buyer2Res.json();
    assert.strictEqual(
      buyer2Body.data.some((q) => q.id === seededDraftQuote.id),
      false
    );

    // Artisan 1 only sees invited quotes (never DRAFT), with buyer, bidCount (0 or 1), myBidStatus
    const artisan1Res = await fetch(`${baseUrl}/api/v1/quotes`, {
      headers: { Cookie: authCookie(artisan1) },
    });
    assert.strictEqual(artisan1Res.status, 200);
    const artisan1Body = await artisan1Res.json();
    assert.ok(artisan1Body.data.length >= 2);
    for (const q of artisan1Body.data) {
      assert.notStrictEqual(q.status, QUOTE_STATUS.DRAFT);
      assert.ok(q.buyer && typeof q.buyer.fullName === 'string');
      assert.ok(q.bidCount === 0 || q.bidCount === 1);
      assert.ok('myBidStatus' in q);
    }

    // Artisan 3 was invited to seededBiddingQuote without submitting a bid -> bidCount 0, myBidStatus null
    const artisan3Res = await fetch(`${baseUrl}/api/v1/quotes?status=ARTISANS_BIDDING`, {
      headers: { Cookie: authCookie(artisan3) },
    });
    assert.strictEqual(artisan3Res.status, 200);
    const artisan3Body = await artisan3Res.json();
    const biddingItem = artisan3Body.data.find((q) => q.id === seededBiddingQuote.id);
    assert.ok(biddingItem);
    assert.strictEqual(biddingItem.bidCount, 0);
    assert.strictEqual(biddingItem.myBidStatus, null);

    // Admin sees all quotes with buyer info
    const adminRes = await fetch(`${baseUrl}/api/v1/quotes?status=DRAFT`, {
      headers: { Cookie: authCookie(adminUser) },
    });
    assert.strictEqual(adminRes.status, 200);
    const adminBody = await adminRes.json();
    assert.ok(adminBody.data.some((q) => q.id === seededDraftQuote.id));
    assert.ok(adminBody.data[0].buyer?.fullName);

    // Invalid status filter -> 400
    const badStatusRes = await fetch(`${baseUrl}/api/v1/quotes?status=INVALID_STATUS`, {
      headers: { Cookie: authCookie(adminUser) },
    });
    assert.strictEqual(badStatusRes.status, 400);
  });

  it('#31 GET /api/v1/quotes/:id enforces ownership/invitation (404) and blind bidding (BR-08, BR-15)', async () => {
    // Buyer 2 cannot view Buyer 1's quote -> 404
    const crossBuyerRes = await fetch(`${baseUrl}/api/v1/quotes/${seededBiddingQuote.id}`, {
      headers: { Cookie: authCookie(buyer2) },
    });
    assert.strictEqual(crossBuyerRes.status, 404);

    // Artisan cannot view uninvited DRAFT quote -> 404
    const uninvitedRes = await fetch(`${baseUrl}/api/v1/quotes/${seededDraftQuote.id}`, {
      headers: { Cookie: authCookie(artisan1) },
    });
    assert.strictEqual(uninvitedRes.status, 404);

    // Non-existent quote ID -> 404
    const missingRes = await fetch(`${baseUrl}/api/v1/quotes/999999`, {
      headers: { Cookie: authCookie(adminUser) },
    });
    assert.strictEqual(missingRes.status, 404);

    // Artisan 1 views invited ARTISANS_BIDDING quote: sees ONLY own bid, NO invitedCount/allocatedQuantity
    const artisan1Res = await fetch(`${baseUrl}/api/v1/quotes/${seededBiddingQuote.id}`, {
      headers: { Cookie: authCookie(artisan1) },
    });
    assert.strictEqual(artisan1Res.status, 200);
    const artisan1Body = await artisan1Res.json();
    assert.strictEqual(artisan1Body.data.bids.length, 1);
    assert.strictEqual(artisan1Body.data.bids[0].artisanId, artisan1.artisanProfile.id);
    assert.strictEqual(artisan1Body.data.myBidStatus, BID_STATUS.SUBMITTED);
    assert.strictEqual('invitedCount' in artisan1Body.data, false);
    assert.strictEqual('allocatedQuantity' in artisan1Body.data, false);

    // Buyer 1 views same quote: sees all 2 bids + invitedCount (8) + allocatedQuantity (0)
    const buyer1Res = await fetch(`${baseUrl}/api/v1/quotes/${seededBiddingQuote.id}`, {
      headers: { Cookie: authCookie(buyer1) },
    });
    assert.strictEqual(buyer1Res.status, 200);
    const buyer1Body = await buyer1Res.json();
    assert.strictEqual(buyer1Body.data.bids.length, 2);
    assert.strictEqual(buyer1Body.data.invitedCount, 8);
    assert.strictEqual(buyer1Body.data.allocatedQuantity, 0);
    assert.strictEqual('buyer' in buyer1Body.data, false);

    // Admin views same quote: sees buyer + all bids + invitedCount
    const adminRes = await fetch(`${baseUrl}/api/v1/quotes/${seededBiddingQuote.id}`, {
      headers: { Cookie: authCookie(adminUser) },
    });
    assert.strictEqual(adminRes.status, 200);
    const adminBody = await adminRes.json();
    assert.strictEqual(adminBody.data.bids.length, 2);
    assert.ok(adminBody.data.buyer?.fullName);
  });

  it('#32 POST /api/v1/quotes enforces BUYER role (403), validates input (400), and creates DRAFT (201)', async () => {
    const futureDeadline = new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString();
    const payload = {
      title: 'Đặt 2.000 bình hoa gốm thử nghiệm',
      description: 'Bình hoa gốm men lam chiều cao 25cm',
      categoryId: category.id,
      totalQuantity: 2000,
      targetBudget: 120000000,
      deliveryDeadline: futureDeadline,
    };

    // Artisan & Admin cannot create quotes -> 403
    const artisanCreateRes = await fetch(`${baseUrl}/api/v1/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
      body: JSON.stringify(payload),
    });
    assert.strictEqual(artisanCreateRes.status, 403);

    const adminCreateRes = await fetch(`${baseUrl}/api/v1/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(adminUser) },
      body: JSON.stringify(payload),
    });
    assert.strictEqual(adminCreateRes.status, 403);

    // Non-existent categoryId -> 400
    const badCatRes = await fetch(`${baseUrl}/api/v1/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({ ...payload, categoryId: 999999 }),
    });
    assert.strictEqual(badCatRes.status, 400);

    // Past deliveryDeadline -> 400
    const pastDeadlineRes = await fetch(`${baseUrl}/api/v1/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        ...payload,
        deliveryDeadline: new Date(Date.now() - 60000).toISOString(),
      }),
    });
    assert.strictEqual(pastDeadlineRes.status, 400);

    // Valid creation -> 201 DRAFT, version 0, bids [], invitedCount 0, allocatedQuantity 0
    const createRes = await fetch(`${baseUrl}/api/v1/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify(payload),
    });
    assert.strictEqual(createRes.status, 201);
    const createBody = await createRes.json();
    assert.strictEqual(createBody.success, true);
    createdQuoteIds.push(createBody.data.id);

    assert.strictEqual(createBody.data.status, QUOTE_STATUS.DRAFT);
    assert.strictEqual(createBody.data.version, 0);
    assert.deepStrictEqual(createBody.data.bids, []);
    assert.strictEqual(createBody.data.invitedCount, 0);
    assert.strictEqual(createBody.data.allocatedQuantity, 0);
    assert.strictEqual(createBody.data.category?.id, category.id);
  });

  it('#33 PUT /api/v1/quotes/:id enforces BUYER ownership (404), DRAFT status (400), and increments version', async () => {
    const createRes = await fetch(`${baseUrl}/api/v1/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        title: 'Đơn nháp cần chỉnh sửa',
        description: 'Mô tả ban đầu',
        categoryId: category.id,
        totalQuantity: 500,
        targetBudget: 30000000,
        deliveryDeadline: new Date(Date.now() + 10 * 24 * 3600 * 1000).toISOString(),
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const { data: created } = await createRes.json();
    createdQuoteIds.push(created.id);

    // Artisan role forbidden -> 403
    const artisanUpdateRes = await fetch(`${baseUrl}/api/v1/quotes/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(artisan1) },
      body: JSON.stringify({ title: 'Sửa trái phép' }),
    });
    assert.strictEqual(artisanUpdateRes.status, 403);

    // Another buyer -> 404
    const otherBuyerRes = await fetch(`${baseUrl}/api/v1/quotes/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer2) },
      body: JSON.stringify({ title: 'Sửa đơn người khác' }),
    });
    assert.strictEqual(otherBuyerRes.status, 404);

    // Non-DRAFT quote -> 400
    const nonDraftRes = await fetch(`${baseUrl}/api/v1/quotes/${seededBiddingQuote.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({ title: 'Không thể sửa khi đang chào giá' }),
    });
    assert.strictEqual(nonDraftRes.status, 400);

    // Empty body or invalid categoryId -> 400
    const emptyRes = await fetch(`${baseUrl}/api/v1/quotes/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({}),
    });
    assert.strictEqual(emptyRes.status, 400);

    const badCatRes = await fetch(`${baseUrl}/api/v1/quotes/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({ categoryId: 999999 }),
    });
    assert.strictEqual(badCatRes.status, 400);

    // Valid update -> 200, version incremented (0 -> 1), nullable fields cleared
    const updateRes = await fetch(`${baseUrl}/api/v1/quotes/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie(buyer1) },
      body: JSON.stringify({
        title: 'Đơn nháp đã cập nhật',
        totalQuantity: 800,
        categoryId: null,
        targetBudget: null,
      }),
    });
    assert.strictEqual(updateRes.status, 200);
    const updateBody = await updateRes.json();
    assert.strictEqual(updateBody.data.title, 'Đơn nháp đã cập nhật');
    assert.strictEqual(updateBody.data.totalQuantity, 800);
    assert.strictEqual(updateBody.data.category, null);
    assert.strictEqual(updateBody.data.targetBudget, null);
    assert.strictEqual(updateBody.data.version, 1);
  });
});

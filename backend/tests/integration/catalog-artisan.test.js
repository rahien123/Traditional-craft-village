import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../../src/app.js';
import prisma from '../../src/infrastructure/database/prisma.client.js';
import { signToken } from '../../src/common/utils/jwt.util.js';

function authCookie(user) {
  return `vcraft_token=${signToken({ sub: user.id, role: user.role })}`;
}

const VALID_IMAGE = {
  url: '/uploads/full/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d.webp',
  thumbnailUrl: '/uploads/thumb/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d.webp',
};

describe('Integration Test: Catalog Artisan APIs (#25, #27, #28, #29)', () => {
  let server;
  let baseUrl;
  let artisan1;
  let artisan2;
  let artisanWriter;
  let buyerUser;
  let category;
  let writerBatch;
  let artisan2Batch;
  const createdProductIds = [];

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    [artisan1, artisan2, artisanWriter, buyerUser, category] = await Promise.all([
      prisma.user.findUnique({
        where: { email: 'gom.minhlong@vcraft.vn' },
        include: { artisanProfile: true },
      }),
      prisma.user.findUnique({
        where: { email: 'gom.huonggiang@vcraft.vn' },
        include: { artisanProfile: true },
      }),
      prisma.user.findUnique({
        where: { email: 'gom.xuong7@vcraft.vn' },
        include: { artisanProfile: true },
      }),
      prisma.user.findUnique({ where: { email: 'buyer@uet.vnu.edu.vn' } }),
      prisma.category.findFirst({ orderBy: { id: 'asc' } }),
    ]);

    [writerBatch, artisan2Batch] = await Promise.all([
      prisma.productionBatch.findFirst({
        where: { artisanId: artisanWriter.artisanProfile.id },
        orderBy: { id: 'asc' },
      }),
      prisma.productionBatch.findFirst({
        where: { artisanId: artisan2.artisanProfile.id },
        orderBy: { id: 'asc' },
      }),
    ]);
  });

  after(async () => {
    if (createdProductIds.length > 0) {
      await prisma.product.deleteMany({
        where: { id: { in: createdProductIds } },
      });
    }
    await new Promise((resolve) => {
      server.close(resolve);
    });
    await prisma.$disconnect();
  });

  it('#25 GET /api/v1/products/me enforces auth/role and returns all products including hidden ones', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/v1/products/me`);
    assert.strictEqual(unauthRes.status, 401);

    const buyerRes = await fetch(`${baseUrl}/api/v1/products/me`, {
      headers: { Cookie: authCookie(buyerUser) },
    });
    assert.strictEqual(buyerRes.status, 403);

    const res = await fetch(`${baseUrl}/api/v1/products/me`, {
      headers: { Cookie: authCookie(artisan1) },
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    // Seed gives artisan1 6 products (4 hidden + 2 active)
    assert.strictEqual(body.meta.total, 6);
    assert.strictEqual(body.data.length, 6);
    assert.ok(body.data.some((p) => p.isActive === false));
    assert.ok(body.data.some((p) => p.isActive === true));

    const item = body.data[0];
    assert.ok('description' in item);
    assert.ok(Array.isArray(item.images));
    assert.ok(typeof item.categoryId === 'number');
    assert.ok(typeof item.category?.name === 'string');
    assert.ok('batchId' in item);
    assert.ok('batch' in item);
    assert.ok('createdAt' in item);
  });

  it('#25 filters before pagination and counts only matching products of the current artisan', async () => {
    const headers = { Cookie: authCookie(artisan1) };
    const url = `${baseUrl}/api/v1/products/me`;
    const all = await (await fetch(url, { headers })).json();
    for (const active of [false, true]) {
      const expected = all.data.filter((p) => p.isActive === active);
      assert.ok(expected.length >= 2);
      const response = await fetch(`${url}?isActive=${active}&page=2&limit=1`, { headers });
      assert.equal(response.status, 200);
      const { data, meta } = await response.json();
      assert.equal(meta.total, expected.length);
      assert.deepEqual(data.map((p) => p.id), [expected[1].id]);
    }
    const invalid = await fetch(`${url}?isActive=yes`, { headers });
    assert.equal(invalid.status, 400);
  });

  it('#27 POST /api/v1/products creates a product linked to own batch and rejects foreign batch (404) or missing category (400)', async () => {
    // Foreign batchId must fail with 404 (BR-04)
    const foreignBatchRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanWriter),
      },
      body: JSON.stringify({
        name: 'Bình test lô ngoại lai',
        categoryId: category.id,
        price: 350000,
        images: [VALID_IMAGE],
        batchId: artisan2Batch.id,
      }),
    });
    assert.strictEqual(foreignBatchRes.status, 404);

    // Non-existent categoryId must fail with 400
    const badCatRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanWriter),
      },
      body: JSON.stringify({
        name: 'Bình test phân loại sai',
        categoryId: 999999,
        price: 350000,
        images: [VALID_IMAGE],
      }),
    });
    assert.strictEqual(badCatRes.status, 400);

    // Valid creation -> 201
    const createRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanWriter),
      },
      body: JSON.stringify({
        name: 'Chén trà men lam thử nghiệm Phase 2',
        categoryId: category.id,
        price: 420000,
        description: 'Chén vẽ tay dùng cho integration test',
        images: [VALID_IMAGE],
        isUnique: true,
        batchId: writerBatch.id,
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const body = await createRes.json();
    assert.strictEqual(body.success, true);
    createdProductIds.push(body.data.id);

    assert.strictEqual(body.data.slug, 'chen-tra-men-lam-thu-nghiem-phase-2');
    assert.strictEqual(body.data.price, 420000);
    assert.strictEqual(body.data.isUnique, true);
    assert.strictEqual(body.data.isActive, true);
    assert.strictEqual(body.data.batch?.batchCode, writerBatch.batchCode);
    assert.strictEqual(body.data.artisan?.slug, 'gom-gia-toc-bich-hop');
  });

  it('#28 PUT & #29 DELETE /api/v1/products/:id enforce ownership (404), keep slug on rename, soft-hide, and unhide', async () => {
    // Create a fresh product for update & hide lifecycle
    const createRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanWriter),
      },
      body: JSON.stringify({
        name: 'Đĩa gốm thử nghiệm vòng đời',
        categoryId: category.id,
        price: 250000,
        images: [VALID_IMAGE],
        batchId: writerBatch.id,
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const { data: created } = await createRes.json();
    createdProductIds.push(created.id);

    // Another artisan cannot update or delete owner's product -> 404 (BR-15)
    const idorUpdateRes = await fetch(`${baseUrl}/api/v1/products/${created.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisan2),
      },
      body: JSON.stringify({ price: 999999 }),
    });
    assert.strictEqual(idorUpdateRes.status, 404);

    const idorDeleteRes = await fetch(`${baseUrl}/api/v1/products/${created.id}`, {
      method: 'DELETE',
      headers: { Cookie: authCookie(artisan2) },
    });
    assert.strictEqual(idorDeleteRes.status, 404);

    // Owner updates name (slug must NOT change) and unlinks batchId: null
    const updateRes = await fetch(`${baseUrl}/api/v1/products/${created.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanWriter),
      },
      body: JSON.stringify({
        name: 'Đĩa gốm thử nghiệm đã đổi tên',
        price: 300000,
        batchId: null,
      }),
    });
    assert.strictEqual(updateRes.status, 200);
    const updateBody = await updateRes.json();
    assert.strictEqual(updateBody.data.name, 'Đĩa gốm thử nghiệm đã đổi tên');
    assert.strictEqual(updateBody.data.slug, created.slug);
    assert.strictEqual(updateBody.data.price, 300000);
    assert.strictEqual(updateBody.data.batch, null);

    // Owner soft-hides product -> 200 { id, isActive: false }
    const deleteRes = await fetch(`${baseUrl}/api/v1/products/${created.id}`, {
      method: 'DELETE',
      headers: { Cookie: authCookie(artisanWriter) },
    });
    assert.strictEqual(deleteRes.status, 200);
    const deleteBody = await deleteRes.json();
    assert.deepStrictEqual(deleteBody.data, { id: created.id, isActive: false });

    // Hidden product must return 404 on public detail endpoint
    const hiddenPublicRes = await fetch(`${baseUrl}/api/v1/products/${created.slug}`);
    assert.strictEqual(hiddenPublicRes.status, 404);

    // Owner unhides product via PUT { isActive: true }
    const unhideRes = await fetch(`${baseUrl}/api/v1/products/${created.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanWriter),
      },
      body: JSON.stringify({ isActive: true }),
    });
    assert.strictEqual(unhideRes.status, 200);
    const unhideBody = await unhideRes.json();
    assert.strictEqual(unhideBody.data.isActive, true);
  });

  it('handles edge cases: forbidden "me" slug, duplicate slug suffix, foreign batch/missing category on PUT, and missing product ID', async () => {
    // Name "Me" must NOT generate slug "me" (falls back to "item" / "item-N")
    const meNameRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanWriter),
      },
      body: JSON.stringify({
        name: 'Me',
        categoryId: category.id,
        price: 100000,
        images: [VALID_IMAGE],
      }),
    });
    assert.strictEqual(meNameRes.status, 201);
    const { data: meProd } = await meNameRes.json();
    createdProductIds.push(meProd.id);
    assert.notStrictEqual(meProd.slug, 'me');
    assert.ok(meProd.slug === 'item' || meProd.slug.startsWith('item-'));

    // Duplicate name appends numeric suffix
    const dupRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanWriter),
      },
      body: JSON.stringify({
        name: 'Me',
        categoryId: category.id,
        price: 110000,
        images: [VALID_IMAGE],
      }),
    });
    assert.strictEqual(dupRes.status, 201);
    const { data: dupProd } = await dupRes.json();
    createdProductIds.push(dupProd.id);
    assert.notStrictEqual(dupProd.slug, meProd.slug);

    // PUT edge cases: foreign batch -> 404, non-existent category -> 400, empty body -> 400, invalid id -> 400
    const foreignBatchPut = await fetch(`${baseUrl}/api/v1/products/${meProd.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanWriter),
      },
      body: JSON.stringify({ batchId: artisan2Batch.id }),
    });
    assert.strictEqual(foreignBatchPut.status, 404);

    const badCatPut = await fetch(`${baseUrl}/api/v1/products/${meProd.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanWriter),
      },
      body: JSON.stringify({ categoryId: 999999 }),
    });
    assert.strictEqual(badCatPut.status, 400);

    const emptyPut = await fetch(`${baseUrl}/api/v1/products/${meProd.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanWriter),
      },
      body: JSON.stringify({}),
    });
    assert.strictEqual(emptyPut.status, 400);

    const badIdPut = await fetch(`${baseUrl}/api/v1/products/not-a-number`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanWriter),
      },
      body: JSON.stringify({ price: 200000 }),
    });
    assert.strictEqual(badIdPut.status, 400);

    // DELETE non-existent product -> 404
    const missingDelete = await fetch(`${baseUrl}/api/v1/products/999999`, {
      method: 'DELETE',
      headers: { Cookie: authCookie(artisanWriter) },
    });
    assert.strictEqual(missingDelete.status, 404);
  });

  it('#27 POST /api/v1/products resolves concurrent identical product names with unique slugs (P2002 retry)', async () => {
    const sharedName = `Ấm trà song song ${Date.now()}`;
    const payload = JSON.stringify({
      name: sharedName,
      categoryId: category.id,
      price: 500000,
      images: [VALID_IMAGE],
    });

    const [res1, res2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: authCookie(artisanWriter),
        },
        body: payload,
      }),
      fetch(`${baseUrl}/api/v1/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: authCookie(artisanWriter),
        },
        body: payload,
      }),
    ]);

    assert.strictEqual(res1.status, 201);
    assert.strictEqual(res2.status, 201);

    const body1 = await res1.json();
    const body2 = await res2.json();
    createdProductIds.push(body1.data.id, body2.data.id);
    assert.notStrictEqual(body1.data.slug, body2.data.slug);
  });
});

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../../src/app.js';
import prisma from '../../src/infrastructure/database/prisma.client.js';

describe('Integration Test: Catalog Public APIs (#23, #24, #26)', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => {
      server.close(resolve);
    });
    await prisma.$disconnect();
  });

  it('#23 GET /api/v1/categories returns categories sorted by name asc without pagination', async () => {
    const res = await fetch(`${baseUrl}/api/v1/categories`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get('cache-control'), 'public, max-age=300');

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.meta, undefined);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length >= 6);

    const first = body.data[0];
    assert.ok(typeof first.id === 'number');
    assert.ok(typeof first.name === 'string');
    assert.ok(typeof first.slug === 'string');
    assert.ok('description' in first);
  });

  it('#24 GET /api/v1/products returns paginated public ProductCard list (default limit=12)', async () => {
    const res = await fetch(`${baseUrl}/api/v1/products`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.strictEqual(body.data.length, 12);
    assert.deepStrictEqual(
      { page: body.meta.page, limit: body.meta.limit },
      { page: 1, limit: 12 }
    );
    // Seed has 48 products (4 hidden -> 44 active); allow >= 44 so parallel test suites never flake
    assert.ok(body.meta.total >= 44);
    assert.strictEqual(
      body.data.some((p) => p.slug === 'sp-gom-minh-long-1'),
      false
    );

    const card = body.data[0];
    assert.deepStrictEqual(Object.keys(card).sort(), [
      'artisan',
      'id',
      'isUnique',
      'name',
      'price',
      'slug',
      'thumbnailUrl',
    ]);
    assert.deepStrictEqual(Object.keys(card.artisan).sort(), ['id', 'shopName', 'slug']);
    assert.ok(card.thumbnailUrl === null || card.thumbnailUrl.startsWith('/uploads/thumb/'));
  });

  it('#24 GET /api/v1/products filters by categoryId, artisanId, search, isUnique and ignores empty query keys', async () => {
    const categoriesRes = await fetch(`${baseUrl}/api/v1/categories`);
    const { data: categories } = await categoriesRes.json();
    const targetCat = categories[0];

    const res = await fetch(
      `${baseUrl}/api/v1/products?categoryId=${targetCat.id}&artisanId=&isUnique=true&page=1&limit=5`
    );
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.data.length <= 5);
    for (const item of body.data) {
      assert.strictEqual(item.isUnique, true);
    }

    // Dùng tên đang công khai để test không phụ thuộc tên sản phẩm trong seed.
    const sample = await prisma.product.findFirstOrThrow({
      where: { isActive: true, artisan: { user: { status: 'ACTIVE' } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { id: true, name: true },
    });
    const term = sample.name.toLocaleUpperCase('vi');
    const searchRes = await fetch(
      `${baseUrl}/api/v1/products?search=${encodeURIComponent(term)}`
    );
    assert.strictEqual(searchRes.status, 200);
    const searchBody = await searchRes.json();
    assert.ok(searchBody.data.some((item) => item.id === sample.id));
    for (const item of searchBody.data) {
      assert.ok(item.name.toLocaleUpperCase('vi').includes(term));
    }
  });

  it('#24 GET /api/v1/products returns 400 for invalid query params', async () => {
    const res = await fetch(`${baseUrl}/api/v1/products?limit=99&isUnique=yes`);
    assert.strictEqual(res.status, 400);

    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.message, 'Dữ liệu không hợp lệ');
    assert.ok(Array.isArray(body.errors));
    assert.ok(body.errors.length >= 2);
  });

  it('#26 GET /api/v1/products/:slug returns product detail with category, artisan, and batch', async () => {
    // Trong seed, sản phẩm gắn lô đầy đủ của gom.huonggiang là sp-gom-huong-giang-1 (isActive=true)
    const res = await fetch(`${baseUrl}/api/v1/products/sp-gom-huong-giang-1`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.slug, 'sp-gom-huong-giang-1');
    assert.strictEqual(body.data.isActive, true);
    assert.ok(Array.isArray(body.data.images));
    assert.ok(body.data.category?.slug);
    assert.ok(body.data.artisan?.slug === 'gom-huong-giang');
    assert.strictEqual(body.data.batch?.batchCode, 'VCRAFT-R3P8T1WY');
  });

  it('#26 GET /api/v1/products/:slug returns 404 for hidden product or missing slug', async () => {
    // Trong seed, 4 sản phẩm đầu tiên (sp-gom-minh-long-1..4) có isActive=false
    const hiddenRes = await fetch(`${baseUrl}/api/v1/products/sp-gom-minh-long-1`);
    assert.strictEqual(hiddenRes.status, 404);
    const hiddenBody = await hiddenRes.json();
    assert.strictEqual(hiddenBody.success, false);
    assert.strictEqual(hiddenBody.message, 'Không tìm thấy tài nguyên');

    const missingRes = await fetch(`${baseUrl}/api/v1/products/slug-khong-ton-tai`);
    assert.strictEqual(missingRes.status, 404);
  });
});

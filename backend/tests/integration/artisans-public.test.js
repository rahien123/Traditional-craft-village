import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../../src/app.js';
import prisma from '../../src/infrastructure/database/prisma.client.js';

describe('Integration Test: Artisans Public APIs (#20, #21)', () => {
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

  it('#20 GET /api/v1/artisans trả danh sách rút gọn chỉ gồm hộ ACTIVE, mặc định limit=50', async () => {
    const res = await fetch(`${baseUrl}/api/v1/artisans`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.data));
    // Seed có 8 hộ ACTIVE và 1 hộ PENDING (không được xuất hiện)
    assert.strictEqual(body.meta.page, 1);
    assert.strictEqual(body.meta.limit, 50);
    assert.strictEqual(body.meta.total, 8);
    assert.strictEqual(body.data.length, 8);
    assert.strictEqual(
      body.data.some((a) => a.slug === 'gom-khoi-nghiep-thanh-phong'),
      false
    );

    // Kiểm tra select rút gọn: không trả familyHistory, galleryImages, certificates
    const first = body.data[0];
    assert.deepStrictEqual(Object.keys(first).sort(), [
      'address',
      'coverImage',
      'craftSpecialty',
      'id',
      'isOpenForVisit',
      'latitude',
      'longitude',
      'openingHours',
      'shopName',
      'slug',
    ]);
    // Xưởng đang mở cửa phải đứng đầu
    assert.strictEqual(first.isOpenForVisit, true);
  });

  it('#20 GET /api/v1/artisans?openOnly=true lọc đúng các xưởng đang mở cửa đón khách', async () => {
    const res = await fetch(`${baseUrl}/api/v1/artisans?openOnly=true&search=`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.meta.total, 3);
    for (const artisan of body.data) {
      assert.strictEqual(artisan.isOpenForVisit, true);
    }
  });

  it('#20 GET /api/v1/artisans?search=... tìm theo cả shopName lẫn craftSpecialty không phân biệt hoa thường', async () => {
    const byNameRes = await fetch(
      `${baseUrl}/api/v1/artisans?search=${encodeURIComponent('minh long')}`
    );
    assert.strictEqual(byNameRes.status, 200);
    const byNameBody = await byNameRes.json();
    assert.ok(byNameBody.data.some((a) => a.slug === 'gom-minh-long'));

    const byCraftRes = await fetch(
      `${baseUrl}/api/v1/artisans?search=${encodeURIComponent('men rạn')}`
    );
    assert.strictEqual(byCraftRes.status, 200);
    const byCraftBody = await byCraftRes.json();
    assert.ok(byCraftBody.data.some((a) => a.slug === 'gom-huong-giang'));
  });

  it('#20 GET /api/v1/artisans trả 400 khi query sai định dạng', async () => {
    const res = await fetch(`${baseUrl}/api/v1/artisans?openOnly=yes&limit=100`);
    assert.strictEqual(res.status, 400);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.message, 'Dữ liệu không hợp lệ');
    assert.ok(body.errors.length >= 2);
  });

  it('#21 GET /api/v1/artisans/:slug trả chi tiết hồ sơ xưởng ACTIVE và tối đa 24 sản phẩm isActive', async () => {
    const res = await fetch(`${baseUrl}/api/v1/artisans/gom-minh-long`);
    assert.strictEqual(res.status, 200);

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.slug, 'gom-minh-long');
    assert.strictEqual(body.data.verified, true);
    assert.strictEqual('verifiedAt' in body.data, false);
    assert.ok(Array.isArray(body.data.galleryImages));
    assert.ok(Array.isArray(body.data.certificates));
    // Trong seed, gom-minh-long có 6 sản phẩm nhưng 4 sản phẩm đầu đang ẩn -> chỉ trả 2 sản phẩm
    assert.strictEqual(body.data.products.length, 2);
    assert.deepStrictEqual(Object.keys(body.data.products[0]).sort(), [
      'artisan',
      'id',
      'isUnique',
      'name',
      'price',
      'slug',
      'thumbnailUrl',
    ]);
  });

  it('#21 GET /api/v1/artisans/:slug chặn xưởng PENDING và slug không tồn tại bằng 404 (BR-02)', async () => {
    const pendingRes = await fetch(`${baseUrl}/api/v1/artisans/gom-khoi-nghiep-thanh-phong`);
    assert.strictEqual(pendingRes.status, 404);
    const pendingBody = await pendingRes.json();
    assert.strictEqual(pendingBody.success, false);
    assert.strictEqual(pendingBody.message, 'Không tìm thấy tài nguyên');

    const missingRes = await fetch(`${baseUrl}/api/v1/artisans/xuong-khong-ton-tai`);
    assert.strictEqual(missingRes.status, 404);
  });
});

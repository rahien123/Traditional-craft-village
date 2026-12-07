import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../../src/app.js';
import prisma from '../../src/infrastructure/database/prisma.client.js';
import { signToken } from '../../src/common/utils/jwt.util.js';

function authCookie(user) {
  return `vcraft_token=${signToken({ sub: user.id, role: user.role })}`;
}

describe('Integration Test: Artisans Private API (#22 PUT /artisans/me)', () => {
  let server;
  let baseUrl;
  let artisanUser;
  let buyerUser;
  let pendingArtisanUser;
  let originalProfile;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    [artisanUser, buyerUser, pendingArtisanUser] = await Promise.all([
      prisma.user.findUnique({
        where: { email: 'gom.xuong8@vcraft.vn' },
        include: { artisanProfile: true },
      }),
      prisma.user.findUnique({ where: { email: 'buyer@uet.vnu.edu.vn' } }),
      prisma.user.findUnique({ where: { email: 'gom.moi@vcraft.vn' } }),
    ]);

    originalProfile = {
      shopName: artisanUser.artisanProfile.shopName,
      openingHours: artisanUser.artisanProfile.openingHours,
      latitude: artisanUser.artisanProfile.latitude,
      longitude: artisanUser.artisanProfile.longitude,
      isOpenForVisit: artisanUser.artisanProfile.isOpenForVisit,
    };
  });

  after(async () => {
    if (artisanUser?.artisanProfile && originalProfile) {
      await prisma.artisanProfile.update({
        where: { id: artisanUser.artisanProfile.id },
        data: originalProfile,
      });
    }
    await new Promise((resolve) => {
      server.close(resolve);
    });
    await prisma.$disconnect();
  });

  it('#22 PUT /api/v1/artisans/me returns 401 without cookie', async () => {
    const res = await fetch(`${baseUrl}/api/v1/artisans/me`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ openingHours: '09:00 - 17:00' }),
    });
    assert.strictEqual(res.status, 401);
  });

  it('#22 PUT /api/v1/artisans/me returns 403 for BUYER or PENDING artisan', async () => {
    const buyerRes = await fetch(`${baseUrl}/api/v1/artisans/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(buyerUser),
      },
      body: JSON.stringify({ openingHours: '09:00 - 17:00' }),
    });
    assert.strictEqual(buyerRes.status, 403);

    const pendingRes = await fetch(`${baseUrl}/api/v1/artisans/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(pendingArtisanUser),
      },
      body: JSON.stringify({ openingHours: '09:00 - 17:00' }),
    });
    assert.strictEqual(pendingRes.status, 403);
  });

  it('#22 PUT /api/v1/artisans/me updates profile without changing slug and allows clearing coordinates', async () => {
    const updateRes = await fetch(`${baseUrl}/api/v1/artisans/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanUser),
      },
      body: JSON.stringify({
        shopName: 'Gốm Điêu Khắc Tuấn Đặng Gia Truyền',
        openingHours: '08:30 - 18:00',
        latitude: 20.974,
        longitude: 105.912,
      }),
    });
    assert.strictEqual(updateRes.status, 200);
    const updateBody = await updateRes.json();
    assert.strictEqual(updateBody.success, true);
    assert.strictEqual(updateBody.data.shopName, 'Gốm Điêu Khắc Tuấn Đặng Gia Truyền');
    assert.strictEqual(updateBody.data.slug, 'gom-dieu-khac-tuan-dang');
    assert.strictEqual(updateBody.data.verified, true);
    assert.strictEqual('products' in updateBody.data, false);
    assert.strictEqual(updateBody.data.latitude, 20.974);
    assert.strictEqual(updateBody.data.longitude, 105.912);

    const clearCoordsRes = await fetch(`${baseUrl}/api/v1/artisans/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanUser),
      },
      body: JSON.stringify({ latitude: null, longitude: null }),
    });
    assert.strictEqual(clearCoordsRes.status, 200);
    const clearBody = await clearCoordsRes.json();
    assert.strictEqual(clearBody.data.latitude, null);
    assert.strictEqual(clearBody.data.longitude, null);
  });

  it('#22 PUT /api/v1/artisans/me rejects empty body, unpaired coordinates, and forbidden fields with 400', async () => {
    const emptyRes = await fetch(`${baseUrl}/api/v1/artisans/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanUser),
      },
      body: JSON.stringify({}),
    });
    assert.strictEqual(emptyRes.status, 400);

    const unpairedRes = await fetch(`${baseUrl}/api/v1/artisans/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanUser),
      },
      body: JSON.stringify({ latitude: 20.97 }),
    });
    assert.strictEqual(unpairedRes.status, 400);

    const extraFieldRes = await fetch(`${baseUrl}/api/v1/artisans/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisanUser),
      },
      body: JSON.stringify({ slug: 'new-slug' }),
    });
    assert.strictEqual(extraFieldRes.status, 400);
  });

  it('blocks SUSPENDED artisan across public (404) and private (403) endpoints (BR-02, BR-03)', async () => {
    const uniqueSuffix = Date.now();
    const category = await prisma.category.findFirst({ orderBy: { id: 'asc' } });
    const suspendedUser = await prisma.user.create({
      data: {
        email: `suspended.test.${uniqueSuffix}@vcraft.vn`,
        passwordHash: 'not-used-in-jwt-test',
        fullName: 'Suspended Test Artisan',
        role: 'ARTISAN',
        status: 'SUSPENDED',
        artisanProfile: {
          create: {
            shopName: 'Xưởng Bị Khoá Test',
            slug: `xuong-bi-khoa-test-${uniqueSuffix}`,
          },
        },
      },
      include: { artisanProfile: true },
    });

    try {
      const productSlug = `sp-bi-khoa-test-${uniqueSuffix}`;
      await prisma.product.create({
        data: {
          artisanId: suspendedUser.artisanProfile.id,
          categoryId: category.id,
          name: 'Sản phẩm của xưởng bị khoá',
          slug: productSlug,
          price: 150000,
          images: [],
          isActive: true,
        },
      });

      // Public endpoints must hide SUSPENDED workshop and its products with 404
      const pubArtisanRes = await fetch(
        `${baseUrl}/api/v1/artisans/${suspendedUser.artisanProfile.slug}`
      );
      assert.strictEqual(pubArtisanRes.status, 404);

      const pubProductRes = await fetch(`${baseUrl}/api/v1/products/${productSlug}`);
      assert.strictEqual(pubProductRes.status, 404);

      // Existing cookie of SUSPENDED user must be rejected with 403
      const cookie = authCookie(suspendedUser);
      const putMeRes = await fetch(`${baseUrl}/api/v1/artisans/me`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ openingHours: '09:00 - 17:00' }),
      });
      assert.strictEqual(putMeRes.status, 403);

      const myProductsRes = await fetch(`${baseUrl}/api/v1/products/me`, {
        headers: { Cookie: cookie },
      });
      assert.strictEqual(myProductsRes.status, 403);
    } finally {
      await prisma.user.delete({ where: { id: suspendedUser.id } });
    }
  });
});

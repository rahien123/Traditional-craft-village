import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../../src/app.js';
import prisma from '../../src/infrastructure/database/prisma.client.js';
import { signToken } from '../../src/common/utils/jwt.util.js';

function authCookie(user) {
  return `vcraft_token=${signToken({ sub: user.id, role: user.role })}`;
}

describe('Integration Test: News (#8-#11) & Batches/Trace (#12-#19)', () => {
  let server;
  let baseUrl;
  let adminUser;
  let artisan1;
  let artisan2;
  const createdNewsIds = [];
  const createdBatchIds = [];

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    [adminUser, artisan1, artisan2] = await Promise.all([
      prisma.user.findUnique({ where: { email: 'admin@vcraft.vn' } }),
      prisma.user.findUnique({ where: { email: 'gom.minhlong@vcraft.vn' } }),
      prisma.user.findUnique({ where: { email: 'gom.huonggiang@vcraft.vn' } }),
    ]);
  });

  after(async () => {
    if (createdBatchIds.length > 0) {
      await prisma.productionBatch.deleteMany({ where: { id: { in: createdBatchIds } } });
    }
    if (createdNewsIds.length > 0) {
      await prisma.news.deleteMany({ where: { id: { in: createdNewsIds } } });
    }
    await new Promise((resolve) => {
      server.close(resolve);
    });
    await prisma.$disconnect();
  });

  it('News #8-#11: Public xem danh sách; Admin tạo, sửa (không đổi slug) và xoá', async () => {
    // Public GET /news
    const listRes = await fetch(`${baseUrl}/api/v1/news?limit=5`);
    assert.strictEqual(listRes.status, 200);
    const listBody = await listRes.json();
    assert.strictEqual(listBody.success, true);
    assert.ok(Array.isArray(listBody.data));

    // Artisan không được tạo tin (403)
    const forbidRes = await fetch(`${baseUrl}/api/v1/news`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisan1),
      },
      body: JSON.stringify({
        title: 'Tin không có quyền',
        category: 'GENERAL',
        content: 'Nội dung thử nghiệm',
      }),
    });
    assert.strictEqual(forbidRes.status, 403);

    // Admin tạo tin (#9)
    const createRes = await fetch(`${baseUrl}/api/v1/news`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(adminUser),
      },
      body: JSON.stringify({
        title: `Tin test tự động ${Date.now()}`,
        category: 'SUPPORT_POLICY',
        content: 'Nội dung tin chính sách hỗ trợ test.',
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const created = (await createRes.json()).data;
    createdNewsIds.push(created.id);

    // Admin sửa tin (#10) -> đổi title không đổi slug
    const updateRes = await fetch(`${baseUrl}/api/v1/news/${created.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(adminUser),
      },
      body: JSON.stringify({ title: 'Tiêu đề đã sửa mới' }),
    });
    assert.strictEqual(updateRes.status, 200);
    const updated = (await updateRes.json()).data;
    assert.strictEqual(updated.title, 'Tiêu đề đã sửa mới');
    assert.strictEqual(updated.slug, created.slug);

    // Admin xoá tin (#11)
    const delRes = await fetch(`${baseUrl}/api/v1/news/${created.id}`, {
      method: 'DELETE',
      headers: { Cookie: authCookie(adminUser) },
    });
    assert.strictEqual(delRes.status, 200);
  });

  it('Batches & Logs #12-#19: CRUD lô, chống ownership chéo (404), trùng stepOrder (409), và Public /trace/:batchCode', async () => {
    // 1. Artisan 1 tạo lô (#13)
    const createBatchRes = await fetch(`${baseUrl}/api/v1/batches`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisan1),
      },
      body: JSON.stringify({
        title: 'Lô kiểm thử QR tích hợp',
        story: 'Câu chuyện chế tác thử nghiệm',
        startDate: '2026-12-01T00:00:00.000Z',
      }),
    });
    assert.strictEqual(createBatchRes.status, 201);
    const batch = (await createBatchRes.json()).data;
    createdBatchIds.push(batch.id);
    assert.match(batch.batchCode, /^VCRAFT-[A-Z0-9]{8}$/);
    assert.ok(batch.qrCodeDataUrl.startsWith('data:image/png;base64,'));

    // 2. Artisan 2 truy cập lô của Artisan 1 -> 404 (BR-15)
    const crossOwnerRes = await fetch(`${baseUrl}/api/v1/batches/${batch.id}`, {
      headers: { Cookie: authCookie(artisan2) },
    });
    assert.strictEqual(crossOwnerRes.status, 404);

    // 3. Sửa completedDate < startDate cũ -> 400
    const badDateRes = await fetch(`${baseUrl}/api/v1/batches/${batch.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisan1),
      },
      body: JSON.stringify({ completedDate: '2026-11-01T00:00:00.000Z' }),
    });
    assert.strictEqual(badDateRes.status, 400);

    // 4. Thêm mốc nhật ký bước 1 (#16)
    const log1Res = await fetch(`${baseUrl}/api/v1/batches/${batch.id}/logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisan1),
      },
      body: JSON.stringify({
        stepOrder: 1,
        stageName: 'Nhào đất',
        imageUrl: '/uploads/full/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d.webp',
      }),
    });
    assert.strictEqual(log1Res.status, 201);
    const log1 = (await log1Res.json()).data;
    assert.strictEqual(
      log1.thumbnailUrl,
      '/uploads/thumb/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d.webp'
    );

    // 5. Thêm trùng stepOrder = 1 -> 409
    const dupLogRes = await fetch(`${baseUrl}/api/v1/batches/${batch.id}/logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisan1),
      },
      body: JSON.stringify({
        stepOrder: 1,
        stageName: 'Nhào đất lại',
      }),
    });
    assert.strictEqual(dupLogRes.status, 409);

    // 6. Quét QR công khai (#19)
    const traceSeedRes = await fetch(`${baseUrl}/api/v1/trace/VCRAFT-K7Q2M9XB`);
    assert.strictEqual(traceSeedRes.status, 200);
    const traceSeedBody = await traceSeedRes.json();
    assert.strictEqual(traceSeedBody.data.logs.length, 5);
    assert.ok(Array.isArray(traceSeedBody.data.products));

    // 7. Sửa mốc nhật ký (#17) & Xoá mốc nhật ký (#18)
    const updateLogRes = await fetch(`${baseUrl}/api/v1/batches/${batch.id}/logs/${log1.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(artisan1),
      },
      body: JSON.stringify({ stageName: 'Nhào đất kỹ hơn', imageUrl: null }),
    });
    assert.strictEqual(updateLogRes.status, 200);
    const updatedLog = (await updateLogRes.json()).data;
    assert.strictEqual(updatedLog.thumbnailUrl, null);

    const delLogRes = await fetch(`${baseUrl}/api/v1/batches/${batch.id}/logs/${log1.id}`, {
      method: 'DELETE',
      headers: { Cookie: authCookie(artisan1) },
    });
    assert.strictEqual(delLogRes.status, 200);
  });
});

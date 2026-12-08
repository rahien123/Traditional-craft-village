import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../../src/app.js';
import prisma from '../../src/infrastructure/database/prisma.client.js';
import { signToken } from '../../src/common/utils/jwt.util.js';

function authCookie(user) {
  return `vcraft_token=${signToken({ sub: user.id, role: user.role })}`;
}

describe('Integration Test: Auth & Admin APIs (#1-#4, #6-#7)', () => {
  let server;
  let baseUrl;
  let adminUser;
  const createdEmails = [];

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    adminUser = await prisma.user.findUnique({
      where: { email: 'admin@vcraft.vn' },
      select: { id: true, role: true },
    });
  });

  after(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await new Promise((resolve) => {
      server.close(resolve);
    });
    await prisma.$disconnect();
  });

  it('#1 POST /auth/register đăng ký BUYER thành công (ACTIVE, không set cookie) và chặn ADMIN (400)', async () => {
    const email = `buyer.test.${Date.now()}@vcraft.vn`;
    createdEmails.push(email);

    const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password: 'StrongPassword123',
        fullName: 'Người Mua Test',
        phone: '0912345678',
        role: 'BUYER',
      }),
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.headers.get('set-cookie'), null);

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.user.email, email);
    assert.strictEqual(body.data.user.role, 'BUYER');
    assert.strictEqual(body.data.user.status, 'ACTIVE');
    assert.strictEqual('passwordHash' in body.data.user, false);

    // Chặn đăng ký ADMIN
    const adminRegRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `fake.admin.${Date.now()}@vcraft.vn`,
        password: 'StrongPassword123',
        fullName: 'Admin Fake',
        role: 'ADMIN',
      }),
    });
    assert.strictEqual(adminRegRes.status, 400);
  });

  it('#1 -> #7 Luồng ARTISAN: đăng ký PENDING -> login 403 -> Admin duyệt ACTIVE -> login 200 -> /auth/me -> Admin khoá 403 -> logout 200', async () => {
    const email = `artisan.test.${Date.now()}@vcraft.vn`;
    createdEmails.push(email);

    // 1. Đăng ký ARTISAN
    const regRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password: 'StrongPassword123',
        fullName: 'Nghệ Nhân Test',
        role: 'ARTISAN',
        shopName: `Xưởng Test ${Date.now()}`,
        craftSpecialty: 'Gốm men lam',
      }),
    });
    assert.strictEqual(regRes.status, 201);
    const regBody = await regRes.json();
    const artisanUserId = regBody.data.user.id;
    assert.strictEqual(regBody.data.user.status, 'PENDING');

    // 2. Đăng nhập khi đang PENDING -> 403
    const pendingLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'StrongPassword123' }),
    });
    assert.strictEqual(pendingLoginRes.status, 403);

    // 3. Admin xem danh sách PENDING (#6)
    const listRes = await fetch(`${baseUrl}/api/v1/admin/artisans?status=PENDING`, {
      headers: { Cookie: authCookie(adminUser) },
    });
    assert.strictEqual(listRes.status, 200);
    const listBody = await listRes.json();
    assert.ok(listBody.data.some((item) => item.userId === artisanUserId));

    // 4. Admin tự khoá chính mình -> 400 (#7)
    const selfLockRes = await fetch(`${baseUrl}/api/v1/admin/artisans/${adminUser.id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(adminUser),
      },
      body: JSON.stringify({ status: 'SUSPENDED' }),
    });
    assert.strictEqual(selfLockRes.status, 400);

    // 5. Admin duyệt hộ thành ACTIVE (#7)
    const approveRes = await fetch(`${baseUrl}/api/v1/admin/artisans/${artisanUserId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(adminUser),
      },
      body: JSON.stringify({ status: 'ACTIVE' }),
    });
    assert.strictEqual(approveRes.status, 200);
    const approveBody = await approveRes.json();
    assert.strictEqual(approveBody.data.status, 'ACTIVE');
    assert.ok(approveBody.data.verifiedAt);

    // 6. Đăng nhập thành công (#2) -> lấy cookie vcraft_token
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'StrongPassword123' }),
    });
    assert.strictEqual(loginRes.status, 200);
    const setCookieHeader = loginRes.headers.get('set-cookie');
    assert.ok(setCookieHeader && setCookieHeader.includes('vcraft_token='));
    const cookiePair = setCookieHeader.split(';')[0];

    // 7. Gọi GET /auth/me (#4)
    const meRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Cookie: cookiePair },
    });
    assert.strictEqual(meRes.status, 200);
    const meBody = await meRes.json();
    assert.strictEqual(meBody.data.user.email, email);
    assert.ok(meBody.data.user.artisanProfile.slug);

    // 8. Admin khoá tài khoản -> cookie cũ bị chặn 403 ngay ở request kế tiếp (BR-03)
    const suspendRes = await fetch(`${baseUrl}/api/v1/admin/artisans/${artisanUserId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie(adminUser),
      },
      body: JSON.stringify({ status: 'SUSPENDED' }),
    });
    assert.strictEqual(suspendRes.status, 200);

    const blockedMeRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Cookie: cookiePair },
    });
    assert.strictEqual(blockedMeRes.status, 403);

    // 9. POST /auth/logout vẫn thành công 200 kể cả khi tài khoản bị khoá (#3)
    const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookiePair },
    });
    assert.strictEqual(logoutRes.status, 200);
    const clearedCookie = logoutRes.headers.get('set-cookie');
    assert.ok(clearedCookie && clearedCookie.includes('vcraft_token=;'));
  });

  it('#2 POST /auth/login sai mật khẩu trả 401 thống nhất và bị 429 sau 10 lần sai', async () => {
    for (let i = 0; i < 10; i += 1) {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@vcraft.vn',
          password: 'wrong-password',
        }),
      });
      assert.strictEqual(res.status, 401);
      const body = await res.json();
      assert.strictEqual(body.message, 'Email hoặc mật khẩu không đúng');
    }

    const rateLimitedRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@vcraft.vn',
        password: 'wrong-password',
      }),
    });
    assert.strictEqual(rateLimitedRes.status, 429);
  });
});

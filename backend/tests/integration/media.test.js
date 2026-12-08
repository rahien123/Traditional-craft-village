import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import app from '../../src/app.js';
import prisma from '../../src/infrastructure/database/prisma.client.js';
import { signToken } from '../../src/common/utils/jwt.util.js';

function authCookie(user) {
  return `vcraft_token=${signToken({ sub: user.id, role: user.role })}`;
}

describe('Integration Test: Media Upload API (#5 POST /uploads/images)', () => {
  let server;
  let baseUrl;
  let buyerUser;
  const uploadedUrls = [];

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    buyerUser = await prisma.user.findUnique({
      where: { email: 'buyer@uet.vnu.edu.vn' },
      select: { id: true, role: true },
    });
  });

  after(async () => {
    for (const url of uploadedUrls) {
      const fullPath = path.resolve('.' + url);
      const thumbPath = path.resolve('.' + url.replace('/uploads/full/', '/uploads/thumb/'));
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
      if (fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
    }

    await new Promise((resolve) => {
      server.close(resolve);
    });
    await prisma.$disconnect();
  });

  it('trả về 401 nếu chưa đăng nhập', async () => {
    const res = await fetch(`${baseUrl}/api/v1/uploads/images`, { method: 'POST' });
    assert.strictEqual(res.status, 401);
  });

  it('trả về 400 nếu không gửi file nào', async () => {
    const form = new FormData();
    const res = await fetch(`${baseUrl}/api/v1/uploads/images`, {
      method: 'POST',
      headers: { Cookie: authCookie(buyerUser) },
      body: form,
    });
    assert.strictEqual(res.status, 400);
  });

  it('trả về 415 khi upload file SVG đổi đuôi thành .jpg', async () => {
    const form = new FormData();
    const fakeSvg = new Blob(
      ['<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>'],
      {
        type: 'image/jpeg',
      }
    );
    form.append('images', fakeSvg, 'fake-image.jpg');

    const res = await fetch(`${baseUrl}/api/v1/uploads/images`, {
      method: 'POST',
      headers: { Cookie: authCookie(buyerUser) },
      body: form,
    });
    assert.strictEqual(res.status, 415);
  });

  it('trả về 413 khi ảnh vượt quá 5MB', async () => {
    const form = new FormData();
    const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 1024, 0xff);
    form.append('images', new Blob([oversizedBuffer], { type: 'image/png' }), 'huge.png');

    const res = await fetch(`${baseUrl}/api/v1/uploads/images`, {
      method: 'POST',
      headers: { Cookie: authCookie(buyerUser) },
      body: form,
    });
    assert.strictEqual(res.status, 413);
  });

  it('trả về 201 và lưu thành công 2 bản .webp khi upload ảnh PNG hợp lệ', async () => {
    const validPng = await sharp({
      create: {
        width: 50,
        height: 50,
        channels: 3,
        background: { r: 180, g: 83, b: 42 },
      },
    })
      .png()
      .toBuffer();

    const form = new FormData();
    form.append('images', new Blob([validPng], { type: 'image/png' }), 'sample.png');

    const res = await fetch(`${baseUrl}/api/v1/uploads/images`, {
      method: 'POST',
      headers: { Cookie: authCookie(buyerUser) },
      body: form,
    });
    assert.strictEqual(res.status, 201);

    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.length, 1);

    const { url, thumbnailUrl } = body.data[0];
    uploadedUrls.push(url);

    assert.match(url, /^\/uploads\/full\/[0-9a-f-]+\.webp$/);
    assert.match(thumbnailUrl, /^\/uploads\/thumb\/[0-9a-f-]+\.webp$/);
    assert.strictEqual(fs.existsSync(path.resolve('.' + url)), true);
    assert.strictEqual(fs.existsSync(path.resolve('.' + thumbnailUrl)), true);
  });
});

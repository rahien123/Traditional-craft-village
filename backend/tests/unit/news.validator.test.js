import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  listNewsQuerySchema,
  newsIdParamsSchema,
  createNewsBodySchema,
  updateNewsBodySchema,
} from '../../src/modules/news/news.validator.js';

describe('Unit Test: news.validator.js', () => {
  it('mặc định page=1, limit=10 cho GET /news và lọc đúng 4 chuyên mục', () => {
    assert.deepStrictEqual(listNewsQuerySchema.parse({}), { page: 1, limit: 10 });
    assert.deepStrictEqual(
      listNewsQuerySchema.parse({ category: 'POWER_OUTAGE', page: '2', limit: '5' }),
      { category: 'POWER_OUTAGE', page: 2, limit: 5 }
    );
    assert.strictEqual(listNewsQuerySchema.safeParse({ category: 'INVALID' }).success, false);
  });

  it('validate params id là số nguyên dương', () => {
    assert.deepStrictEqual(newsIdParamsSchema.parse({ id: '12' }), { id: 12 });
    assert.strictEqual(newsIdParamsSchema.safeParse({ id: '-1' }).success, false);
  });

  it('chấp nhận tạo tin tức hợp lệ và chặn URL ảnh ngoài hệ thống', () => {
    const parsed = createNewsBodySchema.parse({
      title: 'Giá đất sét tháng 12',
      category: 'MATERIAL_PRICE',
      content: 'Nội dung thông báo giá vật liệu mới nhất.',
      imageUrl: '/uploads/full/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d.webp',
    });
    assert.strictEqual(parsed.title, 'Giá đất sét tháng 12');

    const badUrl = createNewsBodySchema.safeParse({
      title: 'Tin có ảnh ngoài',
      category: 'GENERAL',
      content: 'Nội dung hợp lệ',
      imageUrl: 'https://evil.example.com/pic.jpg',
    });
    assert.strictEqual(badUrl.success, false);
  });

  it('yêu cầu ít nhất 1 trường khi PUT /news/:id và cho phép imageUrl=null để gỡ ảnh', () => {
    assert.strictEqual(updateNewsBodySchema.safeParse({}).success, false);

    const parsed = updateNewsBodySchema.parse({ imageUrl: null });
    assert.strictEqual(parsed.imageUrl, null);
  });
});

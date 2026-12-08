import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  listAdminArtisansQuerySchema,
  adminArtisanUserIdParamsSchema,
  updateArtisanStatusBodySchema,
} from '../../src/modules/admin/admin.validator.js';

describe('Unit Test: admin.validator.js', () => {
  it('mặc định page=1, limit=10 cho GET /admin/artisans và lọc theo status', () => {
    const empty = listAdminArtisansQuerySchema.parse({});
    assert.deepStrictEqual(empty, { page: 1, limit: 10 });

    const filtered = listAdminArtisansQuerySchema.parse({
      status: 'PENDING',
      page: '2',
      limit: '25',
    });
    assert.deepStrictEqual(filtered, { status: 'PENDING', page: 2, limit: 25 });
  });

  it('từ chối status không hợp lệ hoặc limit > 50', () => {
    assert.strictEqual(
      listAdminArtisansQuerySchema.safeParse({ status: 'UNKNOWN' }).success,
      false
    );
    assert.strictEqual(listAdminArtisansQuerySchema.safeParse({ limit: '51' }).success, false);
  });

  it('kiểm tra userId params phải là số nguyên dương', () => {
    assert.deepStrictEqual(adminArtisanUserIdParamsSchema.parse({ userId: '5' }), { userId: 5 });
    assert.strictEqual(adminArtisanUserIdParamsSchema.safeParse({ userId: '0' }).success, false);
    assert.strictEqual(adminArtisanUserIdParamsSchema.safeParse({ userId: 'abc' }).success, false);
  });

  it('PATCH body chỉ nhận ACTIVE hoặc SUSPENDED và chặn PENDING/trường lạ', () => {
    assert.deepStrictEqual(updateArtisanStatusBodySchema.parse({ status: 'ACTIVE' }), {
      status: 'ACTIVE',
    });
    assert.deepStrictEqual(updateArtisanStatusBodySchema.parse({ status: 'SUSPENDED' }), {
      status: 'SUSPENDED',
    });
    assert.strictEqual(
      updateArtisanStatusBodySchema.safeParse({ status: 'PENDING' }).success,
      false
    );
    assert.strictEqual(
      updateArtisanStatusBodySchema.safeParse({ status: 'ACTIVE', extra: 1 }).success,
      false
    );
  });
});

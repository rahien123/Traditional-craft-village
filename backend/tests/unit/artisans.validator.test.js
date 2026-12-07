import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  listArtisansQuerySchema,
  artisanSlugParamsSchema,
} from '../../src/modules/artisans/artisans.validator.js';

describe('Unit Test: artisans.validator.js (Public Phase 1)', () => {
  it('gán mặc định page=1, limit=50 cho GET /artisans', () => {
    const result = listArtisansQuerySchema.safeParse({});
    assert.strictEqual(result.success, true);
    assert.deepStrictEqual(result.data, {
      page: 1,
      limit: 50,
    });
  });

  it('parse đúng openOnly, search, page và limit hợp lệ', () => {
    const result = listArtisansQuerySchema.safeParse({
      openOnly: 'true',
      search: '  men lam  ',
      page: '2',
      limit: '10',
    });

    assert.strictEqual(result.success, true);
    assert.deepStrictEqual(result.data, {
      openOnly: true,
      search: 'men lam',
      page: 2,
      limit: 10,
    });
  });

  it('chỉ chấp nhận openOnly là "true" hoặc "false"', () => {
    const validFalse = listArtisansQuerySchema.safeParse({ openOnly: 'false' });
    assert.strictEqual(validFalse.success, true);
    assert.strictEqual(validFalse.data.openOnly, false);

    assert.strictEqual(listArtisansQuerySchema.safeParse({ openOnly: '1' }).success, false);
    assert.strictEqual(listArtisansQuerySchema.safeParse({ openOnly: 'yes' }).success, false);
  });

  it('từ chối limit > 50 hoặc page < 1', () => {
    assert.strictEqual(listArtisansQuerySchema.safeParse({ limit: '51' }).success, false);
    assert.strictEqual(listArtisansQuerySchema.safeParse({ page: '0' }).success, false);
  });

  it('validate slug trong artisanSlugParamsSchema', () => {
    assert.strictEqual(
      artisanSlugParamsSchema.safeParse({ slug: 'gom-minh-long' }).success,
      true
    );
    assert.strictEqual(artisanSlugParamsSchema.safeParse({ slug: '' }).success, false);
    assert.strictEqual(
      artisanSlugParamsSchema.safeParse({ slug: 'a'.repeat(121) }).success,
      false
    );
  });
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  listProductsQuerySchema,
  productSlugParamsSchema,
} from '../../src/modules/catalog/catalog.validator.js';

describe('Unit Test: catalog.validator.js (Public Phase 1)', () => {
  it('gán mặc định page=1, limit=12 khi không truyền query', () => {
    const result = listProductsQuerySchema.safeParse({});
    assert.strictEqual(result.success, true);
    assert.deepStrictEqual(result.data, {
      page: 1,
      limit: 12,
    });
  });

  it('parse đúng các bộ lọc hợp lệ (artisanId, categoryId, search, isUnique, page, limit)', () => {
    const result = listProductsQuerySchema.safeParse({
      artisanId: '3',
      categoryId: '2',
      search: '  Bình hút lộc  ',
      isUnique: 'true',
      page: '2',
      limit: '24',
    });

    assert.strictEqual(result.success, true);
    assert.deepStrictEqual(result.data, {
      artisanId: 3,
      categoryId: 2,
      search: 'Bình hút lộc',
      isUnique: true,
      page: 2,
      limit: 24,
    });
  });

  it('chỉ chấp nhận isUnique là "true" hoặc "false"', () => {
    const validFalse = listProductsQuerySchema.safeParse({ isUnique: 'false' });
    assert.strictEqual(validFalse.success, true);
    assert.strictEqual(validFalse.data.isUnique, false);

    const invalid = listProductsQuerySchema.safeParse({ isUnique: '1' });
    assert.strictEqual(invalid.success, false);
  });

  it('từ chối limit > 50, page < 1 hoặc id không nguyên dương', () => {
    assert.strictEqual(listProductsQuerySchema.safeParse({ limit: '51' }).success, false);
    assert.strictEqual(listProductsQuerySchema.safeParse({ page: '0' }).success, false);
    assert.strictEqual(listProductsQuerySchema.safeParse({ artisanId: '-2' }).success, false);
    assert.strictEqual(listProductsQuerySchema.safeParse({ categoryId: 'abc' }).success, false);
  });

  it('validate slug trong productSlugParamsSchema', () => {
    assert.strictEqual(
      productSlugParamsSchema.safeParse({ slug: 'sp-gom-minh-long-5' }).success,
      true
    );
    assert.strictEqual(productSlugParamsSchema.safeParse({ slug: '' }).success, false);
    assert.strictEqual(
      productSlugParamsSchema.safeParse({ slug: 'a'.repeat(121) }).success,
      false
    );
  });
});

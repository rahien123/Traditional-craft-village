import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  listProductsQuerySchema,
  productSlugParamsSchema,
} from '../../src/modules/catalog/catalog.validator.js';

describe('Unit Test: catalog.validator.js (Public Phase 1)', () => {
  it('defaults to page=1 and limit=12 when query is empty', () => {
    const result = listProductsQuerySchema.safeParse({});
    assert.strictEqual(result.success, true);
    assert.deepStrictEqual(result.data, {
      page: 1,
      limit: 12,
    });
  });

  it('parses valid filter params (artisanId, categoryId, search, isUnique, page, limit)', () => {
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

  it('accepts only "true" or "false" for isUnique', () => {
    const validFalse = listProductsQuerySchema.safeParse({ isUnique: 'false' });
    assert.strictEqual(validFalse.success, true);
    assert.strictEqual(validFalse.data.isUnique, false);

    const invalid = listProductsQuerySchema.safeParse({ isUnique: '1' });
    assert.strictEqual(invalid.success, false);
  });

  it('rejects limit > 50, page < 1, or non-positive integer IDs', () => {
    assert.strictEqual(listProductsQuerySchema.safeParse({ limit: '51' }).success, false);
    assert.strictEqual(listProductsQuerySchema.safeParse({ page: '0' }).success, false);
    assert.strictEqual(listProductsQuerySchema.safeParse({ artisanId: '-2' }).success, false);
    assert.strictEqual(listProductsQuerySchema.safeParse({ categoryId: 'abc' }).success, false);
  });

  it('validates slug in productSlugParamsSchema', () => {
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

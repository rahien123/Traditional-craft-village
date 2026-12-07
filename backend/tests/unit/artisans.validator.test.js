import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  listArtisansQuerySchema,
  artisanSlugParamsSchema,
} from '../../src/modules/artisans/artisans.validator.js';

describe('Unit Test: artisans.validator.js (Public Phase 1)', () => {
  it('defaults to page=1 and limit=50 for GET /artisans', () => {
    const result = listArtisansQuerySchema.safeParse({});
    assert.strictEqual(result.success, true);
    assert.deepStrictEqual(result.data, {
      page: 1,
      limit: 50,
    });
  });

  it('parses valid openOnly, search, page, and limit params', () => {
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

  it('accepts only "true" or "false" for openOnly', () => {
    const validFalse = listArtisansQuerySchema.safeParse({ openOnly: 'false' });
    assert.strictEqual(validFalse.success, true);
    assert.strictEqual(validFalse.data.openOnly, false);

    assert.strictEqual(listArtisansQuerySchema.safeParse({ openOnly: '1' }).success, false);
    assert.strictEqual(listArtisansQuerySchema.safeParse({ openOnly: 'yes' }).success, false);
  });

  it('rejects limit > 50 or page < 1', () => {
    assert.strictEqual(listArtisansQuerySchema.safeParse({ limit: '51' }).success, false);
    assert.strictEqual(listArtisansQuerySchema.safeParse({ page: '0' }).success, false);
  });

  it('validates slug in artisanSlugParamsSchema', () => {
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

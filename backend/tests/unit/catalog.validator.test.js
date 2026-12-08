import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  listProductsQuerySchema,
  listMyProductsQuerySchema,
  productSlugParamsSchema,
  productIdParamsSchema,
  createProductBodySchema,
  updateProductBodySchema,
} from '../../src/modules/catalog/catalog.validator.js';

const VALID_UUID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
const VALID_IMAGE = {
  url: `/uploads/full/${VALID_UUID}.webp`,
  thumbnailUrl: `/uploads/thumb/${VALID_UUID}.webp`,
};

describe('Unit Test: catalog.validator.js', () => {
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
    assert.strictEqual(listMyProductsQuerySchema.safeParse({ limit: '51' }).success, false);
    assert.strictEqual(productIdParamsSchema.safeParse({ id: '0' }).success, false);
    assert.strictEqual(productIdParamsSchema.safeParse({ id: 'abc' }).success, false);
  });

  it('validates slug in productSlugParamsSchema', () => {
    assert.strictEqual(
      productSlugParamsSchema.safeParse({ slug: 'sp-gom-minh-long-5' }).success,
      true
    );
    assert.strictEqual(productSlugParamsSchema.safeParse({ slug: '' }).success, false);
    assert.strictEqual(productSlugParamsSchema.safeParse({ slug: 'a'.repeat(121) }).success, false);
  });

  it('accepts valid POST /products payload', () => {
    const result = createProductBodySchema.safeParse({
      name: 'Bình gốm vẽ tay',
      categoryId: 1,
      price: 550000,
      description: 'Sản phẩm thủ công',
      images: [VALID_IMAGE],
      isUnique: true,
      batchId: null,
    });
    assert.strictEqual(result.success, true);
  });

  it('rejects invalid price, empty images, mismatched thumbnailUrl, or extra fields in POST /products', () => {
    assert.strictEqual(
      createProductBodySchema.safeParse({
        name: 'Bình gốm',
        categoryId: 1,
        price: 0,
        images: [VALID_IMAGE],
      }).success,
      false
    );
    assert.strictEqual(
      createProductBodySchema.safeParse({
        name: 'Bình gốm',
        categoryId: 1,
        price: 2_000_000_001,
        images: [VALID_IMAGE],
      }).success,
      false
    );
    assert.strictEqual(
      createProductBodySchema.safeParse({
        name: 'Bình gốm',
        categoryId: 1,
        price: 100000,
        images: [],
      }).success,
      false
    );
    assert.strictEqual(
      createProductBodySchema.safeParse({
        name: 'Bình gốm',
        categoryId: 1,
        price: 100000,
        images: [{ url: VALID_IMAGE.url, thumbnailUrl: '/uploads/thumb/wrong.webp' }],
      }).success,
      false
    );
    assert.strictEqual(
      createProductBodySchema.safeParse({
        name: 'Bình gốm',
        categoryId: 1,
        price: 100000,
        images: [VALID_IMAGE],
        slug: 'custom-slug',
      }).success,
      false
    );
  });

  it('requires at least one field in PUT /products/:id and supports unlinking batchId or toggling isActive', () => {
    assert.strictEqual(updateProductBodySchema.safeParse({}).success, false);
    assert.strictEqual(updateProductBodySchema.safeParse({ batchId: null }).success, true);
    assert.strictEqual(updateProductBodySchema.safeParse({ isActive: true }).success, true);
    assert.strictEqual(updateProductBodySchema.safeParse({ slug: 'cannot-edit' }).success, false);
  });

  it('rejects non-integer price, external image URLs, and more than 10 images', () => {
    assert.strictEqual(
      createProductBodySchema.safeParse({
        name: 'Bình gốm',
        categoryId: 1,
        price: 150000.5,
        images: [VALID_IMAGE],
      }).success,
      false
    );
    assert.strictEqual(
      createProductBodySchema.safeParse({
        name: 'Bình gốm',
        categoryId: 1,
        price: 150000,
        images: Array.from({ length: 11 }, (_, i) => {
          const hex = String(i).padStart(2, '0');
          return {
            url: `/uploads/full/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb${hex}.webp`,
            thumbnailUrl: `/uploads/thumb/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb${hex}.webp`,
          };
        }),
      }).success,
      false
    );
    assert.strictEqual(
      createProductBodySchema.safeParse({
        name: 'Bình gốm',
        categoryId: 1,
        price: 150000,
        images: [VALID_IMAGE, VALID_IMAGE],
      }).success,
      false
    );
    assert.strictEqual(
      updateProductBodySchema.safeParse({
        images: [VALID_IMAGE, VALID_IMAGE],
      }).success,
      false
    );
    assert.strictEqual(
      createProductBodySchema.safeParse({
        name: 'Bình gốm',
        categoryId: 1,
        price: 150000,
        images: [
          {
            url: 'https://cdn.example.com/img.webp',
            thumbnailUrl: 'https://cdn.example.com/img.webp',
          },
        ],
      }).success,
      false
    );
  });
});

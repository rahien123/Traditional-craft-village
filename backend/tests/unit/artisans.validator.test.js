import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  listArtisansQuerySchema,
  artisanSlugParamsSchema,
  updateMyArtisanProfileSchema,
} from '../../src/modules/artisans/artisans.validator.js';

const VALID_UUID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
const VALID_FULL_URL = `/uploads/full/${VALID_UUID}.webp`;
const VALID_THUMB_URL = `/uploads/thumb/${VALID_UUID}.webp`;

describe('Unit Test: artisans.validator.js', () => {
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
    assert.strictEqual(artisanSlugParamsSchema.safeParse({ slug: 'gom-minh-long' }).success, true);
    assert.strictEqual(artisanSlugParamsSchema.safeParse({ slug: '' }).success, false);
    assert.strictEqual(artisanSlugParamsSchema.safeParse({ slug: 'a'.repeat(121) }).success, false);
  });

  it('accepts valid PUT /artisans/me payload including coordinates, gallery, and certificates', () => {
    const result = updateMyArtisanProfileSchema.safeParse({
      shopName: 'Gốm Sứ Minh Long',
      latitude: 20.9738,
      longitude: 105.9115,
      isOpenForVisit: true,
      coverImage: VALID_FULL_URL,
      galleryImages: [{ url: VALID_FULL_URL, thumbnailUrl: VALID_THUMB_URL }],
      certificates: [{ title: 'Nghệ nhân ưu tú', issuer: 'Hiệp hội Làng nghề', imageUrl: null }],
    });
    assert.strictEqual(result.success, true);
  });

  it('allows clearing coordinates by sending both latitude and longitude as null', () => {
    const result = updateMyArtisanProfileSchema.safeParse({
      latitude: null,
      longitude: null,
    });
    assert.strictEqual(result.success, true);
    assert.deepStrictEqual(result.data, { latitude: null, longitude: null });
  });

  it('rejects unpaired or partially null coordinates in PUT /artisans/me', () => {
    assert.strictEqual(updateMyArtisanProfileSchema.safeParse({ latitude: 20.97 }).success, false);
    assert.strictEqual(
      updateMyArtisanProfileSchema.safeParse({ longitude: 105.91 }).success,
      false
    );
    assert.strictEqual(
      updateMyArtisanProfileSchema.safeParse({ latitude: 20.97, longitude: null }).success,
      false
    );
    assert.strictEqual(
      updateMyArtisanProfileSchema.safeParse({ latitude: null, longitude: 105.91 }).success,
      false
    );
  });

  it('rejects empty body, unknown fields (slug/verifiedAt), and invalid image URLs in PUT /artisans/me', () => {
    assert.strictEqual(updateMyArtisanProfileSchema.safeParse({}).success, false);
    assert.strictEqual(
      updateMyArtisanProfileSchema.safeParse({ slug: 'hack-slug' }).success,
      false
    );
    assert.strictEqual(
      updateMyArtisanProfileSchema.safeParse({ verifiedAt: new Date().toISOString() }).success,
      false
    );
    assert.strictEqual(
      updateMyArtisanProfileSchema.safeParse({ coverImage: 'https://evil.com/a.webp' }).success,
      false
    );
    assert.strictEqual(
      updateMyArtisanProfileSchema.safeParse({
        galleryImages: [{ url: VALID_FULL_URL, thumbnailUrl: '/uploads/thumb/other.webp' }],
      }).success,
      false
    );
  });

  it('enforces coordinate bounds, array limits (20 galleryImages, 10 certificates), and certificate imageUrl format', () => {
    assert.strictEqual(
      updateMyArtisanProfileSchema.safeParse({ latitude: 91, longitude: 105 }).success,
      false
    );
    assert.strictEqual(
      updateMyArtisanProfileSchema.safeParse({ latitude: 21, longitude: -181 }).success,
      false
    );
    assert.strictEqual(
      updateMyArtisanProfileSchema.safeParse({
        galleryImages: Array.from({ length: 21 }, (_, i) => {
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
      updateMyArtisanProfileSchema.safeParse({
        galleryImages: [
          { url: VALID_FULL_URL, thumbnailUrl: VALID_THUMB_URL },
          { url: VALID_FULL_URL, thumbnailUrl: VALID_THUMB_URL },
        ],
      }).success,
      false
    );
    assert.strictEqual(
      updateMyArtisanProfileSchema.safeParse({
        certificates: Array.from({ length: 11 }, (_, i) => ({
          title: `Chứng nhận ${i + 1}`,
          issuer: 'Hiệp hội Làng nghề',
          imageUrl: null,
        })),
      }).success,
      false
    );
    assert.strictEqual(
      updateMyArtisanProfileSchema.safeParse({
        certificates: [
          {
            title: 'Chứng nhận hợp lệ',
            issuer: 'Hiệp hội Làng nghề',
            imageUrl: 'https://external.example.com/cert.webp',
          },
        ],
      }).success,
      false
    );
  });
});

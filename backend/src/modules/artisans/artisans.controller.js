import { ok } from '../../common/utils/response.util.js';
import * as artisansService from './artisans.service.js';

/**
 * #20 GET /api/v1/artisans
 */
export async function getPublicArtisans(req, res) {
  const { items, meta } = await artisansService.listPublicArtisans(req.valid.query);
  return ok(res, items, meta);
}

/**
 * #21 GET /api/v1/artisans/:slug
 */
export async function getPublicArtisanDetail(req, res) {
  const artisan = await artisansService.getPublicArtisanBySlug(req.valid.params.slug);
  return ok(res, artisan);
}

/**
 * #22 PUT /api/v1/artisans/me
 */
export async function updateMyArtisanProfile(req, res) {
  const artisan = await artisansService.updateMyArtisanProfile(req.user.artisanId, req.valid.body);
  return ok(res, artisan);
}

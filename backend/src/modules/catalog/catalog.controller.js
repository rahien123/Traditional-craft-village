import { ok } from '../../common/utils/response.util.js';
import * as catalogService from './catalog.service.js';

/**
 * #23 GET /api/v1/categories
 */
export async function getCategories(req, res) {
  const categories = await catalogService.listCategories();
  return ok(res, categories);
}

/**
 * #24 GET /api/v1/products
 */
export async function getPublicProducts(req, res) {
  const { items, meta } = await catalogService.listPublicProducts(req.valid.query);
  return ok(res, items, meta);
}

/**
 * #26 GET /api/v1/products/:slug
 */
export async function getPublicProductDetail(req, res) {
  const product = await catalogService.getPublicProductBySlug(req.valid.params.slug);
  return ok(res, product);
}

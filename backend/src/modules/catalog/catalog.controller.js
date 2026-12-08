import { ok } from '../../common/utils/response.util.js';
import * as catalogService from './catalog.service.js';

/**
 * #23 GET /api/v1/categories
 * Danh mục là dữ liệu tĩnh từ seed nên gắn Cache-Control ngắn hạn cho trình duyệt.
 */
export async function getCategories(req, res) {
  const categories = await catalogService.listCategories();
  res.set('Cache-Control', 'public, max-age=300');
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
 * #25 GET /api/v1/products/me
 */
export async function getMyProducts(req, res) {
  const { items, meta } = await catalogService.listMyProducts(req.user.artisanId, req.valid.query);
  return ok(res, items, meta);
}

/**
 * #26 GET /api/v1/products/:slug
 */
export async function getPublicProductDetail(req, res) {
  const product = await catalogService.getPublicProductBySlug(req.valid.params.slug);
  return ok(res, product);
}

/**
 * #27 POST /api/v1/products
 */
export async function createProduct(req, res) {
  const product = await catalogService.createProduct(req.user.artisanId, req.valid.body);
  return ok(res, product, undefined, 201);
}

/**
 * #28 PUT /api/v1/products/:id
 */
export async function updateProduct(req, res) {
  const product = await catalogService.updateProduct(
    req.user.artisanId,
    req.valid.params.id,
    req.valid.body
  );
  return ok(res, product);
}

/**
 * #29 DELETE /api/v1/products/:id
 */
export async function deleteProduct(req, res) {
  const result = await catalogService.hideProduct(req.user.artisanId, req.valid.params.id);
  return ok(res, result);
}

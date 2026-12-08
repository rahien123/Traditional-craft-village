import { ok } from '../../common/utils/response.util.js';
import { listNews, createNews, updateNews, deleteNews } from './news.service.js';

/**
 * #8 GET /api/v1/news
 * Lấy danh sách tin tức cộng đồng (Public).
 */
export async function getNewsList(req, res) {
  const { items, meta } = await listNews(req.valid.query);
  return ok(res, items, meta);
}

/**
 * #9 POST /api/v1/news
 * Tạo tin tức mới (Admin).
 */
export async function postNews(req, res) {
  const created = await createNews(req.user, req.valid.body);
  return ok(res, created, undefined, 201);
}

/**
 * #10 PUT /api/v1/news/:id
 * Cập nhật tin tức (Admin).
 */
export async function putNews(req, res) {
  const updated = await updateNews(req.valid.params.id, req.valid.body);
  return ok(res, updated);
}

/**
 * #11 DELETE /api/v1/news/:id
 * Xoá tin tức (Admin).
 */
export async function removeNews(req, res) {
  const result = await deleteNews(req.valid.params.id);
  return ok(res, result);
}

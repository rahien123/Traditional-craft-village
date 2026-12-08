import { ok } from '../../common/utils/response.util.js';
import { listArtisansForAdmin, updateArtisanStatus } from './admin.service.js';

/**
 * #6 GET /api/v1/admin/artisans
 * Danh sách hộ gia đình kèm thông tin xưởng để Admin kiểm duyệt.
 */
export async function listArtisans(req, res) {
  const { items, meta } = await listArtisansForAdmin(req.valid.query);
  return ok(res, items, meta);
}

/**
 * #7 PATCH /api/v1/admin/artisans/:userId/status
 * Admin duyệt (ACTIVE) hoặc khoá (SUSPENDED) tài khoản hộ gia đình.
 */
export async function updateStatus(req, res) {
  const data = await updateArtisanStatus(req.user, req.valid.params.userId, req.valid.body.status);
  return ok(res, data);
}

import { ok } from '../../common/utils/response.util.js';
import {
  listMyBatches,
  createBatch,
  getMyBatchDetail,
  updateBatch,
  createBatchLog,
  updateBatchLog,
  deleteBatchLog,
  getPublicTrace,
} from './batches.service.js';

/**
 * #12 GET /api/v1/batches
 */
export async function getMyBatches(req, res) {
  const data = await listMyBatches(req.user);
  return ok(res, data);
}

/**
 * #13 POST /api/v1/batches
 */
export async function postBatch(req, res) {
  const created = await createBatch(req.user, req.valid.body);
  return ok(res, created, undefined, 201);
}

/**
 * #14 GET /api/v1/batches/:id
 */
export async function getBatchDetail(req, res) {
  const data = await getMyBatchDetail(req.user, req.valid.params.id);
  return ok(res, data);
}

/**
 * #15 PUT /api/v1/batches/:id
 */
export async function putBatch(req, res) {
  const updated = await updateBatch(req.user, req.valid.params.id, req.valid.body);
  return ok(res, updated);
}

/**
 * #16 POST /api/v1/batches/:id/logs
 */
export async function postBatchLog(req, res) {
  const created = await createBatchLog(req.user, req.valid.params.id, req.valid.body);
  return ok(res, created, undefined, 201);
}

/**
 * #17 PUT /api/v1/batches/:id/logs/:logId
 */
export async function putBatchLog(req, res) {
  const updated = await updateBatchLog(
    req.user,
    req.valid.params.id,
    req.valid.params.logId,
    req.valid.body
  );
  return ok(res, updated);
}

/**
 * #18 DELETE /api/v1/batches/:id/logs/:logId
 */
export async function removeBatchLog(req, res) {
  const result = await deleteBatchLog(req.user, req.valid.params.id, req.valid.params.logId);
  return ok(res, result);
}

/**
 * #19 GET /api/v1/trace/:batchCode
 */
export async function traceBatch(req, res) {
  const data = await getPublicTrace(req.valid.params.batchCode);
  return ok(res, data);
}

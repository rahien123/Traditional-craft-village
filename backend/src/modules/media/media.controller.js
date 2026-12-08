import { BadRequestError } from '../../common/errors/AppError.js';
import { ok } from '../../common/utils/response.util.js';
import { processImages } from '../../infrastructure/storage/image.service.js';

/**
 * #5 POST /api/v1/uploads/images
 * Tải lên từ 1 đến 10 ảnh (JPEG/PNG/WebP), xác thực định dạng trước rồi nén .webp (thumb & full).
 */
export async function uploadImages(req, res) {
  if (!req.files || req.files.length === 0) {
    throw new BadRequestError('Vui lòng chọn từ 1 đến 10 ảnh');
  }

  const buffers = req.files.map((file) => file.buffer);
  const images = await processImages(buffers);

  return ok(res, images, undefined, 201);
}

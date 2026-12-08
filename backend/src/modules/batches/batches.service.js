import crypto from 'node:crypto';
import prisma from '../../infrastructure/database/prisma.client.js';
import { generateBatchQr } from '../../infrastructure/qr/qr.service.js';
import { BadRequestError, NotFoundError } from '../../common/errors/AppError.js';
import { assertOwner } from '../../common/utils/ownership.util.js';
import { thumbOf } from '../../common/utils/image.util.js';

const BATCH_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 ký tự, bỏ 0/O/1/I
const BATCH_CODE_LENGTH = 8;
const MAX_BATCH_CODE_RETRIES = 3;

const LOG_SELECT = {
  id: true,
  stepOrder: true,
  stageName: true,
  description: true,
  loggedAt: true,
  imageUrl: true,
  thumbnailUrl: true,
};

/**
 * Sinh mã lô duy nhất dạng VCRAFT-XXXXXXXX bằng crypto.randomInt.
 * @returns {string}
 */
export function generateBatchCode() {
  let suffix = '';
  for (let i = 0; i < BATCH_CODE_LENGTH; i += 1) {
    suffix += BATCH_CODE_ALPHABET[crypto.randomInt(0, BATCH_CODE_ALPHABET.length)];
  }
  return `VCRAFT-${suffix}`;
}

function getProductThumbnail(images) {
  if (!Array.isArray(images) || images.length === 0) {
    return null;
  }
  return images[0]?.thumbnailUrl ?? null;
}

function isBatchCodeUniqueViolation(err) {
  if (err?.code !== 'P2002') {
    return false;
  }
  const target = Array.isArray(err.meta?.target)
    ? err.meta.target.join(',')
    : String(err.meta?.target || '');
  return target.includes('batchCode');
}

/**
 * #12 Danh sách lô sản xuất của xưởng mình (không phân trang, kèm QR động).
 * @param {{ artisanId: number }} user
 */
export async function listMyBatches(user) {
  const batches = await prisma.productionBatch.findMany({
    where: { artisanId: user.artisanId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      batchCode: true,
      title: true,
      startDate: true,
      completedDate: true,
      _count: {
        select: {
          logs: true,
          products: true,
        },
      },
    },
  });

  return Promise.all(
    batches.map(async (batch) => {
      const { traceUrl, qrCodeDataUrl } = await generateBatchQr(batch.batchCode);
      return {
        id: batch.id,
        batchCode: batch.batchCode,
        title: batch.title,
        startDate: batch.startDate,
        completedDate: batch.completedDate,
        logCount: batch._count.logs,
        productCount: batch._count.products,
        traceUrl,
        qrCodeDataUrl,
      };
    })
  );
}

/**
 * #13 Tạo lô sản xuất mới (tự sinh batchCode duy nhất, thử lại tối đa 3 lần khi P2002).
 * @param {{ artisanId: number }} user
 * @param {{ title: string, story?: string | null, startDate: Date, completedDate?: Date | null }} input
 */
export async function createBatch(user, input) {
  let created = null;

  for (let attempt = 0; attempt < MAX_BATCH_CODE_RETRIES; attempt += 1) {
    const batchCode = generateBatchCode();
    try {
      created = await prisma.productionBatch.create({
        data: {
          artisanId: user.artisanId,
          batchCode,
          title: input.title,
          story: input.story ?? null,
          startDate: input.startDate,
          completedDate: input.completedDate ?? null,
        },
        select: {
          id: true,
          batchCode: true,
          title: true,
          story: true,
          startDate: true,
          completedDate: true,
        },
      });
      break;
    } catch (err) {
      if (isBatchCodeUniqueViolation(err) && attempt < MAX_BATCH_CODE_RETRIES - 1) {
        continue;
      }
      throw err;
    }
  }

  const { traceUrl, qrCodeDataUrl } = await generateBatchQr(created.batchCode);

  return {
    ...created,
    traceUrl,
    qrCodeDataUrl,
  };
}

/**
 * #14 Chi tiết lô sản xuất của chính mình (kèm logs tăng dần theo stepOrder và products).
 * @param {{ artisanId: number }} user
 * @param {number} id
 */
export async function getMyBatchDetail(user, id) {
  const batch = await prisma.productionBatch.findUnique({
    where: { id },
    select: {
      id: true,
      artisanId: true,
      batchCode: true,
      title: true,
      story: true,
      startDate: true,
      completedDate: true,
      logs: {
        orderBy: { stepOrder: 'asc' },
        select: LOG_SELECT,
      },
      products: {
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          name: true,
          slug: true,
          images: true,
        },
      },
    },
  });

  assertOwner(Boolean(batch && batch.artisanId === user.artisanId));

  const { traceUrl, qrCodeDataUrl } = await generateBatchQr(batch.batchCode);

  return {
    id: batch.id,
    batchCode: batch.batchCode,
    title: batch.title,
    story: batch.story,
    startDate: batch.startDate,
    completedDate: batch.completedDate,
    traceUrl,
    qrCodeDataUrl,
    logs: batch.logs,
    products: batch.products.map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      thumbnailUrl: getProductThumbnail(product.images),
    })),
  };
}

/**
 * #15 Cập nhật thông tin lô sản xuất (kiểm tra completedDate >= startDate với bản ghi hiện tại).
 * @param {{ artisanId: number }} user
 * @param {number} id
 * @param {{ title?: string, story?: string | null, startDate?: Date, completedDate?: Date | null }} input
 */
export async function updateBatch(user, id, input) {
  const existing = await prisma.productionBatch.findUnique({
    where: { id },
    select: {
      id: true,
      artisanId: true,
      startDate: true,
      completedDate: true,
    },
  });

  assertOwner(Boolean(existing && existing.artisanId === user.artisanId));

  const effectiveStartDate = input.startDate !== undefined ? input.startDate : existing.startDate;
  const effectiveCompletedDate =
    input.completedDate !== undefined ? input.completedDate : existing.completedDate;

  if (effectiveCompletedDate && effectiveCompletedDate < effectiveStartDate) {
    throw new BadRequestError('Ngày hoàn thành phải lớn hơn hoặc bằng ngày bắt đầu');
  }

  const data = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.story !== undefined) data.story = input.story;
  if (input.startDate !== undefined) data.startDate = input.startDate;
  if (input.completedDate !== undefined) data.completedDate = input.completedDate;

  return prisma.productionBatch.update({
    where: { id },
    data,
    select: {
      id: true,
      batchCode: true,
      title: true,
      story: true,
      startDate: true,
      completedDate: true,
    },
  });
}

/**
 * #16 Thêm mốc nhật ký sản xuất cho lô của mình.
 * @param {{ artisanId: number }} user
 * @param {number} batchId
 * @param {{ stepOrder: number, stageName: string, description?: string | null, loggedAt?: Date, imageUrl?: string | null }} input
 */
export async function createBatchLog(user, batchId, input) {
  const batch = await prisma.productionBatch.findUnique({
    where: { id: batchId },
    select: { id: true, artisanId: true },
  });

  assertOwner(Boolean(batch && batch.artisanId === user.artisanId));

  const imageUrl = input.imageUrl ?? null;
  const thumbnailUrl = imageUrl ? thumbOf(imageUrl) : null;

  return prisma.productionLog.create({
    data: {
      batchId,
      stepOrder: input.stepOrder,
      stageName: input.stageName,
      description: input.description ?? null,
      ...(input.loggedAt !== undefined ? { loggedAt: input.loggedAt } : {}),
      imageUrl,
      thumbnailUrl,
    },
    select: LOG_SELECT,
  });
}

/**
 * #17 Sửa mốc nhật ký sản xuất (kiểm tra lô thuộc xưởng mình và mốc thuộc lô).
 * @param {{ artisanId: number }} user
 * @param {number} batchId
 * @param {number} logId
 * @param {{ stepOrder?: number, stageName?: string, description?: string | null, loggedAt?: Date, imageUrl?: string | null }} input
 */
export async function updateBatchLog(user, batchId, logId, input) {
  const existingLog = await prisma.productionLog.findFirst({
    where: { id: logId, batchId },
    select: {
      id: true,
      batch: {
        select: { artisanId: true },
      },
    },
  });

  assertOwner(Boolean(existingLog && existingLog.batch.artisanId === user.artisanId));

  const data = {};
  if (input.stepOrder !== undefined) data.stepOrder = input.stepOrder;
  if (input.stageName !== undefined) data.stageName = input.stageName;
  if (input.description !== undefined) data.description = input.description;
  if (input.loggedAt !== undefined) data.loggedAt = input.loggedAt;
  if (input.imageUrl !== undefined) {
    data.imageUrl = input.imageUrl;
    data.thumbnailUrl = input.imageUrl ? thumbOf(input.imageUrl) : null;
  }

  return prisma.productionLog.update({
    where: { id: logId },
    data,
    select: LOG_SELECT,
  });
}

/**
 * #18 Xoá mốc nhật ký sản xuất.
 * @param {{ artisanId: number }} user
 * @param {number} batchId
 * @param {number} logId
 */
export async function deleteBatchLog(user, batchId, logId) {
  const existingLog = await prisma.productionLog.findFirst({
    where: { id: logId, batchId },
    select: {
      id: true,
      batch: {
        select: { artisanId: true },
      },
    },
  });

  assertOwner(Boolean(existingLog && existingLog.batch.artisanId === user.artisanId));

  await prisma.productionLog.delete({
    where: { id: logId },
  });

  return { id: logId };
}

/**
 * #19 Landing Page Truy xuất nguồn gốc công khai khi quét QR.
 * Chỉ liệt kê sản phẩm isActive = true; vẫn tra cứu được dữ liệu lịch sử nếu hộ bị SUSPENDED.
 * @param {string} batchCode
 */
export async function getPublicTrace(batchCode) {
  const batch = await prisma.productionBatch.findUnique({
    where: { batchCode },
    select: {
      batchCode: true,
      title: true,
      story: true,
      startDate: true,
      completedDate: true,
      artisan: {
        select: {
          slug: true,
          shopName: true,
          address: true,
          craftSpecialty: true,
          verifiedAt: true,
        },
      },
      logs: {
        orderBy: { stepOrder: 'asc' },
        select: LOG_SELECT,
      },
      products: {
        where: { isActive: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          images: true,
        },
      },
    },
  });

  if (!batch) {
    throw new NotFoundError();
  }

  return {
    batchCode: batch.batchCode,
    title: batch.title,
    story: batch.story,
    startDate: batch.startDate,
    completedDate: batch.completedDate,
    artisan: {
      slug: batch.artisan.slug,
      shopName: batch.artisan.shopName,
      address: batch.artisan.address,
      craftSpecialty: batch.artisan.craftSpecialty,
      verified: batch.artisan.verifiedAt !== null,
    },
    logs: batch.logs,
    products: batch.products.map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      thumbnailUrl: getProductThumbnail(product.images),
    })),
  };
}

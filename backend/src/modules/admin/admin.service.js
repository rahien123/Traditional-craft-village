import prisma from '../../infrastructure/database/prisma.client.js';
import { BadRequestError, NotFoundError } from '../../common/errors/AppError.js';
import { ROLES, USER_STATUS } from '../../common/constants/roles.js';

/**
 * Lấy danh sách hộ gia đình để Admin kiểm duyệt.
 * Mặc định hiển thị mọi trạng thái, sắp xếp mới nhất trước.
 * @param {{ status?: string, page: number, limit: number }} query
 */
export async function listArtisansForAdmin({ status, page, limit }) {
  const where = {
    role: ROLES.ARTISAN,
    artisanProfile: { isNot: null },
    ...(status ? { status } : {}),
  };

  const skip = (page - 1) * limit;

  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: limit,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        status: true,
        createdAt: true,
        artisanProfile: {
          select: {
            id: true,
            slug: true,
            shopName: true,
            address: true,
            craftSpecialty: true,
            verifiedAt: true,
          },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const items = rows.map((row) => ({
    userId: row.id,
    email: row.email,
    fullName: row.fullName,
    phone: row.phone,
    status: row.status,
    createdAt: row.createdAt,
    verifiedAt: row.artisanProfile?.verifiedAt ?? null,
    profile: {
      id: row.artisanProfile.id,
      slug: row.artisanProfile.slug,
      shopName: row.artisanProfile.shopName,
      address: row.artisanProfile.address,
      craftSpecialty: row.artisanProfile.craftSpecialty,
    },
  }));

  return {
    items,
    meta: { page, limit, total },
  };
}

/**
 * Admin duyệt (ACTIVE) hoặc khoá (SUSPENDED) tài khoản hộ gia đình.
 * Chỉ gán verifiedAt lần đầu khi chưa xác thực; mở khoá lại không đổi verifiedAt.
 * @param {{ id: number }} adminUser
 * @param {number} userId
 * @param {string} status
 */
export async function updateArtisanStatus(adminUser, userId, status) {
  if (userId === adminUser.id) {
    throw new BadRequestError('Không thể tự thay đổi trạng thái tài khoản của chính mình');
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      artisanProfile: {
        select: {
          id: true,
          verifiedAt: true,
        },
      },
    },
  });

  if (!target || target.role !== ROLES.ARTISAN || !target.artisanProfile) {
    throw new NotFoundError();
  }

  const shouldSetVerifiedAt =
    status === USER_STATUS.ACTIVE && target.artisanProfile.verifiedAt === null;

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      status,
      ...(shouldSetVerifiedAt
        ? {
            artisanProfile: {
              update: {
                verifiedAt: new Date(),
              },
            },
          }
        : {}),
    },
    select: {
      id: true,
      status: true,
      artisanProfile: {
        select: {
          verifiedAt: true,
        },
      },
    },
  });

  return {
    userId: updated.id,
    status: updated.status,
    verifiedAt: updated.artisanProfile?.verifiedAt ?? null,
  };
}

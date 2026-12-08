import prisma from '../infrastructure/database/prisma.client.js';
import { uniqueSlug } from '../common/utils/slug.util.js';
import { ROLES, USER_STATUS } from '../common/constants/roles.js';

const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  status: true,
};

/**
 * Luồng đăng ký tài khoản hộ gia đình (ARTISAN):
 * Tạo đồng thời bản ghi User (PENDING) và ArtisanProfile trong cùng một transaction.
 * @param {{
 *   email: string,
 *   passwordHash: string,
 *   fullName: string,
 *   phone?: string | null,
 *   shopName: string,
 *   address?: string | null,
 *   craftSpecialty?: string | null
 * }} input
 * @returns {Promise<{ user: { id: number, email: string, fullName: string, phone: string | null, role: string, status: string } }>}
 */
export async function registerArtisan({
  email,
  passwordHash,
  fullName,
  phone,
  shopName,
  address,
  craftSpecialty,
}) {
  return prisma.$transaction(async (tx) => {
    const slug = await uniqueSlug(shopName, async (candidate) => {
      const existing = await tx.artisanProfile.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      return Boolean(existing);
    });

    const user = await tx.user.create({
      data: {
        email,
        passwordHash,
        fullName,
        phone: phone ?? null,
        role: ROLES.ARTISAN,
        status: USER_STATUS.PENDING,
        artisanProfile: {
          create: {
            shopName,
            slug,
            address: address ?? null,
            craftSpecialty: craftSpecialty ?? null,
          },
        },
      },
      select: USER_PUBLIC_SELECT,
    });

    return { user };
  });
}

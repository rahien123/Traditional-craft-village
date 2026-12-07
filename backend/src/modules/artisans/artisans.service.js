import prisma from '../../infrastructure/database/prisma.client.js';
import { USER_STATUS } from '../../common/constants/roles.js';
import { NotFoundError } from '../../common/errors/AppError.js';
import { assertOwner } from '../../common/utils/ownership.util.js';

const ARTISAN_DETAIL_SELECT = {
  id: true,
  slug: true,
  shopName: true,
  familyHistory: true,
  craftSpecialty: true,
  address: true,
  latitude: true,
  longitude: true,
  isOpenForVisit: true,
  openingHours: true,
  coverImage: true,
  galleryImages: true,
  certificates: true,
  verifiedAt: true,
};

/**
 * Chuẩn hoá dữ liệu hồ sơ xưởng chi tiết (dùng chung cho GET /artisans/:slug và PUT /artisans/me).
 * @param {object} artisan
 */
function toArtisanDetailBase(artisan) {
  return {
    id: artisan.id,
    slug: artisan.slug,
    shopName: artisan.shopName,
    familyHistory: artisan.familyHistory,
    craftSpecialty: artisan.craftSpecialty,
    address: artisan.address,
    latitude: artisan.latitude,
    longitude: artisan.longitude,
    isOpenForVisit: artisan.isOpenForVisit,
    openingHours: artisan.openingHours,
    coverImage: artisan.coverImage,
    galleryImages: Array.isArray(artisan.galleryImages) ? artisan.galleryImages : [],
    certificates: Array.isArray(artisan.certificates) ? artisan.certificates : [],
    verified: artisan.verifiedAt !== null,
  };
}

/**
 * #20 GET /artisans
 * Lấy danh sách rút gọn các xưởng đã duyệt (user.status = ACTIVE) cho danh sách và bản đồ số.
 * Dùng select tường minh để không trả familyHistory, galleryImages, certificates.
 * @param {{
 *   openOnly?: boolean,
 *   search?: string,
 *   page: number,
 *   limit: number
 * }} filters
 */
export async function listPublicArtisans({ openOnly, search, page, limit }) {
  // BR-02: Chỉ hiển thị hộ có tài khoản ACTIVE
  const where = {
    user: {
      status: USER_STATUS.ACTIVE,
    },
  };

  if (openOnly === true) {
    where.isOpenForVisit = true;
  }

  if (search) {
    where.OR = [
      { shopName: { contains: search, mode: 'insensitive' } },
      { craftSpecialty: { contains: search, mode: 'insensitive' } },
    ];
  }

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.artisanProfile.findMany({
      where,
      select: {
        id: true,
        slug: true,
        shopName: true,
        craftSpecialty: true,
        address: true,
        latitude: true,
        longitude: true,
        isOpenForVisit: true,
        openingHours: true,
        coverImage: true,
      },
      orderBy: [{ isOpenForVisit: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.artisanProfile.count({ where }),
  ]);

  return {
    items,
    meta: { page, limit, total },
  };
}

/**
 * #21 GET /artisans/:slug
 * Lấy chi tiết hồ sơ xưởng công khai kèm tối đa 24 sản phẩm đang hiển thị (isActive = true).
 * Xưởng không tồn tại hoặc tài khoản PENDING/SUSPENDED trả 404.
 * @param {string} slug
 */
export async function getPublicArtisanBySlug(slug) {
  const artisan = await prisma.artisanProfile.findFirst({
    where: {
      slug,
      user: {
        status: USER_STATUS.ACTIVE,
      },
    },
    select: {
      ...ARTISAN_DETAIL_SELECT,
      products: {
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          images: true,
          isUnique: true,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 24,
      },
    },
  });

  if (!artisan) {
    throw new NotFoundError();
  }

  const products = artisan.products.map((product) => {
    const images = Array.isArray(product.images) ? product.images : [];
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      thumbnailUrl: images[0]?.thumbnailUrl ?? null,
      isUnique: product.isUnique,
      artisan: {
        id: artisan.id,
        slug: artisan.slug,
        shopName: artisan.shopName,
      },
    };
  });

  return {
    ...toArtisanDetailBase(artisan),
    products,
  };
}

/**
 * #22 PUT /artisans/me
 * Cập nhật hồ sơ xưởng của chính nghệ nhân đang đăng nhập.
 * Đổi shopName không đổi slug; không cho phép sửa slug hay verifiedAt.
 * @param {number | undefined} artisanId
 * @param {object} input
 */
export async function updateMyArtisanProfile(artisanId, input) {
  assertOwner(Boolean(artisanId));

  const data = {};
  const allowedFields = [
    'shopName',
    'familyHistory',
    'craftSpecialty',
    'address',
    'latitude',
    'longitude',
    'isOpenForVisit',
    'openingHours',
    'coverImage',
    'galleryImages',
    'certificates',
  ];

  for (const field of allowedFields) {
    if (input[field] !== undefined) {
      data[field] = input[field];
    }
  }

  const updated = await prisma.artisanProfile.update({
    where: { id: artisanId },
    data,
    select: ARTISAN_DETAIL_SELECT,
  });

  return toArtisanDetailBase(updated);
}

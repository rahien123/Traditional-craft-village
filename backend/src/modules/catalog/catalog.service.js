import prisma from '../../infrastructure/database/prisma.client.js';
import { USER_STATUS } from '../../common/constants/roles.js';
import { NotFoundError } from '../../common/errors/AppError.js';

/**
 * Chuyển bản ghi sản phẩm sang dạng thẻ rút gọn (ProductCard) cho danh sách công khai.
 * Ảnh đại diện dùng thumbnailUrl của ảnh đầu tiên để tối ưu băng thông lưới sản phẩm.
 * @param {object} product
 */
function toProductCard(product) {
  const images = Array.isArray(product.images) ? product.images : [];
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    price: product.price,
    thumbnailUrl: images[0]?.thumbnailUrl ?? null,
    isUnique: product.isUnique,
    artisan: {
      id: product.artisan.id,
      slug: product.artisan.slug,
      shopName: product.artisan.shopName,
    },
  };
}

/**
 * #23 GET /categories
 * Lấy toàn bộ danh sách phân loại sản phẩm, sắp theo tên tăng dần (không phân trang).
 */
export async function listCategories() {
  return prisma.category.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
    },
    orderBy: { name: 'asc' },
  });
}

/**
 * #24 GET /products
 * Lấy danh sách sản phẩm công khai (isActive = true và xưởng thuộc tài khoản ACTIVE).
 * @param {{
 *   artisanId?: number,
 *   categoryId?: number,
 *   search?: string,
 *   isUnique?: boolean,
 *   page: number,
 *   limit: number
 * }} filters
 */
export async function listPublicProducts({
  artisanId,
  categoryId,
  search,
  isUnique,
  page,
  limit,
}) {
  // BR-02: Chỉ hiển thị sản phẩm đang hiện của các hộ đã được duyệt (ACTIVE)
  const where = {
    isActive: true,
    artisan: {
      user: {
        status: USER_STATUS.ACTIVE,
      },
    },
  };

  if (artisanId !== undefined) {
    where.artisanId = artisanId;
  }

  if (categoryId !== undefined) {
    where.categoryId = categoryId;
  }

  if (search) {
    where.name = {
      contains: search,
      mode: 'insensitive',
    };
  }

  // Theo docs/06: isUnique=true mới lọc sản phẩm độc bản; vắng hoặc false thì không lọc
  if (isUnique === true) {
    where.isUnique = true;
  }

  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        images: true,
        isUnique: true,
        artisan: {
          select: {
            id: true,
            slug: true,
            shopName: true,
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items: products.map(toProductCard),
    meta: { page, limit, total },
  };
}

/**
 * #26 GET /products/:slug
 * Lấy chi tiết sản phẩm công khai kèm thông tin phân loại, xưởng và lô truy xuất (nếu có).
 * Sản phẩm đã ẩn hoặc xưởng không còn ACTIVE sẽ trả 404.
 * @param {string} slug
 */
export async function getPublicProductBySlug(slug) {
  const product = await prisma.product.findFirst({
    where: {
      slug,
      isActive: true,
      artisan: {
        user: {
          status: USER_STATUS.ACTIVE,
        },
      },
    },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      description: true,
      images: true,
      isUnique: true,
      isActive: true,
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      artisan: {
        select: {
          id: true,
          slug: true,
          shopName: true,
          address: true,
          coverImage: true,
        },
      },
      batch: {
        select: {
          batchCode: true,
          title: true,
        },
      },
    },
  });

  if (!product) {
    throw new NotFoundError();
  }

  return {
    ...product,
    images: Array.isArray(product.images) ? product.images : [],
  };
}

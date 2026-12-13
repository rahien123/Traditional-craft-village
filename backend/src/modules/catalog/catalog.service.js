import prisma from '../../infrastructure/database/prisma.client.js';
import { USER_STATUS } from '../../common/constants/roles.js';
import { BadRequestError, NotFoundError } from '../../common/errors/AppError.js';
import { assertOwner } from '../../common/utils/ownership.util.js';
import { uniqueSlug } from '../../common/utils/slug.util.js';

const PRODUCT_DETAIL_SELECT = {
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
};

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
 * Chuẩn hoá dữ liệu chi tiết sản phẩm (#26, #27, #28).
 * @param {object} product
 */
function toProductDetail(product) {
  return {
    ...product,
    images: Array.isArray(product.images) ? product.images : [],
  };
}

/**
 * Kiểm tra categoryId có tồn tại trong DB hay không; sai ném 400 theo docs/06.
 * @param {number} categoryId
 */
async function ensureCategoryExists(categoryId) {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });
  if (!category) {
    throw new BadRequestError('Dữ liệu tham chiếu không tồn tại');
  }
}

/**
 * Kiểm tra batchId có thuộc về đúng xưởng hiện tại hay không (BR-04); sai ném 404.
 * @param {number} batchId
 * @param {number} artisanId
 */
async function ensureBatchOwnedByArtisan(batchId, artisanId) {
  const batch = await prisma.productionBatch.findUnique({
    where: { id: batchId },
    select: { id: true, artisanId: true },
  });
  assertOwner(Boolean(batch) && batch.artisanId === artisanId);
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
 */
export async function listPublicProducts({ artisanId, categoryId, search, isUnique, page, limit }) {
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
 * #25 GET /products/me
 * Lấy toàn bộ sản phẩm của xưởng đang đăng nhập (kể cả sản phẩm đã ẩn) kèm đầy đủ trường sửa.
 * @param {number | undefined} artisanId
 * @param {{ page: number, limit: number, isActive?: boolean }} filters
 */
export async function listMyProducts(artisanId, { page, limit, isActive }) {
  assertOwner(Boolean(artisanId));

  const where = { artisanId };
  if (isActive !== undefined) where.isActive = isActive;
  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        description: true,
        images: true,
        isUnique: true,
        isActive: true,
        categoryId: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        batchId: true,
        batch: {
          select: {
            id: true,
            batchCode: true,
            title: true,
          },
        },
        createdAt: true,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items: products.map((product) => ({
      ...product,
      images: Array.isArray(product.images) ? product.images : [],
    })),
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
    select: PRODUCT_DETAIL_SELECT,
  });

  if (!product) {
    throw new NotFoundError();
  }

  return toProductDetail(product);
}

/**
 * Kiểm tra lỗi Prisma P2002 có phải do đụng unique constraint trên cột slug hay không.
 * @param {unknown} err
 */
function isSlugUniqueConflict(err) {
  if (!err || err.code !== 'P2002') {
    return false;
  }
  const target = Array.isArray(err.meta?.target)
    ? err.meta.target.join(',')
    : String(err.meta?.target || '');
  return target.includes('slug');
}

/**
 * #27 POST /products
 * Đăng sản phẩm mới thuộc xưởng hiện tại.
 * Kiểm tra song song categoryId tồn tại (400) và batchId thuộc cùng xưởng (404).
 * Thử lại tối đa 3 lần nếu hai request song song sinh trùng slug (P2002).
 * @param {number | undefined} artisanId
 * @param {object} input
 */
export async function createProduct(artisanId, input) {
  assertOwner(Boolean(artisanId));

  const checks = [ensureCategoryExists(input.categoryId)];
  if (input.batchId !== undefined && input.batchId !== null) {
    checks.push(ensureBatchOwnedByArtisan(input.batchId, artisanId));
  }
  await Promise.all(checks);

  const MAX_SLUG_RETRIES = 3;
  for (let attempt = 1; attempt <= MAX_SLUG_RETRIES; attempt += 1) {
    const slug = await uniqueSlug(input.name, async (candidate) => {
      const existing = await prisma.product.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      return Boolean(existing);
    });

    try {
      const created = await prisma.product.create({
        data: {
          artisanId,
          categoryId: input.categoryId,
          batchId: input.batchId ?? null,
          name: input.name,
          slug,
          price: input.price,
          description: input.description ?? null,
          images: input.images,
          isUnique: input.isUnique ?? false,
        },
        select: PRODUCT_DETAIL_SELECT,
      });

      return toProductDetail(created);
    } catch (err) {
      if (isSlugUniqueConflict(err) && attempt < MAX_SLUG_RETRIES) {
        continue;
      }
      throw err;
    }
  }
}

/**
 * #28 PUT /products/:id
 * Cập nhật sản phẩm của xưởng mình (hỗ trợ bật lại isActive: true và gỡ lô batchId: null).
 * Đổi name không đổi slug để tránh gãy đường dẫn đã chia sẻ.
 * Khoá điều kiện artisanId ở cả tầng ứng dụng lẫn SQL WHERE (defense-in-depth).
 * @param {number | undefined} artisanId
 * @param {number} productId
 * @param {object} input
 */
export async function updateProduct(artisanId, productId, input) {
  assertOwner(Boolean(artisanId));

  const existing = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, artisanId: true },
  });
  assertOwner(Boolean(existing) && existing.artisanId === artisanId);

  const checks = [];
  if (input.categoryId !== undefined) {
    checks.push(ensureCategoryExists(input.categoryId));
  }
  if (input.batchId !== undefined && input.batchId !== null) {
    checks.push(ensureBatchOwnedByArtisan(input.batchId, artisanId));
  }
  if (checks.length > 0) {
    await Promise.all(checks);
  }

  const data = {};
  const allowedFields = [
    'name',
    'categoryId',
    'price',
    'description',
    'images',
    'isUnique',
    'batchId',
    'isActive',
  ];

  for (const field of allowedFields) {
    if (input[field] !== undefined) {
      data[field] = input[field];
    }
  }

  const updated = await prisma.product.update({
    where: { id: productId, artisanId },
    data,
    select: PRODUCT_DETAIL_SELECT,
  });

  return toProductDetail(updated);
}

/**
 * #29 DELETE /products/:id
 * Ẩn mềm sản phẩm (isActive = false), không xoá cứng để bảo toàn lịch sử (BR-05).
 * Khoá điều kiện artisanId ở cả tầng ứng dụng lẫn SQL WHERE (defense-in-depth).
 * @param {number | undefined} artisanId
 * @param {number} productId
 */
export async function hideProduct(artisanId, productId) {
  assertOwner(Boolean(artisanId));

  const existing = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, artisanId: true },
  });
  assertOwner(Boolean(existing) && existing.artisanId === artisanId);

  return prisma.product.update({
    where: { id: productId, artisanId },
    data: { isActive: false },
    select: {
      id: true,
      isActive: true,
    },
  });
}

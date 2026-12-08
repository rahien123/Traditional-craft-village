import prisma from '../../infrastructure/database/prisma.client.js';
import { NotFoundError } from '../../common/errors/AppError.js';
import { uniqueSlug } from '../../common/utils/slug.util.js';

const NEWS_SELECT = {
  id: true,
  title: true,
  slug: true,
  category: true,
  content: true,
  imageUrl: true,
  publishedAt: true,
  author: {
    select: {
      fullName: true,
    },
  },
};

/**
 * Lấy danh sách tin tức cộng đồng (có lọc chuyên mục và phân trang).
 * @param {{ category?: string, page: number, limit: number }} query
 */
export async function listNews({ category, page, limit }) {
  const where = category ? { category } : {};
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.news.findMany({
      where,
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      skip,
      take: limit,
      select: NEWS_SELECT,
    }),
    prisma.news.count({ where }),
  ]);

  return {
    items,
    meta: { page, limit, total },
  };
}

/**
 * Admin đăng bài viết tin tức mới (tự sinh slug duy nhất).
 * @param {{ id: number }} adminUser
 * @param {{ title: string, category: string, content: string, imageUrl?: string | null }} input
 */
export async function createNews(adminUser, input) {
  const slug = await uniqueSlug(input.title, async (candidate) => {
    const existing = await prisma.news.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    return Boolean(existing);
  });

  return prisma.news.create({
    data: {
      authorId: adminUser.id,
      title: input.title,
      slug,
      category: input.category,
      content: input.content,
      imageUrl: input.imageUrl ?? null,
    },
    select: NEWS_SELECT,
  });
}

/**
 * Admin cập nhật bài viết tin tức (đổi tiêu đề không đổi slug).
 * @param {number} id
 * @param {{ title?: string, category?: string, content?: string, imageUrl?: string | null }} input
 */
export async function updateNews(id, input) {
  const existing = await prisma.news.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new NotFoundError();
  }

  const data = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.category !== undefined) data.category = input.category;
  if (input.content !== undefined) data.content = input.content;
  if (input.imageUrl !== undefined) data.imageUrl = input.imageUrl;

  return prisma.news.update({
    where: { id },
    data,
    select: NEWS_SELECT,
  });
}

/**
 * Admin xoá bài viết tin tức.
 * @param {number} id
 */
export async function deleteNews(id) {
  const existing = await prisma.news.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new NotFoundError();
  }

  await prisma.news.delete({
    where: { id },
  });

  return { id };
}

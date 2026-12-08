import { z } from 'zod';

export const NEWS_CATEGORIES = ['MATERIAL_PRICE', 'POWER_OUTAGE', 'SUPPORT_POLICY', 'GENERAL'];
const FULL_IMAGE_URL_REGEX = /^\/uploads\/full\/[0-9a-f-]+\.webp$/;

const newsCategoryEnum = z.enum(NEWS_CATEGORIES, {
  errorMap: () => ({
    message:
      'Chuyên mục tin tức chỉ nhận MATERIAL_PRICE, POWER_OUTAGE, SUPPORT_POLICY hoặc GENERAL',
  }),
});

const newsImageUrlSchema = z
  .string()
  .regex(FULL_IMAGE_URL_REGEX, 'Đường dẫn ảnh phải là ảnh đã tải lên hệ thống');

/**
 * Validate query cho #8 GET /news.
 */
export const listNewsQuerySchema = z.object({
  category: newsCategoryEnum.optional(),
  page: z.coerce
    .number({ invalid_type_error: 'Số trang phải là số nguyên dương' })
    .int('Số trang phải là số nguyên dương')
    .min(1, 'Số trang phải từ 1 trở lên')
    .default(1),
  limit: z.coerce
    .number({ invalid_type_error: 'Giới hạn trang phải là số nguyên' })
    .int('Giới hạn trang phải là số nguyên')
    .min(1, 'Giới hạn tối thiểu là 1')
    .max(50, 'Giới hạn tối đa là 50')
    .default(10),
});

/**
 * Validate params :id cho #10 PUT /news/:id và #11 DELETE /news/:id.
 */
export const newsIdParamsSchema = z.object({
  id: z.coerce
    .number({ invalid_type_error: 'Mã tin tức phải là số nguyên dương' })
    .int('Mã tin tức phải là số nguyên dương')
    .positive('Mã tin tức phải là số nguyên dương'),
});

/**
 * Validate body cho #9 POST /news.
 */
export const createNewsBodySchema = z
  .object({
    title: z
      .string({ required_error: 'Tiêu đề tin tức là bắt buộc' })
      .trim()
      .min(2, 'Tiêu đề tin tức phải từ 2 đến 120 ký tự')
      .max(120, 'Tiêu đề tin tức phải từ 2 đến 120 ký tự'),
    category: newsCategoryEnum,
    content: z
      .string({ required_error: 'Nội dung tin tức là bắt buộc' })
      .trim()
      .min(1, 'Nội dung tin tức không được để trống')
      .max(20000, 'Nội dung tin tức tối đa 20000 ký tự'),
    imageUrl: newsImageUrlSchema.nullish(),
  })
  .strict();

/**
 * Validate body cho #10 PUT /news/:id.
 * Yêu cầu ít nhất 1 trường để cập nhật; imageUrl có thể là null để gỡ ảnh.
 */
export const updateNewsBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Tiêu đề tin tức phải từ 2 đến 120 ký tự')
      .max(120, 'Tiêu đề tin tức phải từ 2 đến 120 ký tự')
      .optional(),
    category: newsCategoryEnum.optional(),
    content: z
      .string()
      .trim()
      .min(1, 'Nội dung tin tức không được để trống')
      .max(20000, 'Nội dung tin tức tối đa 20000 ký tự')
      .optional(),
    imageUrl: newsImageUrlSchema.nullish(),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'Cần cung cấp ít nhất một trường để cập nhật',
  });

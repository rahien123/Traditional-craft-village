import { z } from 'zod';

/**
 * Validate query lọc & phân trang cho GET /products (công khai).
 * Lưu ý: validate.middleware.js đã loại bỏ các key có giá trị chuỗi rỗng "" trước khi parse.
 */
export const listProductsQuerySchema = z.object({
  artisanId: z.coerce
    .number({ invalid_type_error: 'Mã xưởng phải là số nguyên dương' })
    .int('Mã xưởng phải là số nguyên dương')
    .positive('Mã xưởng phải là số nguyên dương')
    .optional(),
  categoryId: z.coerce
    .number({ invalid_type_error: 'Mã phân loại phải là số nguyên dương' })
    .int('Mã phân loại phải là số nguyên dương')
    .positive('Mã phân loại phải là số nguyên dương')
    .optional(),
  search: z.string().trim().max(200, 'Từ khoá tìm kiếm tối đa 200 ký tự').optional(),
  isUnique: z
    .enum(['true', 'false'], {
      errorMap: () => ({ message: 'Giá trị lọc độc bản chỉ chấp nhận true hoặc false' }),
    })
    .transform((val) => val === 'true')
    .optional(),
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
    .default(12),
});

/**
 * Validate tham số :slug cho GET /products/:slug.
 */
export const productSlugParamsSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Slug sản phẩm không hợp lệ')
    .max(120, 'Slug sản phẩm tối đa 120 ký tự'),
});

import { z } from 'zod';

/**
 * Validate query lọc & phân trang cho GET /artisans (dùng chung cho danh sách & bản đồ số).
 * Mặc định limit = 50 để bản đồ lấy trọn danh sách xưởng trong một lượt.
 */
export const listArtisansQuerySchema = z.object({
  openOnly: z
    .enum(['true', 'false'], {
      errorMap: () => ({ message: 'Giá trị lọc đang mở cửa chỉ chấp nhận true hoặc false' }),
    })
    .transform((val) => val === 'true')
    .optional(),
  search: z.string().trim().max(200, 'Từ khoá tìm kiếm tối đa 200 ký tự').optional(),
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
    .default(50),
});

/**
 * Validate tham số :slug cho GET /artisans/:slug.
 */
export const artisanSlugParamsSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Slug xưởng không hợp lệ')
    .max(120, 'Slug xưởng tối đa 120 ký tự'),
});

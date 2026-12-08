import { z } from 'zod';
import { USER_STATUS } from '../../common/constants/roles.js';

/**
 * Validate query cho #6 GET /admin/artisans.
 */
export const listAdminArtisansQuerySchema = z.object({
  status: z
    .enum([USER_STATUS.PENDING, USER_STATUS.ACTIVE, USER_STATUS.SUSPENDED], {
      errorMap: () => ({ message: 'Trạng thái lọc chỉ chấp nhận PENDING, ACTIVE hoặc SUSPENDED' }),
    })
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
    .default(10),
});

/**
 * Validate params :userId cho #7 PATCH /admin/artisans/:userId/status.
 */
export const adminArtisanUserIdParamsSchema = z.object({
  userId: z.coerce
    .number({ invalid_type_error: 'Mã người dùng phải là số nguyên dương' })
    .int('Mã người dùng phải là số nguyên dương')
    .positive('Mã người dùng phải là số nguyên dương'),
});

/**
 * Validate body cho #7 PATCH /admin/artisans/:userId/status.
 * Chỉ nhận ACTIVE (duyệt/mở khoá) hoặc SUSPENDED (khoá).
 */
export const updateArtisanStatusBodySchema = z
  .object({
    status: z.enum([USER_STATUS.ACTIVE, USER_STATUS.SUSPENDED], {
      errorMap: () => ({ message: 'Trạng thái cập nhật chỉ chấp nhận ACTIVE hoặc SUSPENDED' }),
    }),
  })
  .strict();

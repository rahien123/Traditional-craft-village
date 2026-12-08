import { z } from 'zod';

const FULL_IMAGE_URL_REGEX = /^\/uploads\/full\/[0-9a-f-]+\.webp$/;

/**
 * Date validator an toàn cho Zod 3:
 * Tránh bẫy z.coerce.date().safeParse(null) trả về 1970-01-01 trong Zod 3.
 */
const strictDateSchema = z
  .union([z.string().trim().min(1, 'Ngày tháng không hợp lệ'), z.date()], {
    errorMap: () => ({ message: 'Ngày tháng không hợp lệ' }),
  })
  .pipe(z.coerce.date({ invalid_type_error: 'Ngày tháng không hợp lệ' }));

const fullImageUrlSchema = z
  .string()
  .regex(FULL_IMAGE_URL_REGEX, 'Đường dẫn ảnh phải là ảnh đã tải lên hệ thống');

const positiveId = (label) =>
  z.coerce
    .number({ invalid_type_error: `${label} phải là số nguyên dương` })
    .int(`${label} phải là số nguyên dương`)
    .positive(`${label} phải là số nguyên dương`);

export const batchIdParamsSchema = z.object({
  id: positiveId('Mã lô sản xuất'),
});

export const batchLogParamsSchema = z.object({
  id: positiveId('Mã lô sản xuất'),
  logId: positiveId('Mã mốc nhật ký'),
});

export const traceBatchCodeParamsSchema = z.object({
  batchCode: z
    .string()
    .trim()
    .min(1, 'Mã lô truy xuất không hợp lệ')
    .max(120, 'Mã lô truy xuất tối đa 120 ký tự'),
});

/**
 * Validate body cho #13 POST /batches.
 */
export const createBatchBodySchema = z
  .object({
    title: z
      .string({ required_error: 'Tên lô sản xuất là bắt buộc' })
      .trim()
      .min(2, 'Tên lô sản xuất phải từ 2 đến 120 ký tự')
      .max(120, 'Tên lô sản xuất phải từ 2 đến 120 ký tự'),
    story: z.string().trim().max(5000, 'Câu chuyện lô tối đa 5000 ký tự').nullish(),
    startDate: strictDateSchema,
    completedDate: strictDateSchema.nullish(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.completedDate && data.completedDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Ngày hoàn thành phải lớn hơn hoặc bằng ngày bắt đầu',
        path: ['completedDate'],
      });
    }
  });

/**
 * Validate body cho #15 PUT /batches/:id.
 */
export const updateBatchBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Tên lô sản xuất phải từ 2 đến 120 ký tự')
      .max(120, 'Tên lô sản xuất phải từ 2 đến 120 ký tự')
      .optional(),
    story: z.string().trim().max(5000, 'Câu chuyện lô tối đa 5000 ký tự').nullish(),
    startDate: strictDateSchema.optional(),
    completedDate: strictDateSchema.nullish(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!Object.values(data).some((val) => val !== undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Cần cung cấp ít nhất một trường để cập nhật',
      });
      return;
    }

    if (data.startDate && data.completedDate && data.completedDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Ngày hoàn thành phải lớn hơn hoặc bằng ngày bắt đầu',
        path: ['completedDate'],
      });
    }
  });

/**
 * Validate body cho #16 POST /batches/:id/logs.
 */
export const createLogBodySchema = z
  .object({
    stepOrder: z
      .number({
        required_error: 'Thứ tự bước là bắt buộc',
        invalid_type_error: 'Thứ tự bước phải là số nguyên từ 1 đến 100',
      })
      .int('Thứ tự bước phải là số nguyên từ 1 đến 100')
      .min(1, 'Thứ tự bước phải từ 1 đến 100')
      .max(100, 'Thứ tự bước phải từ 1 đến 100'),
    stageName: z
      .string({ required_error: 'Tên công đoạn là bắt buộc' })
      .trim()
      .min(1, 'Tên công đoạn không được để trống')
      .max(200, 'Tên công đoạn tối đa 200 ký tự'),
    description: z.string().trim().max(5000, 'Mô tả công đoạn tối đa 5000 ký tự').nullish(),
    loggedAt: strictDateSchema.optional(),
    imageUrl: fullImageUrlSchema.nullish(),
  })
  .strict();

/**
 * Validate body cho #17 PUT /batches/:id/logs/:logId.
 */
export const updateLogBodySchema = z
  .object({
    stepOrder: z
      .number({ invalid_type_error: 'Thứ tự bước phải là số nguyên từ 1 đến 100' })
      .int('Thứ tự bước phải là số nguyên từ 1 đến 100')
      .min(1, 'Thứ tự bước phải từ 1 đến 100')
      .max(100, 'Thứ tự bước phải từ 1 đến 100')
      .optional(),
    stageName: z
      .string()
      .trim()
      .min(1, 'Tên công đoạn không được để trống')
      .max(200, 'Tên công đoạn tối đa 200 ký tự')
      .optional(),
    description: z.string().trim().max(5000, 'Mô tả công đoạn tối đa 5000 ký tự').nullish(),
    loggedAt: strictDateSchema.optional(),
    imageUrl: fullImageUrlSchema.nullish(),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'Cần cung cấp ít nhất một trường để cập nhật',
  });

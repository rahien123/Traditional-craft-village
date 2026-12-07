import { z } from 'zod';
import { thumbOf } from '../../common/utils/image.util.js';

const FULL_IMAGE_URL_REGEX = /^\/uploads\/full\/[0-9a-f-]+\.webp$/;

const fullImageUrlSchema = z
  .string()
  .regex(FULL_IMAGE_URL_REGEX, 'Đường dẫn ảnh phải là ảnh đã tải lên hệ thống');

const galleryImageSchema = z
  .object({
    url: fullImageUrlSchema,
    thumbnailUrl: z.string(),
  })
  .strict()
  .refine((img) => img.thumbnailUrl === thumbOf(img.url), {
    message: 'Đường dẫn ảnh thu nhỏ không khớp với ảnh gốc',
    path: ['thumbnailUrl'],
  });

const certificateSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Tên chứng nhận phải từ 2 đến 120 ký tự')
      .max(120, 'Tên chứng nhận phải từ 2 đến 120 ký tự'),
    issuer: z
      .string()
      .trim()
      .min(2, 'Đơn vị cấp phải từ 2 đến 120 ký tự')
      .max(120, 'Đơn vị cấp phải từ 2 đến 120 ký tự'),
    imageUrl: fullImageUrlSchema
      .nullable()
      .optional()
      .transform((val) => val ?? null),
  })
  .strict();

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
  slug: z.string().trim().min(1, 'Slug xưởng không hợp lệ').max(120, 'Slug xưởng tối đa 120 ký tự'),
});

/**
 * Validate body cho #22 PUT /artisans/me.
 * - .strict() chặn các trường lạ (bao gồm slug, verifiedAt).
 * - Yêu cầu ít nhất 1 trường hợp lệ.
 * - latitude và longitude bắt buộc đi theo cặp (cùng là số, cùng là null để xoá, hoặc cùng bỏ qua).
 */
export const updateMyArtisanProfileSchema = z
  .object({
    shopName: z
      .string()
      .trim()
      .min(2, 'Tên xưởng phải từ 2 đến 120 ký tự')
      .max(120, 'Tên xưởng phải từ 2 đến 120 ký tự')
      .optional(),
    familyHistory: z.string().trim().max(5000, 'Lịch sử gia đình tối đa 5000 ký tự').nullish(),
    craftSpecialty: z.string().trim().max(200, 'Ngành nghề chuyên môn tối đa 200 ký tự').nullish(),
    address: z.string().trim().max(200, 'Địa chỉ tối đa 200 ký tự').nullish(),
    latitude: z
      .number({ invalid_type_error: 'Vĩ độ phải là số hợp lệ' })
      .finite('Vĩ độ phải là số hợp lệ')
      .min(-90, 'Vĩ độ phải nằm trong khoảng [-90, 90]')
      .max(90, 'Vĩ độ phải nằm trong khoảng [-90, 90]')
      .nullish(),
    longitude: z
      .number({ invalid_type_error: 'Kinh độ phải là số hợp lệ' })
      .finite('Kinh độ phải là số hợp lệ')
      .min(-180, 'Kinh độ phải nằm trong khoảng [-180, 180]')
      .max(180, 'Kinh độ phải nằm trong khoảng [-180, 180]')
      .nullish(),
    isOpenForVisit: z
      .boolean({ invalid_type_error: 'Trạng thái mở cửa phải là boolean' })
      .optional(),
    openingHours: z.string().trim().max(200, 'Giờ mở cửa tối đa 200 ký tự').nullish(),
    coverImage: fullImageUrlSchema.nullish(),
    galleryImages: z
      .array(galleryImageSchema)
      .max(20, 'Bộ sưu tập xưởng tối đa 20 ảnh')
      .refine((imgs) => new Set(imgs.map((img) => img.url)).size === imgs.length, {
        message: 'Bộ sưu tập xưởng không được chứa ảnh trùng lặp',
      })
      .optional(),
    certificates: z
      .array(certificateSchema)
      .max(10, 'Danh sách chứng nhận tối đa 10 mục')
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!Object.values(data).some((val) => val !== undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Cần cung cấp ít nhất một trường để cập nhật',
      });
    }

    const hasLat = data.latitude !== undefined;
    const hasLng = data.longitude !== undefined;

    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Vĩ độ và kinh độ phải được gửi đồng thời',
        path: [hasLat ? 'longitude' : 'latitude'],
      });
      return;
    }

    if (hasLat && hasLng && (data.latitude === null) !== (data.longitude === null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Vĩ độ và kinh độ phải cùng là số hoặc cùng là null để xoá toạ độ',
        path: [data.latitude === null ? 'latitude' : 'longitude'],
      });
    }
  });

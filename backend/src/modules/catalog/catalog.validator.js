import { z } from 'zod';
import { thumbOf } from '../../common/utils/image.util.js';

const FULL_IMAGE_URL_REGEX = /^\/uploads\/full\/[0-9a-f-]+\.webp$/;
const MAX_PRICE_VND = 2_000_000_000;

const productImageSchema = z
  .object({
    url: z.string().regex(FULL_IMAGE_URL_REGEX, 'Đường dẫn ảnh phải là ảnh đã tải lên hệ thống'),
    thumbnailUrl: z.string(),
  })
  .strict()
  .refine((img) => img.thumbnailUrl === thumbOf(img.url), {
    message: 'Đường dẫn ảnh thu nhỏ không khớp với ảnh gốc',
    path: ['thumbnailUrl'],
  });

/**
 * Validate query lọc & phân trang cho #24 GET /products (công khai).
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
 * Validate query phân trang cho #25 GET /products/me.
 */
export const listMyProductsQuerySchema = z.object({
  isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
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
 * Validate tham số :slug cho #26 GET /products/:slug.
 */
export const productSlugParamsSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Slug sản phẩm không hợp lệ')
    .max(120, 'Slug sản phẩm tối đa 120 ký tự'),
});

/**
 * Validate tham số :id cho #28 PUT /products/:id và #29 DELETE /products/:id.
 */
export const productIdParamsSchema = z.object({
  id: z.coerce
    .number({ invalid_type_error: 'Mã sản phẩm phải là số nguyên dương' })
    .int('Mã sản phẩm phải là số nguyên dương')
    .positive('Mã sản phẩm phải là số nguyên dương'),
});

/**
 * Validate body cho #27 POST /products.
 */
export const createProductBodySchema = z
  .object({
    name: z
      .string({ required_error: 'Tên sản phẩm là bắt buộc' })
      .trim()
      .min(2, 'Tên sản phẩm phải từ 2 đến 120 ký tự')
      .max(120, 'Tên sản phẩm phải từ 2 đến 120 ký tự'),
    categoryId: z
      .number({
        required_error: 'Phân loại sản phẩm là bắt buộc',
        invalid_type_error: 'Mã phân loại phải là số nguyên dương',
      })
      .int('Mã phân loại phải là số nguyên dương')
      .positive('Mã phân loại phải là số nguyên dương'),
    price: z
      .number({
        required_error: 'Giá sản phẩm là bắt buộc',
        invalid_type_error: 'Giá sản phẩm phải là số nguyên VND',
      })
      .int('Giá sản phẩm phải là số nguyên VND')
      .min(1, 'Giá sản phẩm phải lớn hơn 0')
      .max(MAX_PRICE_VND, 'Giá sản phẩm tối đa 2.000.000.000 VND'),
    description: z.string().trim().max(5000, 'Mô tả sản phẩm tối đa 5000 ký tự').nullish(),
    images: z
      .array(productImageSchema, { required_error: 'Sản phẩm phải có ít nhất 1 ảnh' })
      .min(1, 'Sản phẩm phải có ít nhất 1 ảnh')
      .max(10, 'Sản phẩm có tối đa 10 ảnh')
      .refine((imgs) => new Set(imgs.map((img) => img.url)).size === imgs.length, {
        message: 'Danh sách ảnh sản phẩm không được chứa ảnh trùng lặp',
      }),
    isUnique: z.boolean({ invalid_type_error: 'Trường độc bản phải là boolean' }).optional(),
    batchId: z
      .number({ invalid_type_error: 'Mã lô sản xuất phải là số nguyên dương' })
      .int('Mã lô sản xuất phải là số nguyên dương')
      .positive('Mã lô sản xuất phải là số nguyên dương')
      .nullish(),
  })
  .strict();

/**
 * Validate body cho #28 PUT /products/:id.
 * Yêu cầu ít nhất 1 trường; hỗ trợ bật/ẩn (isActive) và gỡ lô (batchId: null).
 */
export const updateProductBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Tên sản phẩm phải từ 2 đến 120 ký tự')
      .max(120, 'Tên sản phẩm phải từ 2 đến 120 ký tự')
      .optional(),
    categoryId: z
      .number({ invalid_type_error: 'Mã phân loại phải là số nguyên dương' })
      .int('Mã phân loại phải là số nguyên dương')
      .positive('Mã phân loại phải là số nguyên dương')
      .optional(),
    price: z
      .number({ invalid_type_error: 'Giá sản phẩm phải là số nguyên VND' })
      .int('Giá sản phẩm phải là số nguyên VND')
      .min(1, 'Giá sản phẩm phải lớn hơn 0')
      .max(MAX_PRICE_VND, 'Giá sản phẩm tối đa 2.000.000.000 VND')
      .optional(),
    description: z.string().trim().max(5000, 'Mô tả sản phẩm tối đa 5000 ký tự').nullish(),
    images: z
      .array(productImageSchema)
      .min(1, 'Sản phẩm phải có ít nhất 1 ảnh')
      .max(10, 'Sản phẩm có tối đa 10 ảnh')
      .refine((imgs) => new Set(imgs.map((img) => img.url)).size === imgs.length, {
        message: 'Danh sách ảnh sản phẩm không được chứa ảnh trùng lặp',
      })
      .optional(),
    isUnique: z.boolean({ invalid_type_error: 'Trường độc bản phải là boolean' }).optional(),
    batchId: z
      .number({ invalid_type_error: 'Mã lô sản xuất phải là số nguyên dương' })
      .int('Mã lô sản xuất phải là số nguyên dương')
      .positive('Mã lô sản xuất phải là số nguyên dương')
      .nullish(),
    isActive: z.boolean({ invalid_type_error: 'Trạng thái hiển thị phải là boolean' }).optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'Cần cung cấp ít nhất một trường để cập nhật',
  });

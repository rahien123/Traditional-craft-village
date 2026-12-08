import { z } from 'zod';
import { ROLES } from '../../common/constants/roles.js';

const PHONE_REGEX = /^(0|\+84)\d{9,10}$/;

const commonRegisterFields = {
  email: z
    .string({ required_error: 'Email là bắt buộc' })
    .trim()
    .toLowerCase()
    .email('Email không hợp lệ')
    .max(120, 'Email tối đa 120 ký tự'),
  password: z
    .string({ required_error: 'Mật khẩu là bắt buộc' })
    .min(8, 'Mật khẩu phải từ 8 đến 72 ký tự')
    .max(72, 'Mật khẩu phải từ 8 đến 72 ký tự'),
  fullName: z
    .string({ required_error: 'Họ tên là bắt buộc' })
    .trim()
    .min(2, 'Họ tên phải từ 2 đến 120 ký tự')
    .max(120, 'Họ tên phải từ 2 đến 120 ký tự'),
  phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Số điện thoại không đúng định dạng Việt Nam')
    .nullish(),
};

const buyerRegisterSchema = z
  .object({
    ...commonRegisterFields,
    role: z.literal(ROLES.BUYER),
  })
  .strict();

const artisanRegisterSchema = z
  .object({
    ...commonRegisterFields,
    role: z.literal(ROLES.ARTISAN),
    shopName: z
      .string({ required_error: 'Tên xưởng là bắt buộc' })
      .trim()
      .min(2, 'Tên xưởng phải từ 2 đến 120 ký tự')
      .max(120, 'Tên xưởng phải từ 2 đến 120 ký tự'),
    address: z.string().trim().max(200, 'Địa chỉ tối đa 200 ký tự').nullish(),
    craftSpecialty: z.string().trim().max(200, 'Ngành nghề chuyên môn tối đa 200 ký tự').nullish(),
  })
  .strict();

/**
 * Validate body cho #1 POST /auth/register.
 * Chỉ chấp nhận role BUYER hoặc ARTISAN (chặn đăng ký ADMIN).
 */
export const registerBodySchema = z.discriminatedUnion('role', [
  buyerRegisterSchema,
  artisanRegisterSchema,
]);

/**
 * Validate body cho #2 POST /auth/login.
 */
export const loginBodySchema = z
  .object({
    email: z
      .string({ required_error: 'Email là bắt buộc' })
      .trim()
      .toLowerCase()
      .email('Email không hợp lệ')
      .max(120, 'Email tối đa 120 ký tự'),
    password: z
      .string({ required_error: 'Mật khẩu là bắt buộc' })
      .min(1, 'Vui lòng nhập mật khẩu')
      .max(72, 'Mật khẩu tối đa 72 ký tự'),
  })
  .strict();

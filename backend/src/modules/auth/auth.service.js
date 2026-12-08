import bcrypt from 'bcrypt';
import prisma from '../../infrastructure/database/prisma.client.js';
import { ConflictError, ForbiddenError, UnauthorizedError } from '../../common/errors/AppError.js';
import { ROLES, USER_STATUS } from '../../common/constants/roles.js';
import { signToken } from '../../common/utils/jwt.util.js';
import { registerArtisan } from '../../workflows/register-artisan.workflow.js';

const BCRYPT_SALT_ROUNDS = 10;

const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  status: true,
};

/**
 * Đăng ký tài khoản mới (BUYER hoạt động ngay, ARTISAN chờ duyệt qua workflow).
 * @param {import('zod').infer<typeof import('./auth.validator.js').registerBodySchema>} input
 */
export async function registerUser(input) {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingUser) {
    throw new ConflictError('Email đã được đăng ký');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  if (input.role === ROLES.ARTISAN) {
    return registerArtisan({
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      phone: input.phone,
      shopName: input.shopName,
      address: input.address,
      craftSpecialty: input.craftSpecialty,
    });
  }

  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      phone: input.phone ?? null,
      role: ROLES.BUYER,
      status: USER_STATUS.ACTIVE,
    },
    select: USER_PUBLIC_SELECT,
  });

  return { user };
}

/**
 * Xác thực đăng nhập và sinh JWT token.
 * Sai email hay sai mật khẩu đều trả cùng thông báo 401 để tránh dò tài khoản.
 * @param {{ email: string, password: string }} input
 */
export async function loginUser({ email, password }) {
  const userRecord = await prisma.user.findUnique({
    where: { email },
    select: {
      ...USER_PUBLIC_SELECT,
      passwordHash: true,
    },
  });

  if (!userRecord || !(await bcrypt.compare(password, userRecord.passwordHash))) {
    throw new UnauthorizedError('Email hoặc mật khẩu không đúng');
  }

  if (userRecord.status === USER_STATUS.PENDING) {
    throw new ForbiddenError('Tài khoản đang chờ Ban quản lý duyệt');
  }

  if (userRecord.status === USER_STATUS.SUSPENDED) {
    throw new ForbiddenError('Tài khoản đã bị khoá');
  }

  if (userRecord.status !== USER_STATUS.ACTIVE) {
    throw new ForbiddenError('Tài khoản không hoạt động');
  }

  const token = signToken({ sub: userRecord.id, role: userRecord.role });

  const user = {
    id: userRecord.id,
    email: userRecord.email,
    fullName: userRecord.fullName,
    phone: userRecord.phone,
    role: userRecord.role,
    status: userRecord.status,
  };

  return { token, user };
}

/**
 * Lấy thông tin người dùng hiện tại (kèm artisanProfile nếu là ARTISAN).
 * @param {number} userId
 */
export async function getCurrentUser(userId) {
  const userRecord = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...USER_PUBLIC_SELECT,
      artisanProfile: {
        select: {
          id: true,
          slug: true,
          shopName: true,
        },
      },
    },
  });

  if (!userRecord) {
    throw new UnauthorizedError('Vui lòng đăng nhập');
  }

  const user = {
    id: userRecord.id,
    email: userRecord.email,
    fullName: userRecord.fullName,
    phone: userRecord.phone,
    role: userRecord.role,
    status: userRecord.status,
  };

  if (userRecord.artisanProfile) {
    user.artisanProfile = userRecord.artisanProfile;
  }

  return { user };
}

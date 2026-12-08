import { env } from '../../config/env.js';
import { ok } from '../../common/utils/response.util.js';
import { registerUser, loginUser, getCurrentUser } from './auth.service.js';

const TOKEN_COOKIE_NAME = 'vcraft_token';

/**
 * #1 POST /api/v1/auth/register
 * Đăng ký tài khoản mới (không tự đăng nhập / không set cookie).
 */
export async function register(req, res) {
  const data = await registerUser(req.valid.body);
  return ok(res, data, undefined, 201);
}

/**
 * #2 POST /api/v1/auth/login
 * Đăng nhập và gắn cookie HttpOnly chứa JWT.
 */
export async function login(req, res) {
  const { token, user } = await loginUser(req.valid.body);

  res.cookie(TOKEN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
    maxAge: env.SESSION_TTL_HOURS * 3600 * 1000,
  });

  return ok(res, { user });
}

/**
 * #3 POST /api/v1/auth/logout
 * Xoá cookie phiên đăng nhập (Public, không gắn authMiddleware).
 */
export async function logout(req, res) {
  res.clearCookie(TOKEN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
  });

  return ok(res, {});
}

/**
 * #4 GET /api/v1/auth/me
 * Lấy thông tin phiên hiện tại để frontend khôi phục trạng thái đăng nhập.
 */
export async function me(req, res) {
  const data = await getCurrentUser(req.user.id);
  return ok(res, data);
}

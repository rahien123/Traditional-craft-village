import { Router } from 'express';
import { authMiddleware } from '../../common/middleware/auth.middleware.js';
import { validate } from '../../common/middleware/validate.middleware.js';
import {
  loginRateLimiter,
  registerRateLimiter,
} from '../../common/middleware/rate-limit.middleware.js';
import { registerBodySchema, loginBodySchema } from './auth.validator.js';
import { register, login, logout, me } from './auth.controller.js';

const router = Router();

// #1 Đăng ký tài khoản BUYER hoặc ARTISAN (Public, Rate limit)
router.post('/register', registerRateLimiter, validate({ body: registerBodySchema }), register);

// #2 Đăng nhập (Public, Rate limit 10 lần sai / 15 phút)
router.post('/login', loginRateLimiter, validate({ body: loginBodySchema }), login);

// #3 Đăng xuất (Public để tài khoản bị khoá/hết hạn vẫn xoá được cookie)
router.post('/logout', logout);

// #4 Khôi phục phiên đăng nhập hiện tại (Auth)
router.get('/me', authMiddleware, me);

export default router;

import { Router } from 'express';
import multer from 'multer';
import { authMiddleware } from '../../common/middleware/auth.middleware.js';
import { uploadImages } from './media.controller.js';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB mỗi ảnh
const MAX_FILES_PER_REQUEST = 10;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_FILES_PER_REQUEST,
  },
});

const router = Router();

// #5 Upload nhiều ảnh dùng chung (Auth)
router.post('/images', authMiddleware, upload.array('images', MAX_FILES_PER_REQUEST), uploadImages);

export default router;

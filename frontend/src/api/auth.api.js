import { client, unwrap } from './client.js';

// Phần đăng nhập/đăng ký thuộc TV1; ở đây chỉ cần khôi phục phiên cho dashboard nghệ nhân.
export const getMe = () => client.get('/auth/me').then(unwrap);

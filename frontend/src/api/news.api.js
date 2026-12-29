import { client, unwrap } from './client.js';

// Chỉ dùng cho khối "Tin mới" ở trang chủ; phần CRUD thuộc TV1 (features/community).
export const listNews = (params) => client.get('/news', { params }).then(unwrap);

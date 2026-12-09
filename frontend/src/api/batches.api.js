import { client, unwrap } from './client.js';

// Chỉ dùng để chọn lô khi sửa sản phẩm; phần quản lý lô thuộc TV3 (features/batches).
export const listBatches = () => client.get('/batches').then(unwrap);

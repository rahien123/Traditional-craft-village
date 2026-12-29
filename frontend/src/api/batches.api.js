import { client, unwrap } from './client.js';

// Dùng để chọn lô khi sửa sản phẩm.
export const listBatches = () => client.get('/batches').then(unwrap);
/** Nhật ký công khai của một lô (không cần đăng nhập): dùng cho trang chi tiết sản phẩm và trang /trace. */
export const getTrace = (batchCode) => client.get(`/trace/${batchCode}`).then(unwrap);

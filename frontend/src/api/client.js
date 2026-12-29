import axios from 'axios';

export const client = axios.create({ baseURL: '/api/v1', withCredentials: true });

let onUnauthorized = () => {};
let onConflict = () => {};
/** AuthProvider / Toast gắn callback ở đây (xem 05 mục 4). */
export function setClientHandlers(handlers) {
  onUnauthorized = handlers.onUnauthorized ?? onUnauthorized;
  onConflict = handlers.onConflict ?? onConflict;
}

client.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url ?? '';
    if (status === 401 && !url.startsWith('/auth/me') && !url.startsWith('/auth/login')) onUnauthorized();
    if (status === 409) onConflict(error);
    return Promise.reject(error);
  },
);

/** Trả { data, meta } từ khuôn { success, data, meta }. */
export const unwrap = (res) => ({ data: res.data.data, meta: res.data.meta });

/** Thông báo lỗi tiếng Việt từ response hoặc lỗi mạng. */
export function errorMessage(error, fallback = 'Đã có lỗi xảy ra, vui lòng thử lại') {
  if (!error?.response) return 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại';
  return error.response.data?.message || fallback;
}

/** Đổi /uploads/full/<tên> -> /uploads/thumb/<tên> (cùng tên file). */
export function thumbOf(url) {
  return url ? url.replace('/uploads/full/', '/uploads/thumb/') : url;
}

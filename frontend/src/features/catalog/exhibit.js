/** Tên tác phẩm trong seed kèm " - <tên xưởng>": bỏ phần đuôi khi đã hiện tên xưởng bên cạnh. */
export function workTitle(name, shopName) {
  if (!name) return '';
  const suffix = shopName ? ` - ${shopName}` : '';
  return suffix && name.endsWith(suffix) ? name.slice(0, -suffix.length) : name;
}

const vnd = new Intl.NumberFormat('vi-VN');

/** 1500000 -> "1.500.000 ₫" */
export function formatCurrency(value) {
  if (value == null || Number.isNaN(Number(value))) return '';
  return `${vnd.format(Number(value))} ₫`;
}

export function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('vi-VN');
}

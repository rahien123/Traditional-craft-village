export default function Pagination({ page, limit, total, onChange }) {
  const pages = Math.max(1, Math.ceil((total ?? 0) / limit));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Phân trang" className="mt-6 flex items-center justify-center gap-3">
      <button className="btn-ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>← Trước</button>
      <span className="text-sm text-ink-600">Trang {page} / {pages}</span>
      <button className="btn-ghost" disabled={page >= pages} onClick={() => onChange(page + 1)}>Sau →</button>
    </nav>
  );
}

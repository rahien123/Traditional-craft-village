import { useEffect, useRef } from 'react';

/** Hộp xác nhận cho thao tác nguy hiểm (ẩn sản phẩm...). Dùng <dialog> gốc: tự có focus trap và Esc. */
export default function ConfirmDialog({ open, title, message, confirmLabel = 'Đồng ý', busy = false, onConfirm, onCancel }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog ref={ref} onCancel={onCancel} className="w-[90vw] max-w-sm rounded-lg p-6 shadow-md backdrop:bg-ink-900/50">
      <h2 className="text-lg">{title}</h2>
      <p className="mt-2 text-sm text-ink-600">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button className="btn-ghost" onClick={onCancel} disabled={busy}>Huỷ</button>
        <button className="btn-primary" onClick={onConfirm} disabled={busy}>{busy ? 'Đang xử lý…' : confirmLabel}</button>
      </div>
    </dialog>
  );
}

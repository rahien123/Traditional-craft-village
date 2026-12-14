import { useRef, useState } from 'react';
import { hideProduct, listCategories, listMyProducts, updateProduct } from '../../api/catalog.api.js';
import { listBatches } from '../../api/batches.api.js';
import { errorMessage } from '../../api/client.js';
import { useAsync } from '../../hooks/useAsync.js';
import ConfirmDialog from '../../components/shared/ConfirmDialog.jsx';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import Pagination from '../../components/shared/Pagination.jsx';
import { Badge, CardGridSkeleton, EmptyState, ErrorState } from '../../components/ui/States.jsx';
import { formatCurrency } from '../../utils/format.js';
import ProductFormModal from './ProductFormModal.jsx';

const LIMIT = 12;

export default function StudioProductsPage() {
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('all'); // all | active | hidden
  const [editing, setEditing] = useState(undefined); // undefined: đóng, null: tạo mới, object: sửa
  const [toHide, setToHide] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const isActive = filter === 'all' ? undefined : filter === 'active';
  const list = useAsync(() => listMyProducts({ page, limit: LIMIT, isActive }), [page, isActive]);
  const items = list.data?.data ?? [];

  function refreshAfterChange() {
    if (filter !== 'all' && page > 1 && items.length === 1) setPage(page - 1);
    else list.reload();
  }
  const ref = useAsync(() => Promise.all([listCategories(), listBatches()]), []);
  const categories = ref.data?.[0].data ?? [];
  const batches = ref.data?.[1].data ?? [];

  const say = (text, ok = true) => {
    clearTimeout(timer.current); // thông báo mới không bị hẹn giờ của thông báo cũ xoá mất
    setToast({ text, ok });
    timer.current = setTimeout(() => setToast(null), 3500);
  };

  async function confirmHide() {
    setBusy(true);
    try { await hideProduct(toHide.id); say(`Đã ẩn “${toHide.name}”`); setToHide(null); refreshAfterChange(); }
    catch (e) { say(errorMessage(e), false); }
    finally { setBusy(false); }
  }
  async function restore(p) {
    try { await updateProduct(p.id, { isActive: true }); say(`Đã hiện lại “${p.name}”`); refreshAfterChange(); }
    catch (e) { say(errorMessage(e), false); }
  }


  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl">Sản phẩm của tôi</h1><p className="text-sm text-ink-600">Gồm cả sản phẩm đã ẩn; sản phẩm ẩn không hiện ở trang công khai.</p></div>
        <button className="btn-primary" onClick={() => setEditing(null)}>+ Thêm sản phẩm</button>
      </div>

      <div className="mt-4 flex gap-2" role="tablist" aria-label="Lọc theo trạng thái">
        {[['all', 'Tất cả'], ['active', 'Đang hiển thị'], ['hidden', 'Đã ẩn']].map(([k, label]) => (
          <button key={k} role="tab" aria-selected={filter === k} onClick={() => { setFilter(k); setPage(1); }}
            className={`btn min-h-[44px] ${filter === k ? 'bg-celadon-700 text-white' : 'border border-paper-200 bg-white'}`}>{label}</button>
        ))}
      </div>

      <div className="mt-6">
        {list.loading ? <CardGridSkeleton count={8} />
          : list.error ? <ErrorState error={list.error} onRetry={list.reload} />
          : items.length === 0 ? (
            <EmptyState
              title={filter === 'hidden' ? 'Không có sản phẩm nào đang ẩn' : 'Chưa có sản phẩm'}
              hint={filter === 'all' ? 'Thêm sản phẩm đầu tiên để khách có thể xem trong triển lãm.' : undefined}
              action={filter === 'all' && <button className="btn-primary" onClick={() => setEditing(null)}>Thêm sản phẩm đầu tiên</button>} />
          ) : (
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {items.map((p) => (
                <li key={p.id} className={`card flex flex-col ${p.isActive ? '' : 'opacity-75'}`}>
                  <ImageWithFallback src={p.images?.[0]?.thumbnailUrl} alt={p.name} ratio="4/3" />
                  <div className="flex flex-1 flex-col gap-1 p-3">
                    <h3 className="line-clamp-2 font-sans text-sm font-medium">{p.name}</h3>
                    <p className="text-sm font-semibold text-clay-600">{formatCurrency(p.price)}</p>
                    <div className="flex flex-wrap gap-1">
                      <Badge tone="celadon">{p.category?.name}</Badge>
                      {p.isUnique && <Badge tone="gold">Độc bản</Badge>}
                      {!p.isActive && <Badge tone="muted">Đã ẩn</Badge>}
                      {p.batch && <Badge tone="clay">Có lô</Badge>}
                    </div>
                    <div className="mt-auto flex gap-2 pt-3">
                      <button className="btn-ghost flex-1" onClick={() => setEditing(p)}>Sửa</button>
                      {p.isActive
                        ? <button className="btn-ghost flex-1 text-danger-600" onClick={() => setToHide(p)}>Ẩn</button>
                        : <button className="btn-secondary flex-1" onClick={() => restore(p)}>Hiện lại</button>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        {!list.loading && list.data && <Pagination page={page} limit={LIMIT} total={list.data.meta.total} onChange={setPage} />}
      </div>

      <ProductFormModal open={editing !== undefined} product={editing ?? null} categories={categories} batches={batches}
        onClose={() => setEditing(undefined)}
        onSaved={(_, wasEdit) => { setEditing(undefined); say(wasEdit ? 'Đã cập nhật sản phẩm' : 'Đã thêm sản phẩm'); list.reload(); }} />
      <ConfirmDialog open={Boolean(toHide)} title="Ẩn sản phẩm?" confirmLabel="Ẩn sản phẩm" busy={busy}
        message={toHide ? `“${toHide.name}” sẽ không còn hiện ở trang công khai. Bạn có thể hiện lại bất cứ lúc nào.` : ''}
        onConfirm={confirmHide} onCancel={() => setToHide(null)} />
      {toast && <p role={toast.ok ? 'status' : 'alert'} className={`fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg px-4 py-3 text-sm text-white shadow-md ${toast.ok ? 'bg-celadon-700' : 'bg-danger-600'}`}>{toast.text}</p>}
    </div>
  );
}

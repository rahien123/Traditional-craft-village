import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listCategories, listProducts } from '../../api/catalog.api.js';
import { listArtisans } from '../../api/artisans.api.js';
import { useAsync } from '../../hooks/useAsync.js';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import Pagination from '../../components/shared/Pagination.jsx';
import { CardGridSkeleton, EmptyState, ErrorState, Skeleton } from '../../components/ui/States.jsx';
import { thumbOf } from '../../utils/image.js';
import ProductCard from './ProductCard.jsx';
import ProductSearchBox from './ProductSearchBox.jsx';

const LIMIT = 12;
const SHELF = 4; // số tác phẩm trên mỗi kệ ở chế độ xem theo nhóm

const VIEWS = [
  ['ho', 'Theo hộ gia đình'],
  ['loai', 'Theo loại đồ gốm'],
  ['tat-ca', 'Tất cả tác phẩm'],
];

/** Một "kệ": tiêu đề nhóm + tối đa 4 tác phẩm + nút xem hết nhóm. */
function Shelf({ head, items, total, moreLabel, onMore, showArtisan }) {
  return (
    <section className="border-t border-paper-200 pt-8">
      {head}
      {items.length === 0 ? <p className="mt-4 text-sm text-ink-600">Chưa có tác phẩm đang trưng bày.</p> : (
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
          {items.map((p) => <ProductCard key={p.id} product={p} showArtisan={showArtisan} />)}
        </div>
      )}
      {total > SHELF && <button type="button" onClick={onMore} className="btn-ghost mt-6">{moreLabel(total)}</button>}
    </section>
  );
}

function ShelvesSkeleton() {
  return (
    <div className="space-y-10" role="status" aria-label="Đang tải">
      {[0, 1].map((i) => <div key={i} className="space-y-4 border-t border-paper-200 pt-8"><Skeleton className="h-7 w-64" /><CardGridSkeleton count={4} /></div>)}
    </div>
  );
}

function ByHousehold({ artisans, onPick }) {
  const shelves = useAsync(
    () => Promise.all(artisans.map((a) => listProducts({ artisanId: a.id, limit: SHELF }))),
    [artisans],
  );
  if (shelves.loading && !shelves.data) return <ShelvesSkeleton />;
  if (shelves.error) return <ErrorState error={shelves.error} onRetry={shelves.reload} />;
  return (
    <div className="space-y-12">
      {artisans.map((a, i) => (
        <Shelf key={a.id} items={shelves.data[i].data} total={shelves.data[i].meta.total} showArtisan={false}
          moreLabel={(n) => `Xem cả ${n} tác phẩm của hộ`} onMore={() => onPick({ artisanId: String(a.id) })}
          head={(
            <div className="flex flex-wrap items-center gap-4">
              <div className="w-16 shrink-0 overflow-hidden rounded-lg"><ImageWithFallback src={thumbOf(a.coverImage)} alt="" ratio="1/1" /></div>
              <div className="min-w-[11rem] flex-1">
                <h2 className="text-2xl">{a.shopName}</h2>
                <p className="text-sm text-ink-600">{a.craftSpecialty}</p>
              </div>
              <Link to={`/artisans/${a.slug}`} className="inline-flex min-h-[44px] items-center text-sm font-medium text-clay-600 underline underline-offset-4">Vào gian trưng bày của hộ</Link>
            </div>
          )} />
      ))}
    </div>
  );
}

function ByCategory({ categories, onPick }) {
  const shelves = useAsync(
    () => Promise.all(categories.map((c) => listProducts({ categoryId: c.id, limit: SHELF }))),
    [categories],
  );
  if (shelves.loading && !shelves.data) return <ShelvesSkeleton />;
  if (shelves.error) return <ErrorState error={shelves.error} onRetry={shelves.reload} />;
  return (
    <div className="space-y-12">
      {categories.map((c, i) => (
        <Shelf key={c.id} items={shelves.data[i].data} total={shelves.data[i].meta.total} showArtisan
          moreLabel={(n) => `Xem cả ${n} tác phẩm loại này`} onMore={() => onPick({ categoryId: String(c.id) })}
          head={(
            <div className="max-w-2xl">
              <h2 className="text-2xl">{c.name}</h2>
              {c.description && <p className="mt-1 text-sm text-ink-600">{c.description}</p>}
            </div>
          )} />
      ))}
    </div>
  );
}

export default function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const search = params.get('search') ?? '';
  const artisanId = params.get('artisanId') ?? '';
  const categoryId = params.get('categoryId') ?? '';
  const unique = params.get('isUnique') === 'true';
  const hasFilter = Boolean(search || artisanId || categoryId || unique);
  // Có bộ lọc/tìm kiếm thì luôn hiện lưới kết quả; không thì theo lựa chọn cách xem (mặc định theo hộ).
  const view = hasFilter ? 'tat-ca' : (params.get('view') ?? 'ho');

  const [text, setText] = useState(search);
  useEffect(() => setText(search), [search]);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    next.delete('view');
    Object.entries({ page: 1, ...patch }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (next.get('page') === '1') next.delete('page');
    // Đang ở lưới "Tất cả tác phẩm" mà không có bộ lọc nào (VD bấm sang trang 2): giữ nguyên cách xem này,
    // nếu không trang sẽ quay về mặc định "Theo hộ gia đình".
    if (!['search', 'artisanId', 'categoryId', 'isUnique'].some((k) => next.get(k))) next.set('view', 'tat-ca');
    setParams(next);
    window.scrollTo({ top: 0 });
  };
  const switchView = (v) => { setText(''); setParams(v === 'ho' ? {} : { view: v }); };

  const meta = useAsync(() => Promise.all([listCategories(), listArtisans({ limit: 50 })]), []);
  const categories = meta.data?.[0].data;
  const artisans = meta.data?.[1].data;

  const products = useAsync(
    () => (view === 'tat-ca'
      ? listProducts({ page, limit: LIMIT, search: search || undefined, artisanId: artisanId || undefined, categoryId: categoryId || undefined, isUnique: unique ? true : undefined })
      : Promise.resolve(null)),
    [view, page, search, artisanId, categoryId, unique],
  );

  const clear = () => { setText(''); setParams({ view: 'tat-ca' }); };
  const pickedArtisan = artisans?.find((a) => String(a.id) === artisanId);
  const pickedCategory = categories?.find((c) => String(c.id) === categoryId);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-8">
      <h1 className="text-4xl">Tác phẩm trưng bày</h1>
      <p className="mt-2 max-w-2xl text-ink-600">Đi xem theo từng hộ làm gốm, theo loại đồ gốm, hoặc tìm một tác phẩm cụ thể.</p>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Cách xem" className="inline-flex w-full rounded-lg bg-paper-100 p-1 sm:w-auto">
          {VIEWS.map(([v, label]) => (
            <button key={v} role="tab" type="button" aria-selected={view === v} onClick={() => switchView(v)}
              className={`min-h-[44px] flex-1 rounded-md px-4 text-sm font-medium transition sm:flex-none ${view === v ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-600 hover:text-ink-900'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="w-full lg:max-w-sm"><ProductSearchBox value={text} onChange={setText} onSubmit={(v) => update({ search: v })} /></div>
      </div>

      <div className="mt-10">
        {meta.loading && !meta.data ? <ShelvesSkeleton />
          : meta.error ? <ErrorState error={meta.error} onRetry={meta.reload} />
          : view === 'ho' ? <ByHousehold artisans={artisans} onPick={update} />
          : view === 'loai' ? <ByCategory categories={categories} onPick={update} />
          : (
            <>
              <div className="grid gap-3 md:grid-cols-3">
                <select className="input" aria-label="Lọc theo hộ gia đình" value={artisanId} onChange={(e) => update({ search, categoryId, isUnique: unique ? 'true' : '', artisanId: e.target.value })}>
                  <option value="">Tất cả hộ gia đình</option>
                  {artisans.map((a) => <option key={a.id} value={a.id}>{a.shopName}</option>)}
                </select>
                <select className="input" aria-label="Lọc theo loại đồ gốm" value={categoryId} onChange={(e) => update({ search, artisanId, isUnique: unique ? 'true' : '', categoryId: e.target.value })}>
                  <option value="">Tất cả loại đồ gốm</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <label className="flex min-h-[44px] items-center gap-2 text-sm">
                  <input type="checkbox" checked={unique} onChange={(e) => update({ search, artisanId, categoryId, isUnique: e.target.checked ? 'true' : '' })} className="h-4 w-4" />
                  Chỉ tác phẩm độc bản
                </label>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                {products.data && (
                  <p aria-live="polite" className="text-ink-600">
                    {products.data.meta.total} tác phẩm
                    {pickedArtisan && <> của <Link className="text-ink-900 underline" to={`/artisans/${pickedArtisan.slug}`}>{pickedArtisan.shopName}</Link></>}
                    {pickedCategory && <> thuộc loại {pickedCategory.name.toLowerCase()}</>}
                    {search && <> khớp với “{search}”</>}
                  </p>
                )}
                {hasFilter && <button type="button" className="inline-flex min-h-[44px] items-center underline" onClick={clear}>Bỏ lọc</button>}
              </div>

              <div className="mt-6">
                {products.loading && !products.data ? <CardGridSkeleton count={LIMIT} />
                  : products.error ? <ErrorState error={products.error} onRetry={products.reload} />
                  : !products.data ? null
                  : products.data.data.length === 0 ? (
                    <EmptyState title="Không có tác phẩm phù hợp" hint="Thử từ khoá khác hoặc bỏ bớt bộ lọc."
                      action={hasFilter && <button type="button" className="btn-secondary" onClick={clear}>Bỏ lọc</button>} />
                  ) : (
                    <div className={`grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 ${products.loading ? 'opacity-60' : ''}`}>
                      {products.data.data.map((p) => <ProductCard key={p.id} product={p} />)}
                    </div>
                  )}
                {products.data && <Pagination page={page} limit={LIMIT} total={products.data.meta.total} onChange={(p) => update({ search, artisanId, categoryId, isUnique: unique ? 'true' : '', page: p })} />}
              </div>
            </>
          )}
      </div>
    </div>
  );
}

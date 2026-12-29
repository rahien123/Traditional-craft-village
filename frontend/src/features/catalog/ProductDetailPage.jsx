import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getProduct, listProducts } from '../../api/catalog.api.js';
import { useAsync } from '../../hooks/useAsync.js';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import ZoomablePhoto from '../../components/shared/ZoomablePhoto.jsx';
import Lightbox from '../../components/shared/Lightbox.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States.jsx';
import { formatCurrency } from '../../utils/format.js';
import { thumbOf } from '../../utils/image.js';
import BatchJourney from '../batches/BatchJourney.jsx';
import { workTitle } from './exhibit.js';
import ProductCard from './ProductCard.jsx';

/** Tác phẩm khác trong cùng gian (cùng hộ), bỏ tác phẩm đang xem. */
function SameRoom({ artisan, currentId }) {
  const { data } = useAsync(() => listProducts({ artisanId: artisan.id, limit: 5 }), [artisan.id]);
  const items = (data?.data ?? []).filter((p) => p.id !== currentId).slice(0, 4);
  if (items.length === 0) return null;
  return (
    <section className="mt-16 border-t border-paper-200 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-2xl">Cùng gian trưng bày của {artisan.shopName}</h2>
        <Link to={`/artisans/${artisan.slug}`} className="inline-flex min-h-[44px] items-center text-sm font-medium text-clay-600 underline underline-offset-4">Vào gian của hộ</Link>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
        {items.map((p) => <ProductCard key={p.id} product={p} showArtisan={false} />)}
      </div>
    </section>
  );
}

function Provenance({ batch }) {
  return (
    <section aria-labelledby="provenance" className="mt-8 rounded-lg bg-celadon-100 p-5">
      <h2 id="provenance" className="text-xl">Nguồn gốc tác phẩm</h2>
      {batch?.batchCode ? (
        <>
          <p className="mt-2 text-sm text-ink-900">Làm trong <span className="font-semibold">{/^lô /i.test(batch.title) ? batch.title.replace(/^Lô/, 'lô') : `lô ${batch.title}`}</span>. Nhật ký lô ghi lại từng công đoạn tại xưởng, từ chọn đất, tạo dáng đến ra lò, kèm ảnh chụp.</p>
          <p className="mt-3 text-sm text-ink-600">Mã lô <span className="font-semibold tracking-wide text-ink-900">{batch.batchCode}</span></p>
          <a href="#nhat-ky" className="btn-secondary mt-4 w-full sm:w-auto">Xem nhật ký sản xuất</a>
        </>
      ) : (
        <p className="mt-2 text-sm text-ink-600">Tác phẩm này chưa gắn với lô sản xuất nên chưa có nhật ký công đoạn.</p>
      )}
    </section>
  );
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useAsync(() => getProduct(slug), [slug]);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  useEffect(() => { setIndex(0); window.scrollTo({ top: 0 }); }, [slug]);

  if (loading && !data) {
    return (
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 md:grid-cols-[7fr_5fr]" role="status" aria-label="Đang tải">
        <Skeleton ratio="1/1" /><div className="space-y-3"><Skeleton className="h-10 w-3/4" /><Skeleton className="h-5 w-1/3" /><Skeleton className="h-32" /><Skeleton className="h-40" /></div>
      </div>
    );
  }
  if (error?.response?.status === 404) {
    return <div className="mx-auto max-w-xl px-4 py-12"><EmptyState title="Không tìm thấy tác phẩm" hint="Tác phẩm có thể đã được hộ cất khỏi phòng trưng bày hoặc xưởng tạm ngưng." action={<Link className="btn-primary" to="/products">Về phòng trưng bày</Link>} /></div>;
  }
  if (error) return <div className="mx-auto max-w-xl px-4 py-12"><ErrorState error={error} onRetry={reload} /></div>;

  const p = data.data;
  const images = p.images ?? [];
  const current = images[index];
  const title = workTitle(p.name, p.artisan?.shopName);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6">
      <nav aria-label="Đường dẫn" className="mb-4 text-sm text-ink-600">
        <Link to="/products" className="inline-flex min-h-[44px] items-center underline underline-offset-4">Tác phẩm</Link>
        <span aria-hidden> / </span>
        <Link to={`/products?view=loai&categoryId=${p.category?.id}`} className="inline-flex min-h-[44px] items-center underline underline-offset-4">{p.category?.name}</Link>
      </nav>
      <div className="grid gap-10 md:grid-cols-[7fr_5fr]">
        <div>
          <div className="rounded-lg bg-paper-100 p-3 md:p-5">
            <ZoomablePhoto key={current?.url} label="Phóng to ảnh" onOpen={() => setZoom(true)}>
              <ImageWithFallback src={current?.url} alt={title} ratio="1/1" eager className="rounded" />
            </ZoomablePhoto>
          </div>
          {images.length > 1 && (
            <ul className="mt-3 grid grid-cols-5 gap-2">
              {images.map((img, i) => (
                <li key={img.url}>
                  <button type="button" onClick={() => setIndex(i)} aria-label={`Xem ảnh ${i + 1}`} aria-current={i === index}
                    className={`block w-full overflow-hidden rounded-lg border-2 ${i === index ? 'border-clay-500' : 'border-transparent'}`}>
                    <ImageWithFallback src={img.thumbnailUrl} alt="" ratio="1/1" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <p className="text-sm text-celadon-700">{p.category?.name}</p>
          <h1 className="mt-2 text-3xl leading-tight md:text-4xl">{title}</h1>
          <p className="mt-2 text-ink-600">
            Tác phẩm của <Link to={`/artisans/${p.artisan.slug}`} className="font-medium text-ink-900 underline underline-offset-4">{p.artisan.shopName}</Link>
          </p>

          {p.isUnique && (
            <p className="mt-5 flex items-start gap-3 rounded-lg border border-gold-500/60 bg-white p-4 text-sm">
              <span aria-hidden className="mt-1 h-2.5 w-2.5 shrink-0 rotate-45 bg-gold-500" />
              <span><span className="font-semibold">Tác phẩm độc bản.</span> Theo khai báo của xưởng, món này làm tay và chỉ có một chiếc.</span>
            </p>
          )}

          {p.description && <p className="mt-5 whitespace-pre-line leading-relaxed text-ink-600">{p.description}</p>}

          <Provenance batch={p.batch} />

          <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
            <dt className="text-ink-600">Xưởng làm</dt>
            <dd>{p.artisan.address ?? p.artisan.shopName}</dd>
            <dt className="text-ink-600">Giá tham khảo</dt>
            <dd>{formatCurrency(p.price)}</dd>
          </dl>

          <Link to={`/artisans/${p.artisan.slug}`} className="mt-8 flex items-center gap-4 rounded-lg bg-white p-3 shadow-sm transition hover:shadow-md">
            <div className="w-24 shrink-0 overflow-hidden rounded"><ImageWithFallback src={thumbOf(p.artisan.coverImage)} alt="" ratio="4/3" /></div>
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold">{p.artisan.shopName}</p>
              <p className="text-sm text-ink-600">Nghe câu chuyện làm nghề và xem các tác phẩm khác của hộ</p>
            </div>
          </Link>
        </div>
      </div>

      {p.batch?.batchCode && <BatchJourney batchCode={p.batch.batchCode} />}
      <SameRoom artisan={p.artisan} currentId={p.id} />
      <Lightbox image={zoom ? current?.url : null} alt={title} onClose={() => setZoom(false)} />
    </div>
  );
}

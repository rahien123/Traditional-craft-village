import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getArtisan } from '../../api/artisans.api.js';
import { getProduct } from '../../api/catalog.api.js';
import { useAsync } from '../../hooks/useAsync.js';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import ZoomablePhoto from '../../components/shared/ZoomablePhoto.jsx';
import Lightbox from '../../components/shared/Lightbox.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States.jsx';
import ProductCard from '../catalog/ProductCard.jsx';
import { workTitle } from '../catalog/exhibit.js';
import { VisitStatus } from './visitStatus.jsx';
import ShowroomViewer from './ShowroomViewer.jsx';
import { spotsFor, TOUR_IMAGES } from './showroomSpots.js';
import { thumbOf } from '../../utils/image.js';

/**
 * Danh sách thẻ sản phẩm không kèm lô, nên đọc chi tiết từng tác phẩm (mỗi hộ ~6) để gom các lô
 * có nhật ký sản xuất. Lỗi ở phần này không chặn trang: chỉ ẩn khối nhật ký.
 */
function useBatches(products) {
  const { data, loading } = useAsync(
    () => Promise.allSettled(products.map((p) => getProduct(p.slug))),
    [products],
  );
  const groups = new Map();
  (data ?? []).forEach((r) => {
    const p = r.status === 'fulfilled' ? r.value.data : null;
    if (!p?.batch?.batchCode) return;
    const g = groups.get(p.batch.batchCode) ?? { ...p.batch, works: [] };
    g.works.push(p);
    groups.set(p.batch.batchCode, g);
  });
  return { loading, batches: [...groups.values()], logged: new Set([...groups.values()].flatMap((g) => g.works.map((w) => w.id))) };
}

function Block({ title, intro, children }) {
  return (
    <section className="mt-16">
      <h2 className="text-2xl md:text-3xl">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-ink-600">{intro}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function ArtisanDetailPage() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useAsync(() => getArtisan(slug), [slug]);
  const [zoom, setZoom] = useState(null);
  const products = useMemo(() => data?.data.products ?? [], [data]);
  const { batches, logged, loading: batchesLoading } = useBatches(products);

  if (loading && !data) return <div className="mx-auto max-w-6xl space-y-4 px-4 py-8" role="status" aria-label="Đang tải"><Skeleton className="h-12 w-1/2" /><Skeleton ratio="16/9" /><Skeleton className="h-24" /></div>;
  if (error?.response?.status === 404) return <div className="mx-auto max-w-xl px-4 py-12"><EmptyState title="Không tìm thấy gian trưng bày" hint="Hộ có thể đang chờ duyệt hoặc đã tạm ngưng." action={<Link className="btn-primary" to="/artisans">Về danh sách các hộ</Link>} /></div>;
  if (error) return <div className="mx-auto max-w-xl px-4 py-12"><ErrorState error={error} onRetry={reload} /></div>;

  const a = data.data;
  const gallery = [...(a.galleryImages ?? [])];
  if (TOUR_IMAGES[a.slug] && a.coverImage && !gallery.some((img) => img.url === a.coverImage)) {
    gallery.push({ url: a.coverImage, thumbnailUrl: thumbOf(a.coverImage) });
  }
  const unique = products.filter((p) => p.isUnique);
  const others = products.filter((p) => !p.isUnique);
  const withShop = (p) => ({ ...p, artisan: p.artisan ?? { shopName: a.shopName } });
  const hasCoords = a.latitude != null && a.longitude != null;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6">
      <nav aria-label="Đường dẫn" className="text-sm text-ink-600">
        <Link to="/artisans" className="inline-flex min-h-[44px] items-center underline underline-offset-4">Các hộ làm gốm</Link>
      </nav>
      <header className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold leading-tight md:text-5xl">{a.shopName}</h1>
          {a.craftSpecialty && <p className="mt-2 text-lg text-celadon-700">{a.craftSpecialty}</p>}
        </div>
        {a.verified && (
          <p className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-3 py-1 text-sm font-medium text-ink-900">
            <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            Đã xác thực
          </p>
        )}
      </header>

      {a.coverImage && spotsFor(a.slug, products).length > 0
        ? <ShowroomViewer key={a.coverImage} artisan={a} spots={spotsFor(a.slug, products)} className="mt-6" />
        : <div className="mt-6 overflow-hidden rounded-lg"><ImageWithFallback src={a.coverImage} alt={`Xưởng ${a.shopName}`} ratio="16/9" eager /></div>}

      <div className="mt-12 grid gap-10 md:grid-cols-[7fr_4fr]">
        <section>
          <h2 className="text-2xl">Câu chuyện làm nghề</h2>
          {a.familyHistory
            ? <p className="mt-4 whitespace-pre-line font-display text-2xl leading-relaxed text-ink-900 md:text-[1.75rem]">{a.familyHistory}</p>
            : <p className="mt-4 text-ink-600">Hộ chưa kể câu chuyện làm nghề.</p>}
          {a.certificates?.length > 0 && (
            <ul className="mt-8 space-y-3">
              {a.certificates.map((c, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rotate-45 bg-gold-500" />
                  <span><span className="font-medium">{c.title}</span>{c.issuer && <span className="block text-ink-600">Cấp bởi {c.issuer}</span>}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <aside className="h-fit rounded-lg bg-paper-100 p-5">
          <h2 className="text-xl">Ghé thăm xưởng</h2>
          <VisitStatus artisan={a} className="mt-3" />
          <dl className="mt-4 space-y-3 text-sm">
            {a.openingHours && <div><dt className="text-ink-600">Giờ đón khách</dt><dd>{a.openingHours}</dd></div>}
            {a.address && <div><dt className="text-ink-600">Địa chỉ</dt><dd>{a.address}</dd></div>}
          </dl>
          {hasCoords && (
            <div className="mt-5 grid gap-2">
              <Link to={`/map?focus=${a.slug}`} className="btn-secondary">Xem trên bản đồ làng</Link>
              <a className="btn-ghost" href={`https://www.google.com/maps/dir/?api=1&destination=${a.latitude},${a.longitude}`} target="_blank" rel="noreferrer">Chỉ đường đến xưởng</a>
            </div>
          )}
        </aside>
      </div>

      {gallery.length > 0 && (
        <Block title="Một góc xưởng">
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 [&>li:first-child]:col-span-2 md:[&>li:first-child]:col-span-1">
            {gallery.map((img, i) => (
              <li key={img.url}>
                <ZoomablePhoto onOpen={() => setZoom(img.url)} ratio="4/3" label={`Phóng to ảnh xưởng ${i + 1}`}>
                  <ImageWithFallback src={img.thumbnailUrl} alt={`Ảnh xưởng ${a.shopName} ${i + 1}`} ratio="4/3" />
                </ZoomablePhoto>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {unique.length > 0 && (
        <Block title="Tác phẩm độc bản" intro="Mỗi tác phẩm chỉ có một chiếc, hộ không làm lại theo mẫu.">
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2">
            {unique.map((p) => <ProductCard key={p.id} product={withShop(p)} showArtisan={false} hasLog={logged.has(p.id)} large />)}
          </div>
        </Block>
      )}

      <Block title="Nhật ký sản xuất" intro="Các lô hàng hộ đã ghi lại từng công đoạn, có ảnh chụp tại xưởng. Mỗi lô có một mã QR in kèm sản phẩm.">
        {batchesLoading ? <Skeleton className="h-28" />
          : batches.length === 0 ? <p className="rounded-lg bg-paper-100 p-5 text-sm text-ink-600">Hộ chưa công bố nhật ký lô sản xuất nào.</p>
          : (
            <ul className="grid gap-4 md:grid-cols-2">
              {batches.map((b) => (
                <li key={b.batchCode} className="flex flex-col rounded-lg bg-celadon-100 p-5">
                  <h3 className="font-display text-xl font-semibold">{b.title}</h3>
                  <p className="mt-1 text-sm text-ink-600">Mã lô <span className="font-semibold tracking-wide text-ink-900">{b.batchCode}</span></p>
                  <p className="mt-3 text-sm">Tác phẩm trong lô: {b.works.map((w) => workTitle(w.name, a.shopName)).join(', ')}</p>
                  <Link to={`/trace/${b.batchCode}`} className="btn-secondary mt-4 self-start">Xem nhật ký lô</Link>
                </li>
              ))}
            </ul>
          )}
      </Block>

      <Block title={unique.length > 0 ? 'Các tác phẩm khác' : 'Tác phẩm của hộ'}>
        {products.length === 0 ? <EmptyState title="Hộ chưa trưng bày tác phẩm nào" />
          : others.length === 0 ? <p className="text-ink-600">Mọi tác phẩm của hộ đều là độc bản.</p>
          : <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">{others.map((p) => <ProductCard key={p.id} product={withShop(p)} showArtisan={false} hasLog={logged.has(p.id)} />)}</div>}
      </Block>

      <Lightbox image={zoom} alt={`Ảnh xưởng ${a.shopName}`} onClose={() => setZoom(null)} />
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { listProducts } from '../../api/catalog.api.js';
import { getArtisan, listArtisans } from '../../api/artisans.api.js';
import { listNews } from '../../api/news.api.js';
import { useAsync } from '../../hooks/useAsync.js';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import { CardGridSkeleton, ErrorState, Skeleton } from '../../components/ui/States.jsx';
import { thumbOf } from '../../utils/image.js';
import { formatDate } from '../../utils/format.js';
import OpenNow from '../home/OpenNow.jsx';
import VillageHero from '../home/VillageHero.jsx';
import ProductCard from './ProductCard.jsx';
import ShowroomViewer from '../artisans/ShowroomViewer.jsx';
import { SHOWROOM_SPOTS, spotsFor } from '../artisans/showroomSpots.js';

function Section({ title, intro, to, linkLabel, children, flush = false }) {
  return (
    <section className={flush ? '' : 'mt-16 md:mt-20'}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="max-w-2xl">
          <h2 className="text-3xl md:text-4xl">{title}</h2>
          {intro && <p className="mt-2 text-ink-600">{intro}</p>}
        </div>
        {to && <Link to={to} className="inline-flex min-h-[44px] items-center text-sm font-medium text-clay-600 underline underline-offset-4">{linkLabel}</Link>}
      </div>
      {children}
    </section>
  );
}

/** Tham quan ảo ngay trên trang chủ: chọn một xưởng, kéo nhìn quanh gian trưng bày và bấm vào từng món. */
function VirtualVisit({ artisans }) {
  const rooms = (artisans ?? []).filter((a) => a.coverImage && SHOWROOM_SPOTS[a.slug]);
  const [slug, setSlug] = useState(null);
  const current = rooms.find((a) => a.slug === slug) ?? rooms[0];
  const detail = useAsync(() => (current ? getArtisan(current.slug) : Promise.resolve(null)), [current?.slug]);
  if (!rooms.length) return null;
  const a = detail.data?.data;
  const spots = a ? spotsFor(a.slug, a.products) : [];
  return (
    <Section title="Bước vào một gian trưng bày" intro="Chọn một xưởng, kéo ảnh để nhìn quanh rồi bấm vào từng số để đọc câu chuyện phía sau món gốm hoặc tìm hiểu công việc của người thợ.">
      <div role="tablist" aria-label="Chọn xưởng để tham quan" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {rooms.map((r) => (
          <button
            key={r.slug}
            type="button"
            role="tab"
            aria-selected={r.slug === current.slug}
            onClick={() => setSlug(r.slug)}
            className={`btn shrink-0 rounded-full border ${r.slug === current.slug ? 'border-lam-700 bg-lam-700 text-white' : 'border-paper-200 bg-white text-ink-900 hover:bg-paper-100'}`}
          >
            {r.shopName}
          </button>
        ))}
      </div>
      {a && a.slug === current.slug
        ? <ShowroomViewer key={a.slug} artisan={a} spots={spots} />
        : detail.error ? <ErrorState error={detail.error} onRetry={detail.reload} />
        : <Skeleton className="h-[62vh] max-h-[720px] min-h-[380px]" />}
      <p className="mt-3 text-sm">
        <Link to={`/artisans/${current.slug}`} className="inline-flex min-h-[44px] items-center font-medium text-clay-600 underline underline-offset-4">Vào gian của {current.shopName}</Link>
      </p>
    </Section>
  );
}

export default function HomePage() {
  const artisans = useAsync(() => listArtisans({ limit: 50 }), []);
  const unique = useAsync(() => listProducts({ isUnique: true, limit: 5 }), []);
  const news = useAsync(() => listNews({ limit: 3 }), []);

  const all = artisans.data?.data;

  return (
    <div className="pb-20">
      <VillageHero artisans={all} />

      <div className="mx-auto max-w-6xl px-4">
        <OpenNow artisans={all} />
      </div>

      <div className="mt-16 bg-lam-100 py-14 md:mt-20 md:py-20">
        <div className="mx-auto max-w-6xl px-4">
          <Section flush title="Chỉ có một chiếc" intro="Những món nặn, đắp hoặc vẽ tay từng chiếc, xưởng không làm lại theo mẫu." to="/products?isUnique=true" linkLabel="Xem tất cả tác phẩm độc bản">
            {unique.loading && !unique.data ? <CardGridSkeleton count={4} />
              : unique.error ? <ErrorState error={unique.error} onRetry={unique.reload} />
              : (
                <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
                  {unique.data.data.map((p, i) => (
                    <div key={p.id} className={i === 0 ? 'col-span-2 lg:row-span-2' : ''}>
                      <ProductCard product={p} large={i === 0} />
                    </div>
                  ))}
                </div>
              )}
          </Section>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4">
      <div id="tham-quan" className="scroll-mt-4"><VirtualVisit artisans={all} /></div>

      {!news.error && news.data?.data?.length > 0 && (
        <Section title="Tin từ làng nghề" to="/news" linkLabel="Tất cả tin">
          <div className="grid gap-6 md:grid-cols-3">
            {news.data.data.map((n) => (
              <Link key={n.id} to="/news" className="group block">
                <div className="overflow-hidden rounded-lg"><ImageWithFallback src={thumbOf(n.imageUrl)} alt={n.title} ratio="16/9" /></div>
                <p className="mt-3 text-sm text-ink-600">{formatDate(n.publishedAt)}</p>
                <h3 className="mt-1 line-clamp-2 font-sans text-base font-semibold group-hover:text-clay-600">{n.title}</h3>
              </Link>
            ))}
          </div>
        </Section>
      )}
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { listCategories, listProducts } from '../../api/catalog.api.js';
import { listArtisans } from '../../api/artisans.api.js';
import { listNews } from '../../api/news.api.js';
import { useAsync } from '../../hooks/useAsync.js';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import { CardGridSkeleton, ErrorState, Skeleton } from '../../components/ui/States.jsx';
import { thumbOf } from '../../utils/image.js';
import { formatDate } from '../../utils/format.js';
import ArtisanCard from '../artisans/ArtisanCard.jsx';
import { VisitStatus, visitStatus } from '../artisans/visitStatus.jsx';
import ProductCard from './ProductCard.jsx';

function Section({ title, intro, to, linkLabel, children }) {
  return (
    <section className="mt-16 md:mt-20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="max-w-2xl">
          <h2 className="text-2xl md:text-3xl">{title}</h2>
          {intro && <p className="mt-2 text-ink-600">{intro}</p>}
        </div>
        {to && <Link to={to} className="inline-flex min-h-[44px] items-center text-sm font-medium text-clay-600 underline underline-offset-4">{linkLabel}</Link>}
      </div>
      {children}
    </section>
  );
}

/** Ba lối vào triển lãm theo yêu cầu: theo hộ, theo phân loại, theo bản đồ. */
function Entrances({ artisans, categories }) {
  const openCount = artisans?.filter((a) => a.isOpenForVisit).length;
  const catNames = categories?.slice(0, 3).map((c) => c.name.toLowerCase()).join(', ').replace(/^./, (ch) => ch.toUpperCase());
  const doors = [
    { to: '/products?view=ho', title: 'Xem theo hộ gia đình', text: artisans ? `${artisans.length} gian trưng bày, mỗi gian là tác phẩm của một hộ làm gốm.` : 'Mỗi gian là tác phẩm của một hộ làm gốm.', tone: 'bg-clay-100' },
    { to: '/products?view=loai', title: 'Xem theo loại đồ gốm', text: categories ? `${catNames} và ${categories.length - 3} loại khác, đặt cạnh nhau để so sánh.` : 'Bình lọ, ấm chén, bát đĩa và nhiều loại khác.', tone: 'bg-celadon-100' },
    { to: '/map', title: 'Tìm xưởng để ghé thăm', text: openCount != null ? `${openCount} xưởng nhận khách tham quan, xem giờ mở cửa trên bản đồ làng.` : 'Xem xưởng nào đang mở cửa trên bản đồ làng.', tone: 'bg-paper-100' },
  ];
  return (
    <nav aria-label="Cách xem triển lãm" className="mt-10 grid gap-3 md:grid-cols-3">
      {doors.map((d) => (
        <Link key={d.to} to={d.to} className={`group flex min-h-[148px] flex-col justify-between rounded-lg p-5 transition hover:shadow-md ${d.tone}`}>
          <span>
            <span className="block font-display text-xl font-semibold group-hover:text-clay-600">{d.title}</span>
            <span className="mt-2 block text-sm text-ink-600">{d.text}</span>
          </span>
          <span className="mt-4 text-sm font-medium underline underline-offset-4">Vào xem</span>
        </Link>
      ))}
    </nav>
  );
}

export default function HomePage() {
  const artisans = useAsync(() => listArtisans({ limit: 50 }), []);
  const categories = useAsync(() => listCategories(), []);
  const unique = useAsync(() => listProducts({ isUnique: true, limit: 5 }), []);
  const news = useAsync(() => listNews({ limit: 3 }), []);

  const all = artisans.data?.data;
  const hero = all?.find((a) => a.isOpenForVisit && a.coverImage) ?? all?.[0];
  const visitable = (all ?? []).filter((a) => a.isOpenForVisit)
    .sort((x, y) => (visitStatus(x).tone === 'now' ? 0 : 1) - (visitStatus(y).tone === 'now' ? 0 : 1));

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 md:pt-12">
      <section className="grid items-end gap-8 md:grid-cols-[5fr_7fr]">
        <div>
          <p className="text-sm text-celadon-700">Làng gốm Bát Tràng, Gia Lâm, Hà Nội</p>
          <h1 className="mt-3 text-4xl font-bold leading-[1.1] md:text-6xl">Triển lãm số làng gốm <span className="whitespace-nowrap">Bát Tràng</span></h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-600">
            Mỗi hộ làm gốm có một gian trưng bày riêng: câu chuyện giữ nghề, những tác phẩm chỉ làm một chiếc và nhật ký từng mẻ lò.
          </p>
        </div>
        <figure>
          {artisans.loading && !all ? <Skeleton ratio="16/9" /> : (
            <Link to={hero ? `/artisans/${hero.slug}` : '/artisans'} className="block overflow-hidden rounded-lg">
              <ImageWithFallback src={hero?.coverImage} alt={hero ? `Xưởng ${hero.shopName}` : 'Làng gốm Bát Tràng'} ratio="16/9" eager />
            </Link>
          )}
          {hero && <figcaption className="mt-2 text-sm text-ink-600">{hero.shopName}, {hero.address?.split(',')[0]}</figcaption>}
        </figure>
      </section>

      <Entrances artisans={all} categories={categories.data?.data} />

      <Section title="Các gian trưng bày" intro="Bước vào gian của từng hộ để nghe câu chuyện làm nghề và xem tác phẩm của họ." to="/artisans" linkLabel="Tất cả các hộ">
        {artisans.loading && !all ? <CardGridSkeleton count={3} ratio="16/9" />
          : artisans.error ? <ErrorState error={artisans.error} onRetry={artisans.reload} />
          : (
            <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:thin]">
              {all.map((a, i) => <li key={a.id} className="w-[78%] shrink-0 snap-start sm:w-[44%] lg:w-[31%]"><ArtisanCard artisan={a} eager={i < 3} /></li>)}
            </ul>
          )}
      </Section>

      <Section title="Tác phẩm độc bản" intro="Mỗi tác phẩm dưới đây chỉ có một chiếc, do nghệ nhân tự tay tạo dáng và trang trí." to="/products?isUnique=true" linkLabel="Xem tất cả tác phẩm độc bản">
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

      <Section title="Ghé xưởng hôm nay" intro="Các xưởng nhận khách vào xem làm gốm. Giờ mở cửa cập nhật theo giờ hiện tại của bạn." to="/map" linkLabel="Mở bản đồ làng">
        {artisans.loading && !all ? <Skeleton className="h-48" />
          : visitable.length === 0 ? <p className="text-ink-600">Hiện chưa có xưởng nào nhận khách tham quan.</p>
          : (
            <ul className="divide-y divide-paper-200 rounded-lg bg-white shadow-sm">
              {visitable.slice(0, 6).map((a) => (
                <li key={a.id} className="grid items-center gap-x-4 gap-y-1 p-4 sm:grid-cols-[64px_1fr_auto]">
                  <div className="hidden w-16 overflow-hidden rounded sm:block"><ImageWithFallback src={thumbOf(a.coverImage)} alt="" ratio="1/1" /></div>
                  <div className="min-w-0">
                    <Link to={`/artisans/${a.slug}`} className="font-semibold hover:text-clay-600">{a.shopName}</Link>
                    <p className="truncate text-sm text-ink-600">{a.address}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:justify-end">
                    <VisitStatus artisan={a} />
                    <Link to={`/map?focus=${a.slug}`} className="inline-flex min-h-[44px] items-center text-sm underline underline-offset-4">Xem vị trí</Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </Section>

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
  );
}

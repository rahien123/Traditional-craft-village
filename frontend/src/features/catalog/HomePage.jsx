import { useEffect, useState } from 'react';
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
import { getArtisan } from '../../api/artisans.api.js';
import ShowroomViewer from '../artisans/ShowroomViewer.jsx';
import { SHOWROOM_SPOTS, spotsFor } from '../artisans/showroomSpots.js';

function Section({ title, intro, to, linkLabel, children, dark = false }) {
  return (
    <section className={dark ? '' : 'mt-16 md:mt-20'}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="max-w-2xl">
          <h2 className="text-2xl md:text-3xl">{title}</h2>
          {intro && <p className={`mt-2 ${dark ? 'text-paper-200' : 'text-ink-600'}`}>{intro}</p>}
        </div>
        {to && <Link to={to} className={`inline-flex min-h-[44px] items-center text-sm font-medium underline underline-offset-4 ${dark ? 'text-paper-50 hover:text-clay-100' : 'text-clay-600'}`}>{linkLabel}</Link>}
      </div>
      {children}
    </section>
  );
}

const SLIDE_MS = 6000;

/**
 * Ảnh bìa các xưởng phủ kín đầu trang, chuyển dần sang xưởng khác mỗi 6 giây.
 * Dừng khi rê chuột / focus vào, và không tự chuyển nếu người xem bật "giảm chuyển động".
 */
function HeroShowcase({ artisans, loading }) {
  const slides = (artisans ?? []).filter((a) => a.coverImage).slice(0, 5);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [shown, setShown] = useState(() => new Set()); // các slide đã tải xong ảnh full
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (paused || reduceMotion || slides.length < 2) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % slides.length), SLIDE_MS);
    return () => clearInterval(id);
  }, [paused, reduceMotion, slides.length]);

  const current = slides[index % Math.max(slides.length, 1)];

  return (
    <section
      aria-label="Triển lãm số làng gốm Bát Tràng"
      className="relative isolate flex min-h-[560px] items-end overflow-hidden bg-ink-900 text-paper-50 md:min-h-[640px] md:h-[calc(100svh-45px)] md:max-h-[820px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {loading && !slides.length && <div aria-hidden className="absolute inset-0 animate-pulse bg-ink-600/40" />}
      {/* Ảnh thumb của slide đang chiếu làm nền tạm (tải rất nhanh); chỉ tải ảnh full của slide hiện tại và slide kế tiếp. */}
      {current && <img src={thumbOf(current.coverImage)} alt="" aria-hidden className="absolute inset-0 -z-30 h-full w-full scale-105 object-cover blur-md" />}
      {slides.map((a, i) => {
        const near = i === index || i === (index + 1) % slides.length || shown.has(i);
        return near ? (
          <img
            key={a.id}
            src={a.coverImage}
            alt=""
            onLoad={() => setShown((prev) => (prev.has(i) ? prev : new Set(prev).add(i)))}
            className={`absolute inset-0 -z-20 h-full w-full object-cover transition-opacity duration-[1400ms] ease-out motion-reduce:transition-none ${i === index && shown.has(i) ? 'opacity-100' : 'opacity-0'}`}
          />
        ) : null;
      })}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-900 via-ink-900/70 to-ink-900/30 md:via-ink-900/55 md:to-ink-900/10" />
      <div aria-hidden className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-ink-900/70 via-ink-900/20 to-transparent md:block" />

      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-10 pt-32 md:grid-cols-[1fr_auto] md:items-end md:pb-14">
        <div className="max-w-2xl">
          <p className="text-sm text-paper-200">Làng gốm Bát Tràng, Gia Lâm, Hà Nội</p>
          <h1 className="mt-3 text-5xl font-bold leading-[1.05] md:text-7xl">
            Triển lãm số làng gốm <span className="whitespace-nowrap">Bát Tràng</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-paper-100">
            Mỗi hộ làm gốm có một gian trưng bày riêng: câu chuyện giữ nghề, những tác phẩm chỉ làm một chiếc và nhật ký từng mẻ lò.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/products" className="btn-primary px-6">Vào xem tác phẩm</Link>
            <Link to="/map" className="btn border border-paper-50/40 px-6 text-paper-50 hover:bg-paper-50/10">Mở bản đồ làng</Link>
          </div>
        </div>

        {current && (
          <div className="md:max-w-xs md:text-right">
            <p className="text-sm text-paper-200">Ảnh đang chiếu</p>
            <Link to={`/artisans/${current.slug}`} className="mt-1 inline-flex min-h-[44px] items-center font-display text-xl font-semibold underline-offset-4 hover:underline">
              {current.shopName}
            </Link>
            {current.craftSpecialty && <p className="text-sm text-paper-200">{current.craftSpecialty}</p>}
            {slides.length > 1 && (
              <div className="mt-3 flex md:justify-end" role="group" aria-label="Chọn ảnh xưởng">
                {slides.map((a, i) => (
                  <button
                    key={a.id}
                    type="button"
                    aria-label={`Xem ảnh ${a.shopName}`}
                    aria-pressed={i === index}
                    onClick={() => setIndex(i)}
                    className="group flex h-11 w-9 items-center justify-center"
                  >
                    <span className={`block h-1 rounded-full transition-all ${i === index ? 'w-7 bg-paper-50' : 'w-3 bg-paper-50/40 group-hover:bg-paper-50/70'}`} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/** Ba lối vào triển lãm: theo hộ, theo loại đồ gốm, theo bản đồ. Mỗi lối có một ảnh thật làm nền. */
function Entrances({ artisans, categories, products }) {
  const openCount = artisans?.filter((a) => a.isOpenForVisit).length;
  const catNames = categories?.slice(0, 3).map((c) => c.name.toLowerCase()).join(', ').replace(/^./, (ch) => ch.toUpperCase());
  const covers = (artisans ?? []).filter((a) => a.coverImage);
  const doors = [
    { to: '/products?view=ho', title: 'Xem theo hộ gia đình', text: artisans ? `${artisans.length} gian trưng bày, mỗi gian là tác phẩm của một hộ làm gốm.` : 'Mỗi gian là tác phẩm của một hộ làm gốm.', img: thumbOf(covers[1]?.coverImage) },
    { to: '/products?view=loai', title: 'Xem theo loại đồ gốm', text: categories ? `${catNames} và ${categories.length - 3} loại khác, đặt cạnh nhau để so sánh.` : 'Bình lọ, ấm chén, bát đĩa và nhiều loại khác.', img: products?.[1]?.thumbnailUrl },
    { to: '/map', title: 'Tìm xưởng để ghé thăm', text: openCount != null ? `${openCount} xưởng nhận khách tham quan, xem giờ mở cửa trên bản đồ làng.` : 'Xem xưởng nào đang mở cửa trên bản đồ làng.', img: thumbOf(covers[2]?.coverImage) },
  ];
  return (
    <nav aria-label="Cách xem triển lãm" className="mx-auto -mt-px grid max-w-6xl gap-3 px-4 pt-10 md:grid-cols-3">
      {doors.map((d) => (
        <Link key={d.to} to={d.to} className="group relative isolate flex min-h-[168px] flex-col justify-end md:min-h-[200px] overflow-hidden rounded-lg bg-ink-900 p-5 text-paper-50 shadow-sm transition hover:shadow-md">
          {d.img && <img src={d.img} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-90 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />}
          <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-900/95 via-ink-900/60 to-ink-900/10" />
          <span className="block font-display text-xl font-semibold">{d.title}</span>
          <span className="mt-2 block text-sm text-paper-100">{d.text}</span>
        </Link>
      ))}
    </nav>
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
            className={`btn shrink-0 rounded-full border ${r.slug === current.slug ? 'border-ink-900 bg-ink-900 text-paper-50' : 'border-paper-200 bg-white text-ink-900 hover:bg-paper-100'}`}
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
  const categories = useAsync(() => listCategories(), []);
  const unique = useAsync(() => listProducts({ isUnique: true, limit: 5 }), []);
  const news = useAsync(() => listNews({ limit: 3 }), []);

  const all = artisans.data?.data;
  const visitable = (all ?? []).filter((a) => a.isOpenForVisit)
    .sort((x, y) => (visitStatus(x).tone === 'now' ? 0 : 1) - (visitStatus(y).tone === 'now' ? 0 : 1));

  return (
    <div className="pb-20">
      <HeroShowcase artisans={visitable.length ? [...visitable, ...(all ?? []).filter((a) => !a.isOpenForVisit)] : all} loading={artisans.loading} />

      <Entrances artisans={all} categories={categories.data?.data} products={unique.data?.data} />

      <div className="mx-auto max-w-6xl px-4">
      <VirtualVisit artisans={all} />

      <Section title="Các gian trưng bày" intro="Bước vào gian của từng hộ để nghe câu chuyện làm nghề và xem tác phẩm của họ." to="/artisans" linkLabel="Tất cả các hộ">
        {artisans.loading && !all ? <CardGridSkeleton count={3} ratio="16/9" />
          : artisans.error ? <ErrorState error={artisans.error} onRetry={artisans.reload} />
          : (
            <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:thin]">
              {all.map((a, i) => <li key={a.id} className="w-[78%] shrink-0 snap-start sm:w-[44%] lg:w-[31%]"><ArtisanCard artisan={a} eager={i < 3} /></li>)}
            </ul>
          )}
      </Section>

      </div>

      <div className="mt-16 bg-ink-900 py-14 text-paper-50 md:mt-20 md:py-20">
        <div className="mx-auto max-w-6xl px-4">
          <Section dark title="Tác phẩm độc bản" intro="Mỗi tác phẩm dưới đây chỉ có một chiếc, do nghệ nhân tự tay tạo dáng và trang trí." to="/products?isUnique=true" linkLabel="Xem tất cả tác phẩm độc bản">
            {unique.loading && !unique.data ? <CardGridSkeleton count={4} />
              : unique.error ? <ErrorState error={unique.error} onRetry={unique.reload} />
              : (
                <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
                  {unique.data.data.map((p, i) => (
                    <div key={p.id} className={i === 0 ? 'col-span-2 lg:row-span-2' : ''}>
                      <ProductCard product={p} large={i === 0} tone="dark" />
                    </div>
                  ))}
                </div>
              )}
          </Section>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4">
      <Section title="Ghé xưởng hôm nay" intro="Các xưởng nhận khách vào xem làm gốm. Giờ mở cửa cập nhật theo giờ hiện tại của bạn." to="/map" linkLabel="Mở bản đồ làng">
        {artisans.loading && !all ? <Skeleton className="h-48" />
          : visitable.length === 0 ? <p className="text-ink-600">Hiện chưa có xưởng nào nhận khách tham quan.</p>
          : (
            <ul className="divide-y divide-paper-200 rounded-lg bg-white shadow-sm">
              {visitable.slice(0, 6).map((a) => (
                <li key={a.id} className="grid items-center gap-x-4 gap-y-1 p-4 sm:grid-cols-[64px_1fr_auto]">
                  <div className="hidden w-16 overflow-hidden rounded sm:block"><ImageWithFallback src={thumbOf(a.coverImage)} alt="" ratio="1/1" /></div>
                  <div className="min-w-0">
                    <Link to={`/artisans/${a.slug}`} className="inline-flex min-h-[44px] items-center font-semibold hover:text-clay-600">{a.shopName}</Link>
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
    </div>
  );
}

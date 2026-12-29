import { Link } from 'react-router-dom';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import { VisitStatus, visitStatus } from '../artisans/visitStatus.jsx';
import teapot from './objects/am-tu-sa.webp';

/** Các xưởng nhận khách, kèm giờ mở cửa thật và đường đi. Ngoài giờ thì đổi tiêu đề, không nói "đang mở cửa". */
export default function OpenNow({ artisans }) {
  const rank = (a) => (visitStatus(a).tone === 'now' ? 0 : 1);
  const places = (artisans ?? []).filter((a) => a.isOpenForVisit).sort((x, y) => rank(x) - rank(y)).slice(0, 3);
  if (!places.length) return null;
  const anyOpen = rank(places[0]) === 0;
  return (
    <section className="mt-14 md:mt-20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 className="text-3xl md:text-4xl">{anyOpen ? 'Đang mở cửa, ghé luôn' : 'Hẹn ghé xưởng nào?'}</h2>
        <Link to="/map" className="inline-flex min-h-[44px] items-center font-medium text-clay-600 underline underline-offset-4">Xem bản đồ làng</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {places.map((a) => (
          <article key={a.id} className="group relative overflow-hidden rounded-3xl">
            <ImageWithFallback src={a.coverImage} alt={`Xưởng ${a.shopName}`} ratio="4/5" />
            <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-white p-4">
              <h3 className="text-lg leading-snug"><Link to={`/artisans/${a.slug}`} className="after:absolute after:inset-0 after:bottom-12 hover:text-clay-600">{a.shopName}</Link></h3>
              <VisitStatus artisan={a} className="mt-1" />
              <Link to={`/map?focus=${a.slug}`} className="relative mt-1 flex min-h-[44px] items-center text-sm font-medium text-lam-700 underline underline-offset-4">Xem đường đi</Link>
            </div>
          </article>
        ))}
        <a href="#tham-quan" className="group relative flex min-h-[260px] flex-col overflow-hidden rounded-3xl bg-clay-500 p-6 text-white">
          <span className="text-3xl font-bold leading-tight">Chưa đi được? Dạo thử một vòng ở đây</span>
          <img src={teapot} alt="" loading="lazy" className="absolute -bottom-3 -right-3 w-[62%] transition duration-300 group-hover:-translate-y-2 group-hover:-rotate-6" />
        </a>
      </div>
    </section>
  );
}

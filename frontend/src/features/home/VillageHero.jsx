import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProductSearchBox from '../catalog/ProductSearchBox.jsx';
import { visitStatus } from '../artisans/visitStatus.jsx';
import VillageScene from './VillageScene.jsx';
import nghe from './objects/nghe.webp';
import binh from './objects/binh.webp';
import hu from './objects/hu.webp';
import amQuai from './objects/am-quai.webp';
import chau from './objects/chau.webp';
import amNgoc from './objects/am-ngoc.webp';

// Mỗi xưởng có một món gốm đại diện trong làng (đều là sản phẩm của chính xưởng đó).
// x: tâm món gốm, y: chân món gốm, w: bề ngang, tính theo khung tranh 1440 x 860.
const SPOTS = [
  { slug: 'xuong-gom-dinh-do', img: nghe, x: 268, y: 588, w: 158 },
  { slug: 'gom-huong-giang', img: binh, x: 560, y: 520, w: 104 },
  { slug: 'gom-co-hoang-hung', img: amQuai, x: 868, y: 516, w: 164 },
  { slug: 'gom-my-nghe-mai-trang', img: hu, x: 1128, y: 640, w: 134 },
  { slug: 'gom-dieu-khac-tuan-dang', img: chau, x: 846, y: 776, w: 176 },
  { slug: 'gom-minh-long', img: amNgoc, x: 494, y: 776, w: 158 },
];
const pct = (v, total) => `${(v / total) * 100}%`;

function Spot({ spot, artisan }) {
  const openNow = visitStatus(artisan).tone === 'now';
  return (
    <Link
      to={`/artisans/${artisan.slug}`}
      aria-label={`Vào ${artisan.shopName}${openNow ? ', đang mở cửa' : ''}`}
      className="group absolute flex flex-col items-center rounded-2xl"
      style={{ left: pct(spot.x, 1440), bottom: pct(860 - spot.y - 52, 860), width: pct(Math.max(spot.w, 170), 1440), transform: 'translateX(-50%)' }}
    >
      <span className="relative flex w-full justify-center">
        <span aria-hidden className="absolute -bottom-1 h-3 w-3/4 rounded-[50%] bg-ink-900/20 blur-[3px] transition group-hover:scale-75" />
        <img src={spot.img} alt="" className="relative transition duration-300 ease-out group-hover:-translate-y-3 group-hover:-rotate-3 group-focus-visible:-translate-y-3" style={{ width: pct(spot.w, Math.max(spot.w, 170)) }} />
      </span>
      <span className="mt-2 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink-900 shadow-md transition group-hover:bg-lam-700 group-hover:text-white lg:text-sm">
        {openNow && <span aria-hidden className="mr-1.5 inline-block h-2 w-2 rounded-full bg-success-600 ring-2 ring-white" />}
        {artisan.shopName}
      </span>
    </Link>
  );
}

/** Đầu trang chủ: ngôi làng minh hoạ, bấm vào món gốm để vào xưởng làm ra nó. Điện thoại thì vuốt ngang để dạo làng. */
export default function VillageHero({ artisans }) {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const bySlug = new Map((artisans ?? []).map((a) => [a.slug, a]));
  return (
    <section aria-label="Lạc vào làng gốm Bát Tràng" className="relative overflow-hidden bg-gradient-to-b from-[#DDEFF8] to-[#F3F8F4]">
      <div className="relative z-10 mx-auto max-w-2xl px-4 pt-10 text-center lg:absolute lg:inset-x-0 lg:top-0 lg:pt-[3.2vw] min-[1500px]:pt-12">
        <h1 className="text-[2.4rem] font-extrabold leading-[1.1] tracking-tight text-lam-900 sm:text-6xl xl:text-7xl">Lạc vào làng gốm</h1>
        <p className="mt-3 text-base text-ink-900 sm:text-lg">Bấm vào món gốm để gặp người làm ra nó ở Bát Tràng.</p>
        <div className="mx-auto mt-4 max-w-md text-left">
          <ProductSearchBox hero value={text} onChange={setText} onSubmit={(v) => navigate(v ? `/products?search=${encodeURIComponent(v)}` : '/products')} />
        </div>
      </div>
      <div className="-mt-28 overflow-x-auto overflow-y-hidden [scrollbar-width:none] sm:-mt-24 lg:mt-0 lg:overflow-visible [&::-webkit-scrollbar]:hidden">
        <div className="relative mx-auto aspect-[1440/860] w-[940px] lg:w-full lg:max-w-[1500px]">
          <VillageScene />
          {SPOTS.filter((s) => bySlug.has(s.slug)).map((s) => <Spot key={s.slug} spot={s} artisan={bySlug.get(s.slug)} />)}
        </div>
      </div>
      <p className="bg-celadon-100 py-2 text-center text-xs font-medium text-ink-900 lg:hidden">Vuốt ngang để dạo làng</p>
    </section>
  );
}

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useImageZoom } from '../../hooks/useImageZoom.js';
import { Link } from 'react-router-dom';
import { thumbOf } from '../../utils/image.js';
import { workTitle } from '../catalog/exhibit.js';
import { TOUR_IMAGES } from './showroomSpots.js';

const ZOOM = 1.3; // ảnh lớn hơn khung để người xem kéo nhìn quanh

/**
 * "Bước vào gian trưng bày": ảnh bìa xưởng phóng lớn hơn khung, kéo (hoặc vuốt) để nhìn quanh,
 * các điểm sáng trên ảnh mở thẻ tác phẩm hoặc lời giới thiệu. Nút "Điểm tiếp theo" dẫn tham quan lần lượt.
 */
export default function ShowroomViewer({ artisan, spots, className = '' }) {
  const frame = useRef(null);
  const tourImage = TOUR_IMAGES[artisan.slug];
  const { scale, handlers } = useImageZoom(frame);
  const [img, setImg] = useState(null); // kích thước ảnh gốc
  const [box, setBox] = useState(null); // kích thước ảnh khi hiển thị
  const [active, setActive] = useState(null);
  const [loaded, setLoaded] = useState(false);

  // Tính kích thước ảnh theo khung: phủ kín khung rồi phóng thêm ZOOM, giữ đúng tỉ lệ để toạ độ % khớp.
  const layout = useCallback(() => {
    const el = frame.current;
    if (!el || !img) return;
    const s = Math.max(el.clientWidth / img.w, el.clientHeight / img.h) * ZOOM;
    setBox({ w: Math.round(img.w * s), h: Math.round(img.h * s) });
  }, [img]);

  useLayoutEffect(() => {
    layout();
    const ro = new ResizeObserver(layout);
    if (frame.current) ro.observe(frame.current);
    return () => ro.disconnect();
  }, [layout]);

  // Lần đầu: đặt ảnh vào giữa khung.
  useEffect(() => {
    const el = frame.current;
    if (!el || !box) return;
    el.scrollLeft = (box.w - el.clientWidth) / 2;
    el.scrollTop = (box.h - el.clientHeight) / 2;
  }, [box]);

  const scrollToSpot = (i) => {
    const el = frame.current;
    if (!el || !box) return;
    const s = spots[i];
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({
      left: (s.x / 100) * box.w * scale - el.clientWidth / 2,
      top: (s.y / 100) * box.h * scale - el.clientHeight / 2,
      behavior: reduce ? 'auto' : 'smooth',
    });
    setActive(i);
  };

  const current = active != null ? spots[active] : null;

  return (
    <section aria-label={`Tham quan gian trưng bày ${artisan.shopName}`} className={`relative overflow-hidden rounded-lg bg-ink-900 text-paper-50 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 p-3">
        <div>
          <p className="text-sm text-paper-200">Tham quan gian trưng bày</p>
          <p className="font-display text-xl font-semibold">{artisan.shopName}</p>
        </div>
        {spots.length > 1 && (
          <button
            type="button"
            onClick={() => scrollToSpot(active == null ? 0 : (active + 1) % spots.length)}
            className="btn bg-paper-50 text-ink-900 shadow-md hover:bg-paper-100"
          >
            {active == null ? 'Bắt đầu tham quan' : `Điểm tiếp theo (${active + 1}/${spots.length})`}
          </button>
        )}
      </div>
      <div
        ref={frame}
        className="h-[48svh] min-h-[280px] max-h-[720px] sm:h-[56vh] cursor-grab overflow-auto overscroll-contain active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        {...handlers}
      >
        <div className="relative" style={box ? { width: box.w * scale, height: box.h * scale } : { width: '100%', height: '100%' }}>
          {/* Ảnh thumb (~40KB) hiện ngay và mờ nhẹ, ảnh full tải xong mới hiện rõ lên trên. */}
          {!tourImage && <img
            src={thumbOf(artisan.coverImage)}
            alt=""
            aria-hidden
            draggable={false}
            onLoad={(e) => setImg((cur) => cur ?? { w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
            className="absolute inset-0 h-full w-full select-none object-cover blur-[2px]"
          />}
          <img
            src={tourImage?.src ?? artisan.coverImage}
            alt={tourImage?.alt ?? `Gian trưng bày của ${artisan.shopName}`}
            draggable={false}
            onLoad={({ currentTarget: photo }) => {
              const h = photo.naturalHeight;
              setImg({ w: tourImage?.aspect ? h * tourImage.aspect : photo.naturalWidth, h });
              setLoaded(true);
            }}
            className={`absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          />
          {box && spots.map((s, i) => (
            <button
              key={`${s.x}-${s.y}`}
              type="button"
              onClick={() => (active === i ? setActive(null) : scrollToSpot(i))}
              aria-label={`Điểm ${i + 1}. ${s.title}`}
              aria-expanded={active === i}
              className="group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
              style={{ left: `${s.x}%`, top: `${s.y}%` }}
            >
              <span aria-hidden className="absolute h-8 w-8 rounded-full bg-paper-50/40 motion-safe:animate-ping" />
              <span aria-hidden className={`relative flex h-6 w-6 items-center justify-center rounded-full border-2 border-paper-50 text-xs font-bold shadow-md transition ${active === i ? 'bg-clay-500' : 'bg-ink-900/60 group-hover:bg-clay-500'}`}>
                {i + 1}
              </span>
            </button>
          ))}
        </div>
      </div>

      {tourImage && (
        <p className="px-3 py-2 text-xs text-paper-200">
          Ảnh minh họa gốm Bát Tràng · <a className="underline" href={`https://commons.wikimedia.org/wiki/File:${tourImage.source}`} target="_blank" rel="noreferrer">{tourImage.author}</a>
          {' · '}<a className="underline" href={`https://creativecommons.org/licenses/by-sa/${tourImage.license}/`} target="_blank" rel="noreferrer">CC BY-SA {tourImage.license}</a> · Đã cắt và chỉnh màu
        </p>
      )}
      {current && (
        <div aria-live="polite" className="relative bg-paper-50 p-4 pr-12 text-ink-900">
          <p className="font-display text-lg font-semibold">{current.title}</p>
          <p className="mt-1 text-sm leading-relaxed">{current.note}</p>
          {current.item && (
            <Link to={`/products/${current.item.slug}`} className="mt-3 flex items-center gap-3 border-t border-ink-900/10 pt-3">
              <img src={current.item.thumbnailUrl ?? thumbOf(current.item.images?.[0]?.url)} alt="" className="h-14 w-16 shrink-0 rounded object-cover" />
              <span>
                <span className="block text-xs text-ink-600">Tác phẩm liên quan</span>
                <span className="text-sm font-medium text-clay-600 underline underline-offset-4">{workTitle(current.item.name, artisan.shopName)}</span>
              </span>
            </Link>
          )}
          <button type="button" onClick={() => setActive(null)} className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center text-ink-600 hover:text-ink-900" aria-label="Đóng">✕</button>
        </div>
      )}
    </section>
  );
}

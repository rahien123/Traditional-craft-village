import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { thumbOf } from '../../utils/image.js';
import { workTitle } from '../catalog/exhibit.js';

const ZOOM = 1.3; // ảnh lớn hơn khung để người xem kéo nhìn quanh

/**
 * "Bước vào gian trưng bày": ảnh bìa xưởng phóng lớn hơn khung, kéo (hoặc vuốt) để nhìn quanh,
 * các điểm sáng trên ảnh mở thẻ tác phẩm hoặc lời giới thiệu. Nút "Điểm tiếp theo" dẫn tham quan lần lượt.
 */
export default function ShowroomViewer({ artisan, spots, className = '' }) {
  const frame = useRef(null);
  const drag = useRef(null);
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
      left: (s.x / 100) * box.w - el.clientWidth / 2,
      top: (s.y / 100) * box.h - el.clientHeight / 2,
      behavior: reduce ? 'auto' : 'smooth',
    });
    setActive(i);
  };

  // Kéo bằng chuột trên máy tính; điện thoại dùng vuốt cuộn sẵn có.
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button,a')) return;
    drag.current = { x: e.clientX, y: e.clientY, left: frame.current.scrollLeft, top: frame.current.scrollTop };
    frame.current.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    frame.current.scrollLeft = d.left - (e.clientX - d.x);
    frame.current.scrollTop = d.top - (e.clientY - d.y);
  };
  const onPointerUp = () => { drag.current = null; };

  const current = active != null ? spots[active] : null;

  return (
    <section aria-label={`Tham quan gian trưng bày ${artisan.shopName}`} className={`relative overflow-hidden rounded-lg bg-ink-900 text-paper-50 ${className}`}>
      <div
        ref={frame}
        className="h-[62vh] max-h-[720px] min-h-[380px] cursor-grab overflow-auto overscroll-contain active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="relative" style={box ? { width: box.w, height: box.h } : { width: '100%', height: '100%' }}>
          {/* Ảnh thumb (~40KB) hiện ngay và mờ nhẹ, ảnh full tải xong mới hiện rõ lên trên. */}
          <img
            src={thumbOf(artisan.coverImage)}
            alt=""
            aria-hidden
            draggable={false}
            onLoad={(e) => setImg((cur) => cur ?? { w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
            className="absolute inset-0 h-full w-full select-none object-cover blur-[2px]"
          />
          <img
            src={artisan.coverImage}
            alt={`Bên trong xưởng ${artisan.shopName}`}
            draggable={false}
            onLoad={(e) => { setImg({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight }); setLoaded(true); }}
            className={`absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          />
          {box && spots.map((s, i) => (
            <button
              key={`${s.x}-${s.y}`}
              type="button"
              onClick={() => (active === i ? setActive(null) : scrollToSpot(i))}
              aria-label={s.item ? `Xem ${workTitle(s.item.name, artisan.shopName)}` : `Điểm giới thiệu ${i + 1}`}
              aria-expanded={active === i}
              className="group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
              style={{ left: `${s.x}%`, top: `${s.y}%` }}
            >
              <span aria-hidden className="absolute h-8 w-8 rounded-full bg-paper-50/40 motion-safe:animate-ping" />
              <span aria-hidden className={`relative flex h-6 w-6 items-center justify-center rounded-full border-2 border-paper-50 text-xs font-bold shadow-md transition ${active === i ? 'bg-clay-500' : 'bg-ink-900/60 group-hover:bg-clay-500'}`}>
                {s.item ? '+' : 'i'}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 bg-gradient-to-b from-ink-900/80 to-transparent p-4 pb-10">
        <div>
          <p className="text-sm text-paper-200">Tham quan gian trưng bày</p>
          <p className="font-display text-xl font-semibold">{artisan.shopName}</p>
        </div>
        <p className="hidden max-w-[16rem] text-right text-sm text-paper-200 sm:block">Kéo để nhìn quanh xưởng. Bấm vào điểm sáng để xem gần.</p>
      </div>

      {current && (
        <div className="absolute inset-x-3 bottom-3 rounded-lg bg-paper-50 p-3 text-ink-900 shadow-md sm:inset-x-auto sm:left-4 sm:w-80">
          {current.item ? (
            <div className="flex gap-3">
              <img src={current.item.thumbnailUrl ?? thumbOf(current.item.images?.[0]?.url)} alt="" className="h-20 w-24 shrink-0 rounded object-cover" />
              <div className="min-w-0">
                <p className="font-display font-semibold leading-snug">{workTitle(current.item.name, artisan.shopName)}</p>
                {current.item.isUnique && <p className="mt-1 text-xs font-medium">Độc bản</p>}
                <Link to={`/products/${current.item.slug}`} className="mt-1 inline-flex min-h-[44px] items-center text-sm font-medium text-clay-600 underline underline-offset-4">Xem tác phẩm</Link>
              </div>
            </div>
          ) : (
            <p className="text-sm leading-relaxed">{current.note}</p>
          )}
          <button type="button" onClick={() => setActive(null)} className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center text-ink-600 hover:text-ink-900" aria-label="Đóng">✕</button>
        </div>
      )}

      {spots.length > 1 && (
        <button
          type="button"
          onClick={() => scrollToSpot(active == null ? 0 : (active + 1) % spots.length)}
          className="btn absolute bottom-3 right-3 bg-paper-50 text-ink-900 shadow-md hover:bg-paper-100"
          style={current ? { bottom: 'auto', top: '4.5rem' } : undefined}
        >
          {active == null ? 'Bắt đầu tham quan' : `Điểm tiếp theo (${active + 1}/${spots.length})`}
        </button>
      )}
    </section>
  );
}

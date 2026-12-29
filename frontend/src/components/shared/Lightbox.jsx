import { useLayoutEffect, useRef, useState } from 'react';
import { useImageZoom } from '../../hooks/useImageZoom.js';

function PhotoDialog({ image, alt, onClose }) {
  const dialog = useRef(null);
  const frame = useRef(null);
  const [ratio, setRatio] = useState(1);
  const { scale, centerZoom, handlers } = useImageZoom(frame);

  useLayoutEffect(() => {
    dialog.current.showModal();
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = previous; };
  }, []);

  return (
    <dialog ref={dialog} aria-label={alt} onClose={onClose}
      onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}
      className="m-auto max-h-none w-[94vw] max-w-5xl overflow-hidden rounded-lg bg-ink-900 p-0 backdrop:bg-ink-900/80">
      <div ref={frame} {...handlers}
        style={{ ...handlers.style, aspectRatio: ratio, width: `min(100%, (100dvh - 80px) * ${ratio})` }}
        className="mx-auto cursor-grab overflow-auto overscroll-contain active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <img src={image} alt={alt} draggable={false} onLoad={({ currentTarget }) => setRatio(currentTarget.naturalWidth / currentTarget.naturalHeight)}
          className="max-w-none select-none object-contain"
          style={{ width: scale * 100 + '%', height: scale * 100 + '%' }} />
      </div>
      <div className="flex items-center justify-center gap-1 bg-paper-50 py-2">
        <button type="button" className="btn-ghost" aria-label="Thu nhỏ ảnh" disabled={scale <= 1} onClick={() => centerZoom(scale - 0.5)}>−</button>
        <button type="button" className="btn w-16 px-0" aria-label="Đặt lại kích thước ảnh" onClick={() => centerZoom(1)}>{Math.round(scale * 100)}%</button>
        <button type="button" className="btn-ghost" aria-label="Phóng to thêm" disabled={scale >= 4} onClick={() => centerZoom(scale + 0.5)}>+</button>
        <button type="button" className="btn-primary" onClick={() => dialog.current.close()}>Đóng ảnh</button>
      </div>
    </dialog>
  );
}

export default function Lightbox({ image, alt, onClose }) {
  return image ? <PhotoDialog key={image} image={image} alt={alt} onClose={onClose} /> : null;
}

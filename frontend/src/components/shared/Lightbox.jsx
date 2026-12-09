import { useEffect, useRef } from 'react';

export default function Lightbox({ image, alt, onClose }) {
  const ref = useRef(null);
  useEffect(() => { if (image) ref.current?.showModal(); }, [image]);
  if (!image) return null;
  return (
    <dialog ref={ref} onClose={onClose} onClick={onClose} className="max-h-[92vh] max-w-[92vw] bg-transparent p-0 backdrop:bg-ink-900/80">
      <img src={image} alt={alt} className="max-h-[88vh] max-w-[92vw] rounded-lg object-contain" />
      <button className="btn-ghost mt-2 w-full" onClick={onClose}>Đóng ảnh</button>
    </dialog>
  );
}

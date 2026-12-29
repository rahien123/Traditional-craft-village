import { useRef } from 'react';
import { useImageZoom } from '../../hooks/useImageZoom.js';

export default function ZoomablePhoto({ label, onOpen, ratio = '1/1', children }) {
  const frame = useRef(null);
  const { scale, handlers } = useImageZoom(frame);
  return (
    <div ref={frame} {...handlers} style={{ aspectRatio: ratio }}
      className="w-full overflow-auto rounded-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <button type="button" aria-label={label} onClick={onOpen} className="block"
        style={{ width: scale * 100 + '%' }}>
        {children}
      </button>
    </div>
  );
}

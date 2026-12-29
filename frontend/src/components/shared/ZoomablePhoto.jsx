import { useRef } from 'react';
import { useImageZoom } from '../../hooks/useImageZoom.js';

export default function ZoomablePhoto({ label, onOpen, children }) {
  const frame = useRef(null);
  const { scale, handlers } = useImageZoom(frame);
  return (
    <div ref={frame} {...handlers}
      className="aspect-square w-full overflow-auto rounded-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <button type="button" aria-label={label} onClick={onOpen} className="block"
        style={{ width: scale * 100 + '%' }}>
        {children}
      </button>
    </div>
  );
}

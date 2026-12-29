import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Ảnh có aspect-ratio cố định; nền paper-100 khi đang tải hoặc lỗi.
 * `ratio`: '4/3' (thẻ sản phẩm), '16/9' (bìa xưởng), '1/1' (gallery).
 */
export default function ImageWithFallback({ src, alt, ratio = '4/3', eager = false, className = '' }) {
  const img = useRef(null);
  const [state, setState] = useState(src ? 'loading' : 'error');

  // src có thể đến muộn hoặc đổi (dữ liệu tải xong sau, đổi ảnh trong gallery): đặt lại trạng thái.
  // Ảnh lấy từ bộ nhớ đệm của trình duyệt có thể tải xong trước khi React gắn onLoad,
  // nên kiểm tra img.complete để không bị kẹt ở trạng thái "đang tải" (ảnh vô hình).
  useLayoutEffect(() => {
    if (!src) { setState('error'); return; }
    const el = img.current;
    if (el?.complete) setState(el.naturalWidth > 0 ? 'ok' : 'error');
    else setState('loading');
  }, [src]);

  return (
    <div className={`relative w-full overflow-hidden bg-paper-100 ${className}`} style={{ aspectRatio: ratio }}>
      {src && state !== 'error' && (
        <img
          ref={img}
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          onLoad={() => setState('ok')}
          onError={() => setState('error')}
          className={`h-full w-full object-cover transition-opacity ${state === 'ok' ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      {state === 'error' && (
        <span className="absolute inset-0 flex items-center justify-center px-2 text-center text-xs text-ink-600">
          Chưa có ảnh
        </span>
      )}
    </div>
  );
}

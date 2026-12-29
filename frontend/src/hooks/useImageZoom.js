import { useLayoutEffect, useRef, useState } from 'react';

// Keep the point between the fingers under the same part of the image.
export function useImageZoom(frame) {
  const [scale, setScale] = useState(1);
  const pending = useRef(null);
  const drag = useRef(null);

  useLayoutEffect(() => {
    const el = frame.current;
    function preventPageZoom(event) {
      if (event.touches.length > 1 && event.cancelable) event.preventDefault();
    }
    el.addEventListener('touchstart', preventPageZoom, { passive: false });
    el.addEventListener('touchmove', preventPageZoom, { passive: false });
    return () => {
      el.removeEventListener('touchstart', preventPageZoom);
      el.removeEventListener('touchmove', preventPageZoom);
    };
  }, [frame]);

  function zoomTo(value, x, y, nextX = x, nextY = y) {
    const el = frame.current;
    const target = Math.min(4, Math.max(1, value));
    if (!el || target === scale) return;
    const ratio = target / scale;
    pending.current = {
      left: (el.scrollLeft + x) * ratio - nextX,
      top: (el.scrollTop + y) * ratio - nextY,
    };
    setScale(target);
  }

  useLayoutEffect(() => {
    if (pending.current) {
      frame.current.scrollTo(pending.current);
      pending.current = null;
    }
  }, [frame, scale]);

  function centerZoom(value) {
    const el = frame.current;
    zoomTo(value, el.clientWidth / 2, el.clientHeight / 2);
  }

  const pinch = useRef(null);
  function trackTouches(event) {
    if (event.touches.length !== 2) {
      pinch.current = null;
      return;
    }
    const [a, b] = event.touches;
    const rect = frame.current.getBoundingClientRect();
    const point = {
      x: (a.clientX + b.clientX) / 2 - rect.left,
      y: (a.clientY + b.clientY) / 2 - rect.top,
      distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    };
    const prev = pinch.current;
    if (prev?.distance && point.distance) {
      zoomTo(scale * point.distance / prev.distance, prev.x, prev.y, point.x, point.y);
    }
    pinch.current = point;
  }

  function startDrag(event) {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button,a')) return;
    const el = frame.current;
    drag.current = { x: event.clientX + el.scrollLeft, y: event.clientY + el.scrollTop };
    el.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    if (!drag.current) return;
    frame.current.scrollTo(drag.current.x - event.clientX, drag.current.y - event.clientY);
  }

  const handlers = {
    style: { touchAction: 'pan-x pan-y' },
    onTouchStart: trackTouches,
    onTouchMove: trackTouches,
    onTouchEnd: trackTouches,
    onTouchCancel: trackTouches,
    onPointerDown: startDrag,
    onPointerMove: moveDrag,
    onLostPointerCapture: () => { drag.current = null; },
    onDoubleClick: (event) => {
      if (event.target.closest('button,a')) return;
      const rect = frame.current.getBoundingClientRect();
      zoomTo(scale > 1 ? 1 : 2, event.clientX - rect.left, event.clientY - rect.top);
    },
  };
  return { scale, centerZoom, handlers };
}

import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listProducts } from '../../api/catalog.api.js';
import { useDebounce } from '../../hooks/useDebounce.js';

/**
 * Ô tìm kiếm có gợi ý: gõ -> useDebounce 300ms -> GET /products?search=&limit=5, không reload trang.
 * - Chọn gợi ý (bấm / ↑↓ + Enter) -> sang trang chi tiết.
 * - Enter khi không chọn gợi ý -> gọi onSubmit(text) để lọc danh mục.
 */
export default function ProductSearchBox({ value, onChange, onSubmit }) {
  const navigate = useNavigate();
  const listId = useId();
  const debounced = useDebounce(value.trim(), 300);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef(null);

  useEffect(() => {
    if (debounced.length < 2) { setItems([]); return undefined; }
    let stale = false;
    listProducts({ search: debounced, limit: 5 })
      .then(({ data }) => { if (!stale) { setItems(data); setActive(-1); } })
      .catch(() => { if (!stale) setItems([]); });
    return () => { stale = true; };
  }, [debounced]);

  useEffect(() => {
    const close = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const show = open && items.length > 0 && value.trim().length >= 2;

  function onKeyDown(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, -1)); }
    else if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (show && active >= 0) navigate(`/products/${items[active].slug}`);
      else { setOpen(false); onSubmit?.(value.trim()); }
    }
  }

  return (
    <div ref={box} className="relative">
      <input
        type="search" className="input" placeholder="Tìm sản phẩm, ví dụ: bình men lam" value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)} onKeyDown={onKeyDown}
        role="combobox" aria-expanded={show} aria-controls={listId} aria-autocomplete="list" aria-label="Tìm sản phẩm"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
      />
      {show && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg bg-white shadow-md">
          {items.map((p, i) => (
            <li key={p.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <button type="button" onMouseEnter={() => setActive(i)} onClick={() => navigate(`/products/${p.slug}`)}
                className={`flex min-h-[44px] w-full items-center gap-3 px-3 py-2 text-left text-sm ${i === active ? 'bg-paper-100' : ''}`}>
                {p.thumbnailUrl && <img src={p.thumbnailUrl} alt="" className="h-9 w-9 rounded object-cover" />}
                <span className="flex-1 truncate">{p.name}</span>
                <span className="text-xs text-ink-600">{p.artisan?.shopName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

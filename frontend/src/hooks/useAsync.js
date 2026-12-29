import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Tải dữ liệu với 3 trạng thái: loading / error / data. `reload()` gọi lại.
 * Bỏ qua kết quả của request cũ (race khi đổi bộ lọc nhanh).
 */
export function useAsync(fn, deps) {
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const run = useRef(0);

  const load = useCallback(() => {
    const id = ++run.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn()
      .then((data) => id === run.current && setState({ loading: false, error: null, data }))
      .catch((error) => id === run.current && setState({ loading: false, error, data: null }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    load();
    return () => { run.current += 1; };
  }, [load]);

  return { ...state, reload: load };
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { listArtisans } from '../../api/artisans.api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { CardGridSkeleton, EmptyState, ErrorState } from '../../components/ui/States.jsx';
import ArtisanCard from './ArtisanCard.jsx';

export default function ArtisanListPage() {
  const [text, setText] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const search = useDebounce(text.trim(), 300);
  const { data, loading, error, reload } = useAsync(
    () => listArtisans({ search: search || undefined, openOnly: openOnly ? true : undefined, limit: 50 }),
    [search, openOnly],
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-4xl">Các hộ làm gốm</h1><p className="mt-2 max-w-2xl text-ink-600">Mỗi hộ có một gian trưng bày riêng: câu chuyện làm nghề, tác phẩm và nhật ký sản xuất.</p></div>
        <Link to="/map" className="btn-ghost">Xem trên bản đồ làng</Link>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <input type="search" className="input max-w-sm" placeholder="Tìm theo tên hộ hoặc dòng gốm" aria-label="Tìm hộ làm gốm" value={text} onChange={(e) => setText(e.target.value)} />
        <label className="flex min-h-[44px] items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} /> Chỉ xưởng nhận khách tham quan
        </label>
      </div>
      <div className="mt-6">
        {loading && !data ? <CardGridSkeleton count={6} ratio="16/9" />
          : error ? <ErrorState error={error} onRetry={reload} />
          : data.data.length === 0 ? <EmptyState title="Không tìm thấy hộ phù hợp" hint="Thử từ khoá khác hoặc bỏ lọc." />
          : <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.data.map((a, i) => <ArtisanCard key={a.id} artisan={a} eager={i < 3} />)}</div>}
      </div>
    </div>
  );
}

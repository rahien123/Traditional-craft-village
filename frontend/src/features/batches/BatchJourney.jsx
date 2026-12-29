import { Link } from 'react-router-dom';
import { getTrace } from '../../api/batches.api.js';
import { useAsync } from '../../hooks/useAsync.js';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import { ErrorState, Skeleton } from '../../components/ui/States.jsx';
import { formatDate } from '../../utils/format.js';

/**
 * "Từ đất đến gốm": các công đoạn đã ghi của lô làm ra sản phẩm đang xem.
 * Chỉ dùng cho sản phẩm có gắn lô; dữ liệu lấy từ GET /trace/:batchCode (công khai).
 */
export default function BatchJourney({ batchCode }) {
  const { data, error, reload } = useAsync(() => getTrace(batchCode), [batchCode]);
  const batch = data?.data;
  const steps = batch?.logs ?? [];
  if (batch && steps.length === 0) return null;
  return (
    <section id="nhat-ky" aria-labelledby="nhat-ky-title" className="mt-16 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="max-w-2xl">
          <h2 id="nhat-ky-title" className="text-2xl md:text-3xl">Từ đất đến gốm</h2>
          <p className="mt-2 text-ink-600">Các công đoạn xưởng đã ghi lại cho lô làm ra tác phẩm này.</p>
        </div>
        <Link to={`/trace/${batchCode}`} className="inline-flex min-h-[44px] items-center text-sm font-medium text-clay-600 underline underline-offset-4">Trang truy xuất của lô</Link>
      </div>
      <div className="mt-6">
        {error ? <ErrorState error={error} onRetry={reload} />
          : !batch ? <Skeleton className="h-64" />
          : (
            <ol className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-4 md:gap-y-8 md:px-0 lg:grid-cols-5">
              {steps.map((l) => (
                <li key={l.id} className="w-[58%] shrink-0 snap-start sm:w-[36%] md:w-auto">
                  <div className="overflow-hidden rounded-b-2xl rounded-t-full"><ImageWithFallback src={l.thumbnailUrl} alt={l.stageName} ratio="3/4" /></div>
                  <p className="mt-3 text-xs text-ink-600">Bước {l.stepOrder}, {formatDate(l.loggedAt)}</p>
                  <h3 className="mt-1 text-lg leading-snug">{l.stageName}</h3>
                  {l.description && <p className="mt-1 text-sm text-ink-600">{l.description}</p>}
                </li>
              ))}
            </ol>
          )}
      </div>
    </section>
  );
}

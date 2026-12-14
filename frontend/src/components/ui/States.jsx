import { errorMessage } from '../../api/client.js';

export function Skeleton({ className = '', ratio }) {
  return <div aria-hidden style={ratio ? { aspectRatio: ratio } : undefined} className={`animate-pulse rounded-lg bg-paper-100 ${className}`} />;
}

/** Lưới skeleton cùng kích thước thẻ thật để trang không nhảy. */
export function CardGridSkeleton({ count = 8, ratio = '4/3' }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4" role="status" aria-label="Đang tải">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card">
          <Skeleton ratio={ratio} className="rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, hint, action }) {
  return (
    <div className="rounded-lg bg-paper-100 px-6 py-12 text-center">
      <p className="font-display text-lg">{title}</p>
      {hint && <p className="mt-1 text-sm text-ink-600">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div role="alert" className="rounded-lg bg-clay-100 px-6 py-10 text-center">
      <p className="font-medium">{errorMessage(error)}</p>
      {onRetry && <button className="btn-primary mt-4" onClick={onRetry}>Thử lại</button>}
    </div>
  );
}

export function Badge({ tone = 'clay', children }) {
  const tones = { clay: 'bg-clay-100 text-clay-600', celadon: 'bg-celadon-100 text-celadon-700', gold: 'bg-gold-500/15 text-ink-900', muted: 'bg-paper-200 text-ink-600' };
  return <span className={`badge ${tones[tone]}`}>{children}</span>;
}

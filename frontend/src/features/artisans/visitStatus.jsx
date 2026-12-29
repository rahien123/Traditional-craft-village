/**
 * Trạng thái đón khách tính từ isOpenForVisit + openingHours ("08:00 - 17:30").
 * Giờ lấy theo đồng hồ máy người xem (khách ở Việt Nam).
 */
const HOURS = /(\d{1,2})[:h](\d{2})\s*[-–]\s*(\d{1,2})[:h](\d{2})/;

export function visitStatus(artisan, now = new Date()) {
  if (!artisan?.isOpenForVisit) return { tone: 'off', text: 'Chưa nhận khách tham quan' };
  const m = HOURS.exec(artisan.openingHours ?? '');
  if (!m) return { tone: 'later', text: 'Nhận khách tham quan' };
  const [open, close] = [Number(m[1]) * 60 + Number(m[2]), Number(m[3]) * 60 + Number(m[4])];
  const openText = `${m[1].padStart(2, '0')}:${m[2]}`;
  const closeText = `${m[3].padStart(2, '0')}:${m[4]}`;
  const minutes = now.getHours() * 60 + now.getMinutes();
  if (minutes >= open && minutes < close) return { tone: 'now', text: `Đang mở cửa, đến ${closeText}` };
  if (minutes < open) return { tone: 'later', text: `Hôm nay mở cửa lúc ${openText}` };
  return { tone: 'later', text: `Đã đóng cửa, mở lại lúc ${openText}` };
}

const DOT = { now: 'bg-celadon-700', later: 'bg-clay-500', off: 'bg-paper-200 ring-1 ring-ink-600/30' };
const TEXT = { now: 'text-celadon-700', later: 'text-clay-600', off: 'text-ink-600' };

export function VisitStatus({ artisan, className = '' }) {
  const s = visitStatus(artisan);
  return (
    <span className={`inline-flex items-center gap-2 text-sm ${TEXT[s.tone]} ${className}`}>
      <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${DOT[s.tone]}`} />
      {s.text}
    </span>
  );
}

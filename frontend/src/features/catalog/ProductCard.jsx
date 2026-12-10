import { Link } from 'react-router-dom';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import { workTitle } from './exhibit.js';

/**
 * Thẻ tác phẩm kiểu nhãn trưng bày: ảnh đặt trên nền giấy, dưới là tên, hộ làm ra và dấu độc bản.
 * Không hiện giá ở lưới (trang là triển lãm, giá chỉ để tham khảo ở trang chi tiết).
 * Lưới chỉ dùng thumbnailUrl (05 mục 3).
 */
export default function ProductCard({ product, eager = false, showArtisan = true, hasLog = false, large = false, tone = 'light' }) {
  const shop = product.artisan?.shopName;
  // tone="dark": dùng trên dải nền ink-900 (phòng trưng bày tối ở trang chủ).
  const dark = tone === 'dark';
  return (
    <Link to={`/products/${product.slug}`} className="group block rounded-lg focus-visible:outline-offset-4">
      <div className={`rounded-lg p-2 transition sm:p-3 ${dark ? 'bg-white/5 group-hover:bg-white/10' : 'bg-paper-100 group-hover:bg-paper-200'}`}>
        <ImageWithFallback src={product.thumbnailUrl} alt={product.name} ratio="4/3" eager={eager} className="rounded" />
      </div>
      <div className={`mt-3 border-l-2 pl-3 group-hover:border-clay-500 ${dark ? 'border-white/20' : 'border-paper-200'}`}>
        <h3 className={`font-display font-semibold leading-snug ${large ? 'text-xl' : 'line-clamp-2 text-base'}`}>{workTitle(product.name, shop)}</h3>
        {showArtisan && shop && <p className={`mt-0.5 line-clamp-1 text-sm ${dark ? 'text-paper-200' : 'text-ink-600'}`}>{shop}</p>}
        {(product.isUnique || hasLog) && (
          <p className={`mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium ${dark ? 'text-paper-100' : 'text-ink-900'}`}>
            {product.isUnique && <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rotate-45 bg-gold-500" />Độc bản</span>}
            {hasLog && <span className={`inline-flex items-center gap-1.5 ${dark ? 'text-celadon-100' : 'text-celadon-700'}`}><span aria-hidden className="h-2 w-2 rounded-full border-2 border-current" />Có nhật ký sản xuất</span>}
          </p>
        )}
      </div>
    </Link>
  );
}

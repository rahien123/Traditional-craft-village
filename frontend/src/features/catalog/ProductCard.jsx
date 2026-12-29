import { Link } from 'react-router-dom';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import { formatCurrency } from '../../utils/format.js';
import { workTitle } from './exhibit.js';

/**
 * Thẻ tác phẩm kiểu nhãn trưng bày: ảnh đặt trên nền giấy, dưới là tên, hộ làm ra, giá tham khảo và dấu độc bản.
 * Lưới chỉ dùng thumbnailUrl (05 mục 3).
 */
export default function ProductCard({ product, eager = false, showArtisan = true, hasLog = false, large = false }) {
  const shop = product.artisan?.shopName;
  return (
    <Link to={`/products/${product.slug}`} className="group block rounded-lg focus-visible:outline-offset-4">
      <div className="overflow-hidden rounded-2xl shadow-sm ring-1 ring-paper-200 transition group-hover:shadow-md">
        <ImageWithFallback src={product.thumbnailUrl} alt={product.name} ratio="4/3" eager={eager} />
      </div>
      <div className="mt-3 px-1">
        <h3 className={`font-display font-semibold leading-snug ${large ? 'text-xl' : 'line-clamp-2 text-base'}`}>{workTitle(product.name, shop)}</h3>
        {showArtisan && shop && <p className="mt-0.5 line-clamp-1 text-sm text-ink-600">{shop}</p>}
        {product.price != null && <p className="mt-1 text-sm font-semibold text-clay-600">{formatCurrency(product.price)}</p>}
        {(product.isUnique || hasLog) && (
          <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-ink-900">
            {product.isUnique && <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rotate-45 bg-gold-500" />Độc bản</span>}
            {hasLog && <span className="inline-flex items-center gap-1.5 text-celadon-700"><span aria-hidden className="h-2 w-2 rounded-full border-2 border-current" />Có nhật ký sản xuất</span>}
          </p>
        )}
      </div>
    </Link>
  );
}

import { Link } from 'react-router-dom';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import { thumbOf } from '../../utils/image.js';
import { VisitStatus } from './visitStatus.jsx';

/** Lối vào "gian trưng bày" của một hộ. Ảnh bìa dùng bản thumb suy ra từ coverImage (05 mục 3). */
export default function ArtisanCard({ artisan, eager = false }) {
  return (
    <Link to={`/artisans/${artisan.slug}`} className="group block overflow-hidden rounded-lg bg-white shadow-sm transition hover:shadow-md">
      <ImageWithFallback src={thumbOf(artisan.coverImage)} alt={`Xưởng ${artisan.shopName}`} ratio="16/9" eager={eager} />
      <div className="p-4">
        <h3 className="font-display text-lg font-semibold leading-snug group-hover:text-clay-600">{artisan.shopName}</h3>
        {artisan.craftSpecialty && <p className="mt-0.5 line-clamp-1 text-sm text-ink-600">{artisan.craftSpecialty}</p>}
        <VisitStatus artisan={artisan} className="mt-3" />
      </div>
    </Link>
  );
}

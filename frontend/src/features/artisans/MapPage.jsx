import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { listArtisans } from '../../api/artisans.api.js';
import { useAsync } from '../../hooks/useAsync.js';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States.jsx';
import { thumbOf } from '../../utils/image.js';
import { DEFAULT_CENTER, hasCoords, statusIcon } from './mapIcon.js';
import { VisitStatus, visitStatus } from './visitStatus.jsx';

const ORDER = { now: 0, later: 1, off: 2 };

function FitBounds({ places }) {
  const map = useMap();
  useEffect(() => {
    if (places.length === 0) return;
    if (places.length === 1) map.setView([places[0].latitude, places[0].longitude], 16);
    else map.fitBounds(places.map((p) => [p.latitude, p.longitude]), { padding: [40, 40] });
  }, [map, places]);
  return null;
}

function PopupBody({ a }) {
  return (
    <div className="w-52 font-sans">
      {a.coverImage && <img src={thumbOf(a.coverImage)} alt={`Xưởng ${a.shopName}`} loading="lazy" className="mb-2 aspect-[4/3] w-full rounded object-cover" />}
      <p className="font-display text-base font-semibold text-ink-900">{a.shopName}</p>
      {a.craftSpecialty && <p className="text-xs text-ink-600">{a.craftSpecialty}</p>}
      <p className="text-xs">{visitStatus(a).text}{a.openingHours ? `, giờ đón khách ${a.openingHours}` : ''}</p>
      <p><Link to={`/artisans/${a.slug}`} className="text-sm font-medium underline">Vào gian trưng bày</Link></p>
    </div>
  );
}

function Legend() {
  const items = [['now', 'Đang mở cửa'], ['later', 'Nhận khách, ngoài giờ mở cửa'], ['off', 'Chưa nhận khách tham quan']];
  const color = { now: 'bg-celadon-700', later: 'bg-clay-500', off: 'bg-[#A89A88]' };
  return (
    <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-600" aria-label="Chú thích màu ghim">
      {items.map(([tone, label]) => <li key={tone} className="flex items-center gap-2"><span aria-hidden className={`h-2.5 w-2.5 rounded-full ${color[tone]}`} />{label}</li>)}
    </ul>
  );
}

export default function MapPage() {
  const [params] = useSearchParams();
  const focusSlug = params.get('focus');
  const [scope, setScope] = useState('visit');
  const [tileFailed, setTileFailed] = useState(false);
  const [selected, setSelected] = useState(null);
  const { data, loading, error, reload } = useAsync(() => listArtisans({ limit: 50 }), []);
  const markers = useRef({});
  const mapRef = useRef(null);

  // Bỏ xưởng chưa có toạ độ trước khi render <Marker>; lọc "nhận khách" ở client (đã tải đủ một lượt).
  const withCoords = useMemo(() => (data?.data ?? []).filter(hasCoords)
    .map((a) => ({ ...a, tone: visitStatus(a).tone }))
    .sort((x, y) => ORDER[x.tone] - ORDER[y.tone]), [data]);
  const missing = (data?.data.length ?? 0) - withCoords.length;
  const visitCount = withCoords.filter((a) => a.isOpenForVisit).length;
  const nowCount = withCoords.filter((a) => a.tone === 'now').length;
  const places = useMemo(() => withCoords.filter((a) => scope === 'all' || a.isOpenForVisit), [withCoords, scope]);

  function focus(a, scroll = true) {
    setSelected(a.id);
    mapRef.current?.setView([a.latitude, a.longitude], Math.max(16, mapRef.current.getZoom()));
    markers.current[a.id]?.openPopup();
    if (scroll) document.getElementById('map-canvas')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  useEffect(() => {
    const target = withCoords.find((p) => p.slug === focusSlug);
    if (!target) return;
    if (!target.isOpenForVisit) setScope('all');
    const t = setTimeout(() => focus(target), 250);
    return () => clearTimeout(t);
  }, [focusSlug, withCoords]);

  const scopes = [['visit', `Nhận khách tham quan (${visitCount})`], ['all', `Tất cả xưởng (${withCoords.length})`]];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8">
      <h1 className="text-4xl">Bản đồ làng gốm</h1>
      <p className="mt-2 max-w-2xl text-ink-600" aria-live="polite">
        {data ? `Lúc này có ${nowCount} xưởng đang mở cửa đón khách vào xem làm gốm. Chọn một ghim để xem giờ đón khách và vào gian trưng bày của hộ.` : 'Tìm xưởng đang mở cửa để ghé thăm và xem làm gốm.'}
      </p>

      <div role="tablist" aria-label="Phạm vi xưởng" className="mt-5 inline-flex w-full rounded-lg bg-paper-100 p-1 sm:w-auto">
        {scopes.map(([v, label]) => (
          <button key={v} type="button" role="tab" aria-selected={scope === v} onClick={() => setScope(v)}
            className={`min-h-[44px] flex-1 rounded-md px-4 text-sm font-medium sm:flex-none ${scope === v ? 'bg-white shadow-sm' : 'text-ink-600 hover:text-ink-900'}`}>
            {label}
          </button>
        ))}
      </div>

      {loading && !data ? <Skeleton className="mt-4 h-[60vh]" />
        : error ? <div className="mt-4"><ErrorState error={error} onRetry={reload} /></div>
        : (
          <div className="mt-4 grid gap-6 lg:grid-cols-[3fr_2fr]">
            <div>
              <div id="map-canvas" className="relative overflow-hidden rounded-lg shadow-sm">
                <MapContainer center={DEFAULT_CENTER} zoom={14} scrollWheelZoom={false} className="h-[55vh] w-full bg-paper-100 lg:h-[64vh]" ref={mapRef}>
                  <TileLayer
                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19}
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    eventHandlers={{ tileerror: () => setTileFailed(true), tileload: () => setTileFailed(false) }}
                  />
                  <FitBounds places={places} />
                  {places.map((a) => (
                    <Marker key={a.id} position={[a.latitude, a.longitude]} icon={statusIcon(a.tone)} title={a.shopName} alt={a.shopName}
                      eventHandlers={{ click: () => setSelected(a.id) }}
                      ref={(m) => { if (m) markers.current[a.id] = m; else delete markers.current[a.id]; }}>
                      <Popup><PopupBody a={a} /></Popup>
                    </Marker>
                  ))}
                </MapContainer>
                {tileFailed && <p role="status" className="absolute bottom-2 left-2 z-[1000] rounded bg-white/90 px-2 py-1 text-xs">Chưa tải được nền đường phố. Vẫn có thể chọn ghim xưởng.</p>}
              </div>
              <Legend />
              {missing > 0 && <p className="mt-1 text-xs text-ink-600">{missing} xưởng chưa cập nhật vị trí nên chưa hiện trên bản đồ.</p>}
            </div>

            <div>
              {places.length === 0 ? <EmptyState title="Chưa có xưởng phù hợp" hint={scope === 'visit' ? 'Hiện chưa có xưởng nào nhận khách tham quan.' : 'Chưa có xưởng nào cập nhật vị trí.'} /> : (
                <ul className="space-y-3 lg:max-h-[64vh] lg:overflow-y-auto lg:pr-1">
                  {places.map((a) => (
                    <li key={a.id} className={`rounded-lg bg-white p-3 shadow-sm ring-2 transition ${selected === a.id ? 'ring-clay-500' : 'ring-transparent'}`}>
                      <div className="flex gap-3">
                        <div className="w-20 shrink-0 overflow-hidden rounded"><ImageWithFallback src={thumbOf(a.coverImage)} alt="" ratio="1/1" /></div>
                        <div className="min-w-0">
                          <p className="font-display text-lg font-semibold leading-snug">{a.shopName}</p>
                          <VisitStatus artisan={a} className="mt-1" />
                          {a.openingHours && a.isOpenForVisit && <p className="text-xs text-ink-600">Giờ đón khách {a.openingHours}</p>}
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-4">
                        <button type="button" onClick={() => focus(a)} className="inline-flex min-h-[44px] items-center text-sm font-medium underline underline-offset-4">Xem trên bản đồ</button>
                        <Link to={`/artisans/${a.slug}`} className="inline-flex min-h-[44px] items-center text-sm font-medium text-clay-600 underline underline-offset-4">Vào gian trưng bày</Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
    </div>
  );
}

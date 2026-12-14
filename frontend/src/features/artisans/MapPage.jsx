import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { listArtisans } from '../../api/artisans.api.js';
import { useAsync } from '../../hooks/useAsync.js';
import ImageWithFallback from '../../components/shared/ImageWithFallback.jsx';
import { ErrorState } from '../../components/ui/States.jsx';
import { thumbOf } from '../../utils/image.js';
import { DEFAULT_CENTER, hasCoords, statusIcon } from './mapIcon.js';
import { VisitStatus, visitStatus } from './visitStatus.jsx';

const ORDER = { now: 0, later: 1, off: 2 };

// Nền bản đồ: dữ liệu OpenStreetMap, miễn phí, không cần khoá (docs/01). Một số mạng chặn máy chủ
// tile.openstreetmap.org, nên dùng các máy chủ cộng đồng OSM trước (kiểu Humanitarian của OSM France,
// rồi OSM Đức), lỗi liên tục thì tự chuyển nguồn kế tiếp. Không dùng CARTO: nay đòi khoá API.
const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const BASEMAPS = [
  { url: 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', subdomains: 'abc', maxZoom: 19,
    attribution: `${OSM}, kiểu bản đồ <a href="https://www.hotosm.org/">HOT</a>, máy chủ <a href="https://openstreetmap.fr/">OSM France</a>` },
  { url: 'https://tile.openstreetmap.de/{z}/{x}/{y}.png', subdomains: 'abc', maxZoom: 19,
    attribution: `${OSM}, máy chủ <a href="https://www.openstreetmap.de/">OSM Deutschland</a>` },
  { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', subdomains: 'abc', maxZoom: 19, attribution: OSM },
];
const SWITCH_AFTER_ERRORS = 4; // số ô lỗi liên tiếp (chưa ô nào tải được) thì đổi nguồn
// Phạm vi xem lưu trên URL (?xem=tat-ca) để gửi link vẫn giữ bộ lọc; giá trị lạ thì về mặc định.
const SCOPE_PARAM = { visit: null, all: 'tat-ca' };
const scopeFromParam = (v) => (v === SCOPE_PARAM.all ? 'all' : 'visit');

function fitPlaces(map, places) {
  if (!map || places.length === 0) return;
  // Chừa chỗ cho các bảng nổi (giống cách tính khoảng chừa ở bản đồ dự án thương mại điện tử):
  // máy tính có bảng trái 340px, điện thoại có ngăn đáy chiếm gần nửa màn hình.
  const { x: w, y: h } = map.getSize();
  const pad = w >= 1024
    ? { paddingTopLeft: [380, 40], paddingBottomRight: [80, 40] }
    : { paddingTopLeft: [30, 30], paddingBottomRight: [70, Math.round(h * 0.45) + 20] };
  map.fitBounds(places.map((p) => [p.latitude, p.longitude]), { ...pad, maxZoom: 16 });
}

function ToolButton({ label, onClick, pressed, children }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} aria-pressed={pressed}
      className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/95 text-ink-900 shadow-sm ring-1 ring-ink-900/10 hover:bg-paper-100">
      {children}
    </button>
  );
}

const icons = {
  home: <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></svg>,
  expand: <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>,
  shrink: <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></svg>,
  plus: <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>,
  minus: <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14" /></svg>,
  close: <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg>,
};

function FitBounds({ places }) {
  const map = useMap();
  useEffect(() => fitPlaces(map, places), [map, places]);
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
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-600" aria-label="Chú thích màu ghim">
      {items.map(([tone, label]) => <li key={tone} className="flex items-center gap-2"><span aria-hidden className={`h-2.5 w-2.5 rounded-full ${color[tone]}`} />{label}</li>)}
    </ul>
  );
}

const directionsUrl = (a) => `https://www.google.com/maps/dir/?api=1&destination=${a.latitude},${a.longitude}`;

/** Thẻ xưởng đang chọn: hiện ở ngăn đáy trên điện thoại khi bấm ghim (thay popup chật). */
function SelectedCard({ a, onClose }) {
  return (
    <div className="flex gap-3">
      <div className="w-24 shrink-0 overflow-hidden rounded"><ImageWithFallback src={thumbOf(a.coverImage)} alt="" ratio="1/1" /></div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="font-display text-lg font-semibold leading-snug">{a.shopName}</p>
          <button type="button" onClick={onClose} aria-label="Đóng thông tin xưởng" className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-600 hover:bg-paper-100">{icons.close}</button>
        </div>
        <VisitStatus artisan={a} />
        {a.openingHours && a.isOpenForVisit && <p className="text-xs text-ink-600">Giờ đón khách {a.openingHours}</p>}
        <div className="mt-1 flex flex-wrap gap-x-4">
          <Link to={`/artisans/${a.slug}`} className="inline-flex min-h-[44px] items-center text-sm font-medium text-clay-600 underline underline-offset-4">Vào gian trưng bày</Link>
          <a href={directionsUrl(a)} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center text-sm font-medium underline underline-offset-4">Chỉ đường</a>
        </div>
      </div>
    </div>
  );
}

function WorkshopList({ places, selected, onFocus }) {
  return (
    <ul className="space-y-2">
      {places.map((a) => (
        <li key={a.id} className={`rounded-lg bg-white p-3 shadow-sm ring-2 transition ${selected === a.id ? 'ring-clay-500' : 'ring-transparent'}`}>
          <button type="button" onClick={() => onFocus(a)} className="flex w-full gap-3 text-left" aria-label={`Xem ${a.shopName} trên bản đồ`}>
            <div className="w-16 shrink-0 overflow-hidden rounded"><ImageWithFallback src={thumbOf(a.coverImage)} alt="" ratio="1/1" /></div>
            <div className="min-w-0">
              <p className="font-display text-base font-semibold leading-snug">{a.shopName}</p>
              <VisitStatus artisan={a} />
              {a.openingHours && a.isOpenForVisit && <p className="text-xs text-ink-600">Giờ đón khách {a.openingHours}</p>}
            </div>
          </button>
          <Link to={`/artisans/${a.slug}`} className="ml-[76px] inline-flex min-h-[44px] items-center text-sm font-medium text-clay-600 underline underline-offset-4">Vào gian trưng bày</Link>
        </li>
      ))}
    </ul>
  );
}

const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches;

export default function MapPage() {
  const [params, setParams] = useSearchParams();
  const focusSlug = params.get('focus');
  const scope = scopeFromParam(params.get('xem'));
  const [tileFailed, setTileFailed] = useState(false);
  const [tileKey, setTileKey] = useState(0);
  const [basemap, setBasemap] = useState(0);
  const basemapRef = useRef(0); // đọc chỉ số mới nhất trong lúc nhiều ô báo lỗi cùng lúc
  const tileErrors = useRef(0);
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false); // ngăn đáy trên điện thoại: thu gọn / mở danh sách
  const { data, loading, error, reload } = useAsync(() => listArtisans({ limit: 50 }), []);
  const markers = useRef({});
  const mapRef = useRef(null);

  function setScope(next) {
    setParams((p) => {
      const q = new URLSearchParams(p);
      if (SCOPE_PARAM[next]) q.set('xem', SCOPE_PARAM[next]); else q.delete('xem');
      return q;
    }, { replace: true });
  }

  // Bỏ xưởng chưa có toạ độ trước khi render <Marker>; lọc "nhận khách" ở client (đã tải đủ một lượt).
  const withCoords = useMemo(() => (data?.data ?? []).filter(hasCoords)
    .map((a) => ({ ...a, tone: visitStatus(a).tone }))
    .sort((x, y) => ORDER[x.tone] - ORDER[y.tone]), [data]);
  const missing = (data?.data.length ?? 0) - withCoords.length;
  const visitCount = withCoords.filter((a) => a.isOpenForVisit).length;
  const nowCount = withCoords.filter((a) => a.tone === 'now').length;
  const places = useMemo(() => withCoords.filter((a) => scope === 'all' || a.isOpenForVisit), [withCoords, scope]);
  const selectedPlace = places.find((a) => a.id === selected) ?? null;

  function focus(a) {
    setSelected(a.id);
    setSheetOpen(false);
    mapRef.current?.setView([a.latitude, a.longitude], Math.max(16, mapRef.current.getZoom()));
    if (isDesktop()) markers.current[a.id]?.openPopup();
  }

  function retryTiles() {
    tileErrors.current = 0;
    setTileFailed(false);
    basemapRef.current = 0;
    setBasemap(0);
    setTileKey((k) => k + 1);
  }

  function onTileError() {
    tileErrors.current += 1;
    if (tileErrors.current < SWITCH_AFTER_ERRORS) return;
    tileErrors.current = 0;
    if (basemapRef.current < BASEMAPS.length - 1) {
      basemapRef.current += 1;
      setBasemap(basemapRef.current);
    } else {
      tileErrors.current = -Infinity; // hết nguồn: báo một lần, chờ người dùng bấm Thử lại
      setTileFailed(true);
    }
  }

  function onTileLoad() {
    tileErrors.current = -Infinity; // nguồn này chạy được: không tự đổi nữa
    setTileFailed(false);
  }

  useEffect(() => {
    const target = withCoords.find((p) => p.slug === focusSlug);
    if (!target) return;
    if (!target.isOpenForVisit && scope !== 'all') setScope('all');
    const t = setTimeout(() => focus(target), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSlug, withCoords]);

  // Có mạng lại thì tự tải lại nền bản đồ.
  useEffect(() => {
    window.addEventListener('online', retryTiles);
    return () => window.removeEventListener('online', retryTiles);
  }, []);

  // Toàn màn hình: phủ kín cửa sổ (che cả menu), Esc để thoát; báo Leaflet đo lại kích thước.
  useEffect(() => {
    const t = setTimeout(() => mapRef.current?.invalidateSize(), 60);
    if (!expanded) return () => clearTimeout(t);
    const onKey = (e) => { if (e.key === 'Escape') setExpanded(false); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [expanded]);

  const count = (n) => (data ? ` (${n})` : '');
  const scopes = [['visit', `Nhận khách${count(visitCount)}`], ['all', `Tất cả xưởng${count(withCoords.length)}`]];
  const summary = data ? `${nowCount} xưởng đang mở cửa đón khách lúc này` : 'Đang tải danh sách xưởng…';

  const scopeTabs = (
    <div role="tablist" aria-label="Phạm vi xưởng" className="flex rounded-lg bg-paper-100 p-1">
      {scopes.map(([v, label]) => (
        <button key={v} type="button" role="tab" aria-selected={scope === v} onClick={() => setScope(v)}
          className={`min-h-[44px] flex-1 rounded-md px-3 text-sm font-medium ${scope === v ? 'bg-white shadow-sm' : 'text-ink-600 hover:text-ink-900'}`}>
          {label}
        </button>
      ))}
    </div>
  );
  const listBody = loading && !data ? null
    : places.length === 0 ? <p className="rounded-lg bg-white p-4 text-sm text-ink-600">{scope === 'visit' ? 'Hiện chưa có xưởng nào nhận khách tham quan.' : 'Chưa có xưởng nào cập nhật vị trí.'}</p>
    : <WorkshopList places={places} selected={selected} onFocus={focus} />;

  if (error) return <div className="mx-auto max-w-xl px-4 py-12"><ErrorState error={error} onRetry={reload} /></div>;

  return (
    // Bản đồ phủ kín phần màn hình dưới thanh menu (cao khoảng 45px); các bảng điều khiển nổi trên bản đồ.
    <div className={expanded ? 'fixed inset-0 z-[1200] bg-paper-100' : 'relative isolate h-[calc(100dvh-45px)] min-h-[520px] overflow-hidden bg-paper-100'}>
      <h1 className="sr-only">Bản đồ làng gốm Bát Tràng</h1>
      <MapContainer center={DEFAULT_CENTER} zoom={15} zoomControl={false} ref={mapRef} className="h-full w-full bg-paper-100">
        <TileLayer
          key={`${basemap}-${tileKey}`}
          url={BASEMAPS[basemap].url} subdomains={BASEMAPS[basemap].subdomains} maxZoom={BASEMAPS[basemap].maxZoom}
          attribution={BASEMAPS[basemap].attribution}
          eventHandlers={{ tileerror: onTileError, tileload: onTileLoad }}
        />
        <FitBounds places={places} />
        {places.map((a) => (
          <Marker key={a.id} position={[a.latitude, a.longitude]} icon={statusIcon(a.tone)} title={a.shopName} alt={a.shopName}
            eventHandlers={{ click: () => { setSelected(a.id); setSheetOpen(false); } }}
            ref={(m) => { if (m) markers.current[a.id] = m; else delete markers.current[a.id]; }}>
            {/* Popup chỉ dùng trên máy tính; điện thoại xem ở ngăn đáy. */}
            <Popup className="hidden lg:block" autoPan={isDesktop()}><PopupBody a={a} /></Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Máy tính: bảng bên trái gồm tiêu đề, bộ lọc, danh sách xưởng, chú giải. */}
      <aside className="absolute bottom-3 left-3 top-3 z-[1000] hidden w-[340px] flex-col rounded-lg bg-paper-50/95 shadow-lg ring-1 ring-ink-900/10 backdrop-blur lg:flex" aria-label="Danh sách xưởng">
        <div className="space-y-3 border-b border-paper-200 p-4">
          <div>
            <p className="font-display text-2xl font-semibold">Bản đồ làng gốm</p>
            <p className="mt-1 text-sm text-ink-600" aria-live="polite">{summary}</p>
          </div>
          {scopeTabs}
        </div>
        <div className="flex-1 overflow-y-auto p-3">{listBody}</div>
        <div className="space-y-1 border-t border-paper-200 p-3">
          <Legend />
          {missing > 0 && <p className="text-xs text-ink-600">{missing} xưởng chưa cập nhật vị trí nên chưa hiện trên bản đồ.</p>}
        </div>
      </aside>

      {/* Điện thoại: ngăn trượt từ đáy. Thu gọn: tóm tắt + bộ lọc, hoặc thẻ xưởng vừa chọn. Mở: cả danh sách. */}
      <section aria-label="Danh sách xưởng" className={`absolute inset-x-0 bottom-0 z-[1000] flex flex-col rounded-t-2xl bg-paper-50 shadow-[0_-4px_16px_rgba(43,33,24,0.15)] lg:hidden ${sheetOpen ? 'max-h-[75%]' : 'max-h-[45%]'}`}>
        <button type="button" onClick={() => { setSheetOpen((v) => !v); if (!sheetOpen) setSelected(null); }} aria-expanded={sheetOpen}
          className="flex min-h-[44px] w-full flex-col items-center justify-center gap-1 pt-2">
          <span aria-hidden className="h-1 w-10 rounded-full bg-ink-600/30" />
          <span className="text-xs font-medium text-ink-600">{sheetOpen ? 'Thu gọn danh sách' : `Xem danh sách xưởng${data ? ` (${places.length})` : ''}`}</span>
        </button>
        <div className="overflow-y-auto px-4 pb-4">
          {selectedPlace && !sheetOpen ? <SelectedCard a={selectedPlace} onClose={() => setSelected(null)} /> : (
            <div className="space-y-3">
              <div>
                <p className="font-display text-xl font-semibold">Bản đồ làng gốm</p>
                <p className="text-sm text-ink-600" aria-live="polite">{summary}</p>
              </div>
              {scopeTabs}
              {sheetOpen && <>{listBody}<Legend /></>}
            </div>
          )}
        </div>
      </section>

      <div className="absolute right-3 top-3 z-[1000] flex flex-col gap-2">
        <div className="flex flex-col overflow-hidden rounded-lg shadow-sm ring-1 ring-ink-900/10">
          <button type="button" onClick={() => mapRef.current?.zoomIn()} aria-label="Phóng to" title="Phóng to" className="flex h-11 w-11 items-center justify-center bg-white/95 hover:bg-paper-100">{icons.plus}</button>
          <button type="button" onClick={() => mapRef.current?.zoomOut()} aria-label="Thu nhỏ" title="Thu nhỏ" className="flex h-11 w-11 items-center justify-center border-t border-paper-200 bg-white/95 hover:bg-paper-100">{icons.minus}</button>
        </div>
        <ToolButton label="Về toàn làng" onClick={() => fitPlaces(mapRef.current, places.length ? places : withCoords)}>{icons.home}</ToolButton>
        <ToolButton label={expanded ? 'Thu gọn bản đồ' : 'Xem toàn màn hình'} pressed={expanded} onClick={() => setExpanded((v) => !v)}>
          {expanded ? icons.shrink : icons.expand}
        </ToolButton>
      </div>

      <div className="pointer-events-none absolute left-3 right-16 top-3 z-[1000] flex flex-col items-center gap-2 lg:left-[364px]">
        {loading && !data && <p role="status" className="rounded-lg bg-white/95 px-4 py-2 text-sm shadow-sm">Đang tải danh sách xưởng…</p>}
        {tileFailed && (
          <p role="status" className="pointer-events-auto flex max-w-md items-center gap-3 rounded-lg bg-white/95 py-1 pl-4 pr-2 text-sm shadow-sm">
            <span>Chưa tải được nền bản đồ, vẫn chọn được ghim xưởng.</span>
            <button type="button" onClick={retryTiles} className="min-h-[44px] shrink-0 px-2 font-medium text-clay-600 underline underline-offset-4">Thử lại</button>
          </p>
        )}
      </div>
    </div>
  );
}

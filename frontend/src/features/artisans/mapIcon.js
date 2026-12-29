import L from 'leaflet';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

/** Khai báo icon tường minh để Vite không làm mất ảnh marker (docs/05 mục 6). */
export const pinIcon = L.icon({
  iconUrl, iconRetinaUrl, shadowUrl,
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

export const DEFAULT_CENTER = [20.9738, 105.9115]; // Bát Tràng
export const hasCoords = (a) => a.latitude != null && a.longitude != null;

/** Ghim tròn theo trạng thái đón khách (màu khớp VisitStatus): đang mở / nhận khách nhưng đã đóng / chưa nhận khách. */
const PIN_COLORS = { now: '#2F6B5C', later: '#B4532A', off: '#A89A88' };
const statusIcons = {};
export function statusIcon(tone) {
  statusIcons[tone] ??= L.divIcon({
    className: '',
    html: `<span style="display:block;width:22px;height:22px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:${PIN_COLORS[tone]};border:3px solid #fff;box-shadow:0 1px 3px rgba(43,33,24,.45)"></span>`,
    iconSize: [22, 22], iconAnchor: [11, 26], popupAnchor: [0, -26],
  });
  return statusIcons[tone];
}

import { useMemo, useRef } from 'react';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { DEFAULT_CENTER, pinIcon } from './mapIcon.js';

const round = (n) => Math.round(n * 1e6) / 1e6;

function ClickToSet({ onPick }) {
  useMapEvents({ click: (e) => onPick(round(e.latlng.lat), round(e.latlng.lng)) });
  return null;
}

/** Bấm lên bản đồ để đặt toạ độ; kéo Pin để chỉnh (docs/05 mục 5). `value` = { latitude, longitude } | null. */
export default function LocationPicker({ latitude, longitude, onChange }) {
  const has = latitude != null && longitude != null;
  const marker = useRef(null);
  const handlers = useMemo(() => ({
    dragend() {
      const p = marker.current?.getLatLng();
      if (p) onChange(round(p.lat), round(p.lng));
    },
  }), [onChange]);

  return (
    <MapContainer center={has ? [latitude, longitude] : DEFAULT_CENTER} zoom={has ? 16 : 14} className="h-72 w-full rounded-lg" scrollWheelZoom={false}>
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />
      <ClickToSet onPick={onChange} />
      {has && <Marker position={[latitude, longitude]} icon={pinIcon} draggable ref={marker} eventHandlers={handlers} />}
    </MapContainer>
  );
}

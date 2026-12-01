import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const INDIA = { center: [22.5, 79], zoom: 4 };
const round = n => Math.round(n * 1e6) / 1e6;

// Free OpenStreetMap tiles, no API key (user decision). Pins are optional.
export default function LocationPicker({ value, onChange, readOnly = false }) {
  const element = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const changeRef = useRef(onChange);
  const [gpsMessage, setGpsMessage] = useState('');
  changeRef.current = onChange;

  useEffect(() => {
    map.current = L.map(element.current, { scrollWheelZoom: false }).setView(value ? [value.lat, value.lng] : INDIA.center, value ? 15 : INDIA.zoom);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map.current);
    if (!readOnly) map.current.on('click', e => changeRef.current({ lat: round(e.latlng.lat), lng: round(e.latlng.lng) }));
    return () => map.current.remove();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (marker.current) marker.current.remove();
    marker.current = value ? L.circleMarker([value.lat, value.lng], { radius: 10, color: '#1d3329', weight: 3, fillColor: '#ee8466', fillOpacity: 1 }).addTo(map.current) : null;
  }, [value]);

  function useGps() {
    if (!navigator.geolocation) return setGpsMessage('This browser cannot share your location.');
    setGpsMessage('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      position => {
        const point = { lat: round(position.coords.latitude), lng: round(position.coords.longitude) };
        changeRef.current(point);
        map.current.setView([point.lat, point.lng], 16);
        setGpsMessage('');
      },
      () => setGpsMessage('Location was not shared. You can click the map instead.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return <div className="map-picker">
    <div ref={element} className="map-canvas" role="application" aria-label={readOnly ? 'Map showing the complaint location' : 'Map: click to place a pin'} />
    {!readOnly && <div className="map-tools">
      <button type="button" className="btn-civic btn-ghost-civic btn-sm-civic" onClick={useGps}>Use my location</button>
      {value && <button type="button" className="btn-civic btn-ghost-civic btn-sm-civic" onClick={() => onChange(null)}>Remove pin</button>}
      <span className="muted small">{value ? `Pin at ${value.lat}, ${value.lng}` : 'Optional: click the map to place a pin.'}</span>
    </div>}
    {gpsMessage && <p className="muted small" role="status">{gpsMessage}</p>}
  </div>;
}

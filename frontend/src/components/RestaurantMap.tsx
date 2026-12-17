import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { Restaurant } from '../types';

// Fix default marker assets cleanly via custom DivIcon so Vite bundling never breaks marker icons
const createMarkerIcon = (label?: string, isUser = false) =>
  L.divIcon({
    className: 'custom-foodrate-marker',
    html: isUser
      ? `<div style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4)"></div>`
      : `<div style="background:#EA580C;color:#fff;font-weight:700;font-size:11px;padding:3px 7px;border-radius:9999px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);white-space:nowrap;">${label || '★'}</div>`,
    iconSize: isUser ? [18, 18] : [42, 24],
    iconAnchor: isUser ? [9, 9] : [21, 12],
  });

interface RestaurantMapProps {
  restaurants?: Restaurant[];
  center?: [number, number]; // [lat, lng]
  zoom?: number;
  heightClass?: string;
  userLocation?: [number, number] | null;
  selectableLocation?: [number, number] | null;
  onSelectLocation?: (lat: number, lng: number) => void;
  onRestaurantClick?: (restaurantId: string) => void;
}

export function RestaurantMap({
  restaurants = [],
  center = [17.42, 78.47],
  zoom = 12,
  heightClass = 'h-80',
  userLocation,
  selectableLocation,
  onSelectLocation,
  onRestaurantClick,
}: RestaurantMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    if (onSelectLocation) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onSelectLocation(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const bounds: L.LatLngExpression[] = [];

    if (userLocation) {
      L.marker(userLocation, { icon: createMarkerIcon('', true) })
        .bindPopup('<strong>Your Location</strong>')
        .addTo(layer);
      bounds.push(userLocation);
    }

    if (selectableLocation) {
      L.marker(selectableLocation, { icon: createMarkerIcon('Pin') })
        .bindPopup('Selected Restaurant Pin')
        .addTo(layer);
      bounds.push(selectableLocation);
    }

    for (const r of restaurants) {
      if (!r.location?.coordinates || r.location.coordinates.length !== 2) continue;
      const [lng, lat] = r.location.coordinates;
      const ratingLabel = r.overallFoodRating > 0 ? `★ ${r.overallFoodRating.toFixed(1)}` : 'New';
      const marker = L.marker([lat, lng], {
        icon: createMarkerIcon(ratingLabel),
      });

      const popupHtml = `
        <div style="min-width:160px;font-family:sans-serif">
          <div style="font-weight:700;font-size:13px;margin-bottom:2px">${r.name}</div>
          <div style="font-size:11px;color:#555;margin-bottom:4px">${r.city} · ★ ${r.overallFoodRating.toFixed(1)} (${r.totalReviews})</div>
          <div style="font-size:11px;color:#EA580C;font-weight:600;cursor:pointer">Click marker to inspect</div>
        </div>
      `;
      marker.bindPopup(popupHtml);
      if (onRestaurantClick) {
        marker.on('click', () => onRestaurantClick(r._id));
      }
      marker.addTo(layer);
      bounds.push([lat, lng]);
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], selectableLocation ? 14 : 12);
    } else if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [36, 36], maxZoom: 14 });
    } else {
      map.setView(center, zoom);
    }
  }, [restaurants, userLocation, selectableLocation, center, zoom, onRestaurantClick]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-cream-200 dark:border-espresso-700 z-10`}
    />
  );
}

import React, { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Create custom crisp Leaflet marker icon using SVG URL to avoid missing default PNG icon in Vite
const customMarkerIcon = new L.Icon({
  iconUrl: "data:image/svg+xml;utf8," + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="28" height="42">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 24 12 24s12-15 12-24c0-6.63-5.37-12-12-12zm0 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z" fill="#dc2626" stroke="#ffffff" stroke-width="1.5"/>
    </svg>
  `),
  iconSize: [28, 42],
  iconAnchor: [14, 42],
  popupAnchor: [0, -38],
});

export interface LocationMapProps {
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  title?: string;
  badgeText?: string;
  className?: string;
  heightClass?: string;
  zoom?: number;
  isLoading?: boolean;
  onLocationSelect?: (lat: number, lng: number) => void;
}

// Component to dynamically re-center Leaflet map view and handle container resize events
function ChangeMapView({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    map.setView(center, zoom);

    const container = map.getContainer();
    if (!container) return;

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(container);
    }

    const rafId = requestAnimationFrame(() => {
      map.invalidateSize();
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, [center, zoom, map]);
  return null;
}

// Component to handle map clicks for coordinate selection
function MapClickHandler({ onSelect }: { onSelect?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      if (onSelect) {
        onSelect(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export const LocationMap: React.FC<LocationMapProps> = ({
  latitude,
  longitude,
  address,
  title = "Location Map",
  badgeText,
  className = "",
  heightClass = "h-56",
  zoom = 14,
  isLoading = false,
  onLocationSelect,
}) => {
  if (isLoading) {
    return (
      <div className={`relative w-full ${heightClass} bg-surface-container-low dark:bg-slate-800/60 rounded-2xl border border-outline-variant/50 p-6 flex flex-col items-center justify-center text-center space-y-2 ${className}`}>
        <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200/40">
          <span className="material-symbols-outlined text-[24px] animate-spin">sync</span>
        </div>
        <p className="text-body-sm font-bold text-on-surface">Loading map…</p>
        <p className="text-[11px] text-on-surface-variant/80">Fetching location coordinates.</p>
      </div>
    );
  }

  const hasCoordinates =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    !isNaN(latitude) &&
    !isNaN(longitude) &&
    latitude >= -90.0 &&
    latitude <= 90.0 &&
    longitude >= -180.0 &&
    longitude <= 180.0;

  // Use neutral viewport for navigation/visualization if user has not yet selected coordinates
  const center: [number, number] = hasCoordinates ? [latitude!, longitude!] : [12.9716, 77.5946];

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl border border-outline-variant/60 overflow-hidden shadow-sm flex flex-col justify-between group ${className}`}>
      {/* Header Overlay */}
      <div className="absolute top-3 left-3 right-3 z-[400] flex items-center justify-between gap-2 pointer-events-none">
        <span className="text-xs font-bold text-white bg-slate-900/80 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 shadow-sm flex items-center gap-1.5 pointer-events-auto">
          <span className="material-symbols-outlined text-[15px] text-blue-400">map</span>
          {title}
        </span>
        {!hasCoordinates && (
          <span className="text-[10px] font-extrabold text-amber-200 bg-amber-900/90 backdrop-blur-md px-2.5 py-1 rounded-full border border-amber-400/30 shadow-sm pointer-events-auto flex items-center gap-1">
            <span className="material-symbols-outlined text-[12px]">touch_app</span>
            Click map to set location
          </span>
        )}
        {badgeText && hasCoordinates && (
          <span className="text-[10px] font-extrabold text-blue-200 bg-blue-900/90 backdrop-blur-md px-2.5 py-1 rounded-full border border-blue-400/30 shadow-sm pointer-events-auto">
            {badgeText}
          </span>
        )}
      </div>

      {/* Leaflet Real GIS Interactive Map Container */}
      <div className="w-full h-full z-0">
        <MapContainer
          center={center}
          zoom={hasCoordinates ? zoom : 12}
          scrollWheelZoom={false}
          style={{ width: "100%", height: "100%" }}
          attributionControl={false}
        >
          <ChangeMapView center={center} zoom={hasCoordinates ? zoom : 12} />
          {onLocationSelect && <MapClickHandler onSelect={onLocationSelect} />}
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
          {hasCoordinates && (
            <Marker
              position={center}
              icon={customMarkerIcon}
              draggable={Boolean(onLocationSelect)}
              eventHandlers={{
                dragend: (e) => {
                  const marker = e.target;
                  const pos = marker.getLatLng();
                  if (onLocationSelect) {
                    onLocationSelect(pos.lat, pos.lng);
                  }
                },
              }}
            >
              {address && (
                <Popup>
                  <div className="p-1 text-xs">
                    <p className="font-bold text-slate-900">{address}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5 font-mono">
                      {latitude?.toFixed(4)}, {longitude?.toFixed(4)}
                    </p>
                  </div>
                </Popup>
              )}
            </Marker>
          )}
        </MapContainer>
      </div>

      {/* Footer Info Overlay */}
      {hasCoordinates && (
        <div className="absolute bottom-2 left-2 right-2 z-[400] flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] font-medium text-slate-100 bg-slate-900/90 backdrop-blur-md p-2.5 rounded-xl border border-white/10 shadow-sm pointer-events-auto">
          <span className="truncate max-w-[220px] text-white" title={address || undefined}>
            {address || "Coordinates pinned"}
          </span>
          <span className="font-mono text-[10px] text-blue-300 font-bold shrink-0">
            {latitude!.toFixed(4)}° N, {longitude!.toFixed(4)}° E
          </span>
        </div>
      )}
    </div>
  );
};

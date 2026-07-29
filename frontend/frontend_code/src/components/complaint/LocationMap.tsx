import React from "react";

export interface LocationMapProps {
  latitude?: number;
  longitude?: number;
  address?: string;
  className?: string;
}

export const LocationMap: React.FC<LocationMapProps> = ({
  latitude,
  longitude,
  address,
  className = "",
}) => {
  return (
    <div className={`relative w-full h-48 bg-slate-100 rounded-xl overflow-hidden border border-outline-variant/40 flex flex-col items-center justify-center text-center p-4 ${className}`}>
      {/* Map pin simulation */}
      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-2 shadow-sm animate-bounce">
        <span className="material-symbols-outlined text-[24px]">location_on</span>
      </div>
      <p className="text-body-sm font-bold text-on-surface line-clamp-2">
        {address || "Location coordinates pinned"}
      </p>
      {latitude && longitude && (
        <p className="text-[11px] font-mono text-on-surface-variant mt-1">
          {latitude.toFixed(4)}° N, {longitude.toFixed(4)}° E
        </p>
      )}
      <span className="text-[10px] uppercase tracking-wider font-extrabold text-on-surface-variant/60 mt-2">
        /* BACKEND REQUIRED: Connect GIS Map service */
      </span>
    </div>
  );
};

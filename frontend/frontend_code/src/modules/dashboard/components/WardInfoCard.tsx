import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";

export function WardInfoCard() {
  const navigate = useNavigate();

  const handleExploreMap = () => {
    navigate(ROUTES.TRACK_COMPLAINT);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white p-6 shadow-md border border-blue-700/50 flex flex-col justify-between min-h-[220px]">
      {/* Background Graphic Decoration */}
      <div
        aria-hidden="true"
        className="absolute -right-8 -bottom-8 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -left-10 -top-10 w-36 h-36 bg-blue-500/20 rounded-full blur-xl pointer-events-none"
      />

      {/* Content */}
      <div className="relative z-10 space-y-2">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-blue-200 text-[20px]" aria-hidden="true">
            map
          </span>
          <span className="text-[10px] font-black uppercase tracking-widest text-blue-200">
            GIS & Ward Updates
          </span>
        </div>
        <h3 className="text-title-lg font-black text-white leading-tight">
          New Ward Maps<br />Available
        </h3>
        <p className="text-body-sm text-blue-100/90 leading-relaxed max-w-[240px]">
          View updated boundaries and local official contact details.
        </p>
      </div>

      {/* Action Button — Native button styling ensures crisp text rendering */}
      <div className="relative z-10 pt-4">
        <button
          type="button"
          onClick={handleExploreMap}
          className="bg-white hover:bg-blue-50 active:scale-95 text-blue-950 font-black text-xs uppercase tracking-wider h-10 px-5 rounded-xl shadow-md transition-all flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px] text-blue-700" aria-hidden="true">
            explore
          </span>
          <span>Explore Ward GIS Map</span>
        </button>
      </div>
    </div>
  );
}

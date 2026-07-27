import { Button } from "@/components/ui/Button";

export function WardInfoCard() {
  const handleExploreMap = () => {
    // TODO: Wire GIS map interactive viewer when Ward GIS mapping service is integrated.
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white p-6 shadow-md border border-blue-700/50 flex flex-col justify-between min-h-[220px]">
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
          <span className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
            GIS & Ward Updates
          </span>
        </div>
        <h3 className="text-title-lg font-extrabold text-white leading-tight">
          New Ward Maps<br />Available
        </h3>
        <p className="text-body-sm text-blue-100/90 leading-relaxed max-w-[240px]">
          View updated boundaries and local official contact details.
        </p>
      </div>

      {/* Action Button */}
      <div className="relative z-10 pt-4">
        <Button
          type="button"
          onClick={handleExploreMap}
          className="bg-white hover:bg-blue-50 text-blue-900 font-bold text-body-sm h-10 px-5 rounded-lg shadow-sm transition-all"
        >
          EXPLORE MAP
        </Button>
      </div>
    </div>
  );
}

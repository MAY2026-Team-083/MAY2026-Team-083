import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { useWorkOrders } from "../hooks/useWorkOrders";

interface BatchItem {
  id: string;
  title: string;
  ticket: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  estTime: string;
  icon: string;
}

export function WorkOrderBatchesPage() {
  const { data: workOrdersData } = useWorkOrders({});
  const rawOrders = workOrdersData?.data ?? (Array.isArray(workOrdersData) ? workOrdersData : []);

  const [items, setItems] = useState<BatchItem[]>([]);
  const [radius, setRadius] = useState<number>(1250);
  const [centerPoint, setCenterPoint] = useState<string>("");
  const [scheduleDate, setScheduleDate] = useState<string>(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (rawOrders && rawOrders.length > 0 && items.length === 0) {
      const initial = rawOrders.slice(0, 4).map((wo: any, idx: number) => ({
        id: `wo-${wo.workOrderId || wo.id || idx}`,
        title: wo.title || wo.complaintTitle || `Work Order #${wo.workOrderId || wo.id}`,
        ticket: `CS-${wo.complaintId || (1000 + idx)}`,
        priority: (wo.priority || "MEDIUM") as any,
        estTime: "45 mins",
        icon: "build",
      }));
      setItems(initial);
    }
  }, [rawOrders]);

  const removeItem = (id: string) => {
    setItems(items.filter((item) => item.id !== id));
  };

  const handleSaveBatch = () => {
    toast.success("Batch Grouping Saved Successfully!");
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── Page Header Bar (Matches Reference Image 3) ─────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
          Work Order Batches
        </h1>

        <div className="flex items-center gap-3">
          <div className="relative min-w-[240px]">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px]" aria-hidden="true">
              search
            </span>
            <input
              type="text"
              placeholder="Search batches or orders..."
              className="w-full pl-9 pr-3 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => toast.info("Opening New Batch configuration form...")}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold h-10 px-5 rounded-xl flex items-center gap-1.5 shrink-0 shadow-md"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Batch
          </Button>
        </div>
      </div>

      {/* ── Split Screen Layout ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
        {/* ── Left Sidebar (30% - 3 cols) ───────────────────────────────── */}
        <div className="lg:col-span-3 space-y-6">
          {/* Recent Batches List Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <h3 className="text-title-sm font-bold uppercase tracking-wider text-on-surface-variant">
                Recent Batches
              </h3>
              <a href="#all" onClick={(e) => e.preventDefault()} className="text-body-sm font-bold text-primary hover:underline">
                View All
              </a>
            </div>

            {/* Batch Item 1 */}
            <div className="p-4 rounded-xl border border-outline-variant/40 bg-surface space-y-2 hover:bg-surface-container-low transition-colors cursor-pointer">
              <div className="flex items-center justify-between">
                <h4 className="text-title-sm font-bold text-on-surface">Batch #91</h4>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-amber-100 text-amber-800">
                  SCHEDULED
                </span>
              </div>
              <p className="text-body-sm text-on-surface-variant">&bull; Ward 14 &bull; 3 orders</p>
              <div className="flex items-center gap-1 pt-1">
                <div className="w-5 h-5 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center">JC</div>
                <div className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[9px] font-bold flex items-center justify-center">MK</div>
                <span className="text-[10px] font-bold text-on-surface-variant/70">+1</span>
              </div>
            </div>

            {/* Batch Item 2 */}
            <div className="p-4 rounded-xl border border-blue-600/40 bg-blue-50/30 space-y-2 cursor-pointer shadow-xs">
              <div className="flex items-center justify-between">
                <h4 className="text-title-sm font-bold text-on-surface">Batch #88</h4>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-blue-100 text-blue-800">
                  IN_PROGRESS
                </span>
              </div>
              <p className="text-body-sm text-on-surface-variant">&bull; Ward 7 &bull; 5 orders</p>
              <div className="space-y-1 pt-1">
                <div className="h-1.5 rounded-full bg-outline-variant/30 overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full w-[60%]" />
                </div>
                <p className="text-[10px] font-semibold text-on-surface-variant">3/5 tasks completed</p>
              </div>
            </div>
          </div>

          {/* Create New Batch Panel */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-outline-variant/30 pb-3">
              <span className="material-symbols-outlined text-primary text-[20px]">add_circle</span>
              <h3 className="text-title-sm font-bold text-on-surface">Create New Batch</h3>
            </div>

            <div className="space-y-3.5">
              {/* Center Point */}
              <div>
                <label htmlFor="center-point" className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1">
                  CENTER POINT
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-primary text-[18px]">
                    location_on
                  </span>
                  <input
                    id="center-point"
                    type="text"
                    value={centerPoint}
                    onChange={(e) => setCenterPoint(e.target.value)}
                    placeholder="Drop pin or enter address..."
                    className="w-full pl-9 pr-9 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px] cursor-pointer">
                    my_location
                  </span>
                </div>
              </div>

              {/* Search Radius Slider */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label htmlFor="radius-slider" className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                    SEARCH RADIUS
                  </label>
                  <span className="text-body-sm font-extrabold text-blue-600">{radius}m</span>
                </div>
                <input
                  id="radius-slider"
                  type="range"
                  min="500"
                  max="5000"
                  step="250"
                  value={radius}
                  onChange={(e) => setRadius(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              {/* Schedule Date */}
              <div>
                <label htmlFor="batch-schedule-date" className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1">
                  SCHEDULE DATE
                </label>
                <input
                  id="batch-schedule-date"
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full px-3 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── Main Right Panel (70% - 7 cols) ───────────────────────────── */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Map / GIS Coverage View */}
          <div className="relative rounded-2xl border border-outline-variant/50 bg-slate-100 min-h-[300px] overflow-hidden flex flex-col justify-between p-6 shadow-sm">
            {/* Background SVG Grid / Map Simulation */}
            <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1.5px,transparent_1.5px)] [background-size:24px_24px] opacity-75" />

            {/* Map Header Overlay */}
            <div className="relative z-10 flex items-center justify-between bg-white/90 backdrop-blur-md px-4 py-2 rounded-xl border border-outline-variant/30 shadow-xs max-w-fit">
              <span className="text-xs font-bold text-on-surface uppercase tracking-wider">
                WARD 14: SERVICE COVERAGE
              </span>
            </div>

            {/* Map Pin Overlays */}
            <div className="relative z-10 flex items-center justify-center my-8">
              <div className="w-48 h-48 rounded-full border-2 border-blue-600/60 bg-blue-500/10 flex items-center justify-center relative ring-4 ring-blue-500/20">
                <div className="w-3 h-3 rounded-full bg-blue-600 ring-4 ring-white shadow-md" />
                <span className="absolute top-8 left-10 text-[10px] font-extrabold bg-red-600 text-white px-1.5 py-0.5 rounded shadow-sm">R1</span>
                <span className="absolute bottom-10 right-12 text-[10px] font-extrabold bg-red-600 text-white px-1.5 py-0.5 rounded shadow-sm">R2</span>
                <span className="absolute bottom-4 left-16 text-[10px] font-extrabold bg-red-600 text-white px-1.5 py-0.5 rounded shadow-sm">R3</span>
              </div>
              {/* TODO: Connect GIS batch planner. */}
            </div>

            {/* Map Controls & Legend Overlay */}
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-3 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-outline-variant/30 text-xs font-bold">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Ward 14 Zone</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-600" /> 3 Markers</span>
              </div>

              <div className="flex flex-col gap-1 bg-white/90 backdrop-blur-md p-1 rounded-xl border border-outline-variant/30 shadow-xs">
                <button type="button" className="w-7 h-7 flex items-center justify-center font-bold hover:bg-slate-100 rounded">+</button>
                <button type="button" className="w-7 h-7 flex items-center justify-center font-bold hover:bg-slate-100 rounded">&minus;</button>
              </div>
            </div>
          </div>

          {/* Batch Details Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-outline-variant/30">
              <div>
                <h3 className="text-title-md font-bold text-on-surface">
                  Batch Details: Ward 14
                </h3>
                <p className="text-body-sm text-on-surface-variant">
                  {items.length} selected orders
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info("Opening Add Work Order selection modal...")}
                className="border-outline-variant/60 font-semibold rounded-xl text-body-sm h-9"
              >
                + Add Work Order...
              </Button>
            </div>

            {/* List of Orders in Batch */}
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl border border-outline-variant/50 bg-surface flex items-center justify-between gap-4 hover:border-blue-300 transition-colors shadow-xs"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="material-symbols-outlined text-[20px] text-on-surface-variant/40 cursor-grab" title="Drag to reorder">
                      drag_indicator
                    </span>

                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">
                        {item.icon}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <p className="text-body-sm font-bold text-on-surface truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-on-surface-variant mt-0.5">
                        Ticket #{item.ticket} &bull; Priority:{" "}
                        <span className={`font-bold ${
                          item.priority === "HIGH" ? "text-orange-700" :
                          item.priority === "MEDIUM" ? "text-blue-700" : "text-emerald-700"
                        }`}>
                          {item.priority}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">EST. TIME</p>
                      <p className="text-body-sm font-bold text-on-surface">{item.estTime}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1 text-on-surface-variant/50 hover:text-red-600 transition-colors"
                      aria-label="Remove item"
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  </div>
                </div>
              ))}
              {/* TODO: Enable drag-and-drop ordering. */}
            </div>

            {/* Footer Summary & Save Batch Actions */}
            <div className="pt-4 border-t border-outline-variant/30 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-6 text-body-sm">
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">TOTAL ESTIMATED DURATION</p>
                  <p className="text-title-sm font-extrabold text-blue-700 mt-0.5">1h 20m</p>
                </div>
                <div className="border-l border-outline-variant/40 pl-6">
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">ASSIGNED TO</p>
                  <p className="text-title-sm font-bold text-on-surface mt-0.5">Field Team Alpha</p>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setItems([])}
                  className="border-outline-variant/60 font-semibold rounded-xl flex-1 sm:flex-initial h-11"
                >
                  Discard
                </Button>

                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handleSaveBatch}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md flex-1 sm:flex-initial h-11 px-6"
                >
                  Save Batch
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

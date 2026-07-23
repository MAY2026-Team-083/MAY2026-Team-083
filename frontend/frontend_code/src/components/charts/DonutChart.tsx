import { Cell, Pie, PieChart as RechartsPieChart, ResponsiveContainer, Tooltip } from "recharts";

interface DonutSlice {
  label: string;
  value: number;
  pct:   number;
  color: string;
}

interface DonutChartProps {
  data:         DonutSlice[];
  centerValue:  string;
  centerLabel:  string;
  height?:      number;
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: { payload: DonutSlice }[] }) {
  if (!active || !payload?.length) return null;
  const slice = payload[0].payload;
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-DEFAULT shadow-hover px-3 py-2">
      <div className="flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: slice.color }} />
        <span className="text-body-sm text-on-surface-variant">{slice.label}</span>
      </div>
      <p className="text-body-sm font-bold text-on-surface mt-1">{slice.pct}% · {slice.value}</p>
    </div>
  );
}

/**
 * Donut with a center readout — categorical fixed hue order (validated:
 * see references/palette.md in the dataviz skill), legend always shown
 * alongside so identity never relies on color alone.
 */
export function DonutChart({ data, centerValue, centerLabel, height = 200 }: DonutChartProps) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <RechartsPieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              innerRadius="68%"
              outerRadius="100%"
              paddingAngle={2}
              stroke="#ffffff"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {data.map((slice) => (
                <Cell key={slice.label} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </RechartsPieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-title-md font-bold text-on-surface">{centerValue}</span>
          <span className="text-[10px] text-on-surface-variant uppercase font-bold">{centerLabel}</span>
        </div>
      </div>

      <div className="w-full space-y-2 mt-4">
        {data.map((slice) => (
          <div key={slice.label} className="flex justify-between items-center text-body-sm">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: slice.color }} />
              <span className="text-on-surface">{slice.label}</span>
            </div>
            <span className="font-bold text-on-surface">{slice.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

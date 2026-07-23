import { Cell, Pie, PieChart as RechartsPieChart, ResponsiveContainer, Tooltip } from "recharts";

interface PieSlice {
  label: string;
  value: number;
  pct:   number;
  color: string;
}

interface PieChartProps {
  data:    PieSlice[];
  height?: number;
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: { payload: PieSlice }[] }) {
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
 * Full pie (no center hole) — same categorical-color/legend conventions as
 * DonutChart, used where a solid pie reads better than a donut (e.g. a
 * status breakdown with no single "total" to anchor a center readout).
 */
export function PieChart({ data, height = 200 }: PieChartProps) {
  return (
    <div className="flex flex-col items-center">
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <RechartsPieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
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

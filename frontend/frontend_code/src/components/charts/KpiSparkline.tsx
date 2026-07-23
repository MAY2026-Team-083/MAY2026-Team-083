import { Area, AreaChart, ResponsiveContainer } from "recharts";

interface KpiSparklineProps {
  data:     number[];
  color?:   string;
  width?:   number;
  height?:  number;
}

/** Tiny inline trend line for embedding inside a StatCard — no axes, grid, or tooltip. */
export function KpiSparkline({ data, color = "#004ac6", width = 72, height = 28 }: KpiSparklineProps) {
  const points = data.map((value, index) => ({ index, value }));

  return (
    <div style={{ width, height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`sparkline-fill-${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.25} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.5}
            fill={`url(#sparkline-fill-${color})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

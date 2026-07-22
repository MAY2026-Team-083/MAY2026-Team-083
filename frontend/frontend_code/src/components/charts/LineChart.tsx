import {
  CartesianGrid,
  Line,
  LineChart as RechartsLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type DotProps,
} from "recharts";

interface LineChartProps<T> {
  data:            T[];
  xKey:            keyof T & string;
  yKey:            keyof T & string;
  color?:          string;
  valueFormatter?: (value: number) => string;
  height?:         number;
}

function CustomTooltip({
  active,
  payload,
  label,
  color,
  valueFormatter,
}: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
  color: string;
  valueFormatter: (value: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-DEFAULT shadow-hover px-3 py-2">
      <p className="text-label-md text-on-surface-variant mb-1">{label}</p>
      <div className="flex items-center gap-2">
        <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: color }} />
        <span className="text-body-sm font-bold text-on-surface">{valueFormatter(payload[0].value)}</span>
      </div>
    </div>
  );
}

function EndDot(props: DotProps & { index?: number; totalPoints: number; color: string }) {
  const { cx, cy, index, totalPoints, color } = props;
  if (cx == null || cy == null) return <></>;
  const isLast = index === totalPoints - 1;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={isLast ? 5 : 4}
      fill={color}
      stroke="var(--chart-surface, #ffffff)"
      strokeWidth={2}
    />
  );
}

/** Single-series trend line — sequential brand hue, hover tooltip, direct label at the last point. */
export function LineChart<T>({ data, xKey, yKey, color = "#004ac6", valueFormatter = (v) => `${v}`, height = 260 }: LineChartProps<T>) {
  const lastPoint = data[data.length - 1];

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsLineChart data={data} margin={{ top: 16, right: 24, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#e1e0d9" strokeDasharray="0" />
        <XAxis
          dataKey={xKey}
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#898781", fontSize: 12 }}
        />
        <YAxis axisLine={false} tickLine={false} tick={{ fill: "#898781", fontSize: 12 }} width={36} />
        <Tooltip content={<CustomTooltip color={color} valueFormatter={valueFormatter} />} />
        <Line
          type="monotone"
          dataKey={yKey}
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          dot={(dotProps: DotProps & { index?: number }) => {
            const { key, ...rest } = dotProps as typeof dotProps & { key?: string };
            return <EndDot key={key ?? rest.index} {...rest} totalPoints={data.length} color={color} />;
          }}
          activeDot={{ r: 6, stroke: "#ffffff", strokeWidth: 2 }}
          label={(props: { x?: number; y?: number; index?: number }) => {
            if (props.index !== data.length - 1 || props.x == null || props.y == null) return <></>;
            return (
              <text x={props.x} y={props.y - 12} textAnchor="middle" fontSize={12} fontWeight={700} fill="#0b0b0b">
                {valueFormatter(Number(lastPoint[yKey]))}
              </text>
            );
          }}
        />
      </RechartsLineChart>
    </ResponsiveContainer>
  );
}

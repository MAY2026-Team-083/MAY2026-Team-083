interface BarChartItem {
  label:        string;
  value:        number; // 0–100 fill percentage
  color:        string;
  valueLabel:   string;
  footerLeft?:  string;
  footerRight?: { text: string; color: string };
}

/**
 * Horizontal meter list — magnitude compared across named categories, each
 * bar directly labeled (label, value, footer) so identity never depends on
 * color alone. Track is a lighter neutral step; fill carries the color.
 */
export function BarChart({ items }: { items: BarChartItem[] }) {
  return (
    <div className="space-y-5">
      {items.map((item) => (
        <div key={item.label} className="space-y-1.5">
          <div className="flex justify-between items-end">
            <span className="text-label-md text-on-surface uppercase tracking-wider">{item.label}</span>
            <span className="text-body-sm font-bold text-on-surface">{item.valueLabel}</span>
          </div>
          <div className="h-3 bg-surface-container-highest rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, Math.max(0, item.value))}%`, backgroundColor: item.color }}
            />
          </div>
          {(item.footerLeft || item.footerRight) && (
            <div className="flex justify-between text-[10px] font-bold text-on-surface-variant">
              <span>{item.footerLeft}</span>
              {item.footerRight && <span style={{ color: item.footerRight.color }}>{item.footerRight.text}</span>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

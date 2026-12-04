import { cn, formatCurrency } from "@/lib/utils";

interface Point {
  label: string;
  value: number;
}

export function RevenueChart({
  data,
  id = "revenue",
}: {
  data: Point[];
  id?: string;
}) {
  if (!data.length) {
    return <p className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">No revenue data for this period.</p>;
  }

  const width = 640;
  const height = 240;
  const padX = 36;
  const padY = 28;
  const max = Math.max(1, ...data.map((point) => point.value)) * 1.15;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const labelStep = Math.max(1, Math.ceil(data.length / 18));

  const points = data.map((point, index) => ({
    ...point,
    x: padX + (index * innerW) / Math.max(1, data.length - 1),
    y: padY + innerH - (point.value / max) * innerH,
  }));

  const line = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`).join(" ");
  const area = `${line} L ${points[points.length - 1].x},${height - padY} L ${points[0].x},${height - padY} Z`;
  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Revenue trend">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-line`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
      </defs>

      {gridLines.map((fraction) => {
        const y = padY + innerH * fraction;
        return (
          <g key={fraction}>
            <line
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#e2e8f0"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            <text x={padX - 8} y={y + 4} textAnchor="end" className="fill-slate-400" fontSize="9">
              {Math.round((max * (1 - fraction)) / 1000)}k
            </text>
          </g>
        );
      })}

      <path d={area} fill={`url(#${id}-fill)`} />
      <path d={line} fill="none" stroke={`url(#${id}-line)`} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

      {points.map((point, index) => (
        <g key={`${point.label}-${index}`}>
          <circle cx={point.x} cy={point.y} r="5" fill="#fff" stroke="#4f46e5" strokeWidth="2.5" />
          {index % labelStep === 0 || index === points.length - 1 ? (
            <>
              <text x={point.x} y={height - 8} textAnchor="middle" className="fill-slate-400" fontSize="10">
                {point.label}
              </text>
              <text x={point.x} y={point.y - 12} textAnchor="middle" className="fill-slate-700" fontSize="9" fontWeight="700">
                {formatCurrency(point.value)}
              </text>
            </>
          ) : null}
        </g>
      ))}
    </svg>
  );
}

export function CategoryBars({
  data,
}: {
  data: { label: string; value: number; color: string }[];
}) {
  return (
    <div className="space-y-3">
      {data.map((item) => (
        <div key={item.label}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">{item.label}</span>
            <span className="font-bold text-slate-900">{item.value}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full"
              style={{ width: `${item.value}%`, backgroundColor: item.color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MiniBars({ data }: { data: Point[] }) {
  const max = Math.max(...data.map((point) => point.value));
  return (
    <div className="flex h-16 items-end gap-1.5">
      {data.map((point) => (
        <div key={point.label} className="flex flex-1 flex-col items-center gap-1">
          <div
            className={cn("w-full rounded-sm bg-brand-500/80")}
            style={{ height: `${Math.max(8, (point.value / max) * 100)}%` }}
          />
          <span className="text-[8px] text-slate-400">{point.label[0]}</span>
        </div>
      ))}
    </div>
  );
}

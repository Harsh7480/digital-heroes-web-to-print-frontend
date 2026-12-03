import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Rating({
  value,
  reviews,
  className,
  size = 14,
}: {
  value: number;
  reviews?: number;
  className?: string;
  size?: number;
}) {
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <div className="flex items-center">
        {Array.from({ length: 5 }).map((_, index) => (
          <Star
            key={index}
            width={size}
            height={size}
            className={cn(
              index < Math.round(value)
                ? "fill-amber-400 text-amber-400"
                : "fill-slate-200 text-slate-200"
            )}
          />
        ))}
      </div>
      <span className="text-xs font-semibold text-slate-700">{value.toFixed(1)}</span>
      {typeof reviews === "number" ? (
        <span className="text-xs text-slate-500">({reviews.toLocaleString()})</span>
      ) : null}
    </div>
  );
}

import { ProductIcon } from "@/components/ui/product-icon";
import { cn } from "@/lib/utils";

export function ProductThumb({
  icon,
  from,
  to,
  className,
  iconClassName,
  label,
}: {
  icon: string;
  from: string;
  to: string;
  className?: string;
  iconClassName?: string;
  label?: string;
}) {
  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
    >
      <div className="absolute inset-0 bg-dots opacity-25" />
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
      <div className="absolute -bottom-10 -left-6 h-32 w-32 rounded-full bg-black/10 blur-2xl" />
      <div className="relative grid h-full w-full place-items-center">
        <ProductIcon
          name={icon}
          className={cn("h-1/3 w-1/3 text-white/90 drop-shadow-lg", iconClassName)}
        />
      </div>
      {label ? (
        <span className="absolute bottom-3 left-3 rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          {label}
        </span>
      ) : null}
    </div>
  );
}

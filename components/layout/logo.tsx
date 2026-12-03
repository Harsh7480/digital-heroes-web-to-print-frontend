import Link from "next/link";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  className,
  inverted = false,
}: {
  href?: string;
  className?: string;
  inverted?: boolean;
}) {
  return (
    <Link href={href} className={cn("group flex items-center gap-2.5", className)}>
      <span className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-600 via-brand-500 to-accent-500 shadow-md transition-transform group-hover:scale-105">
        <Sparkles className="h-5 w-5 text-white" strokeWidth={2.2} />
        <span className="absolute inset-0 rounded-xl ring-1 ring-inset ring-white/25" />
      </span>
      <span className="leading-tight">
        <span
          className={cn(
            "block text-[15px] font-bold tracking-tight",
            inverted ? "text-white" : "text-slate-900"
          )}
        >
          Digital Heroes
        </span>
        <span
          className={cn(
            "block text-[10px] font-semibold uppercase tracking-[0.18em]",
            inverted ? "text-slate-400" : "text-slate-500"
          )}
        >
          Web-to-Print
        </span>
      </span>
    </Link>
  );
}

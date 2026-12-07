import Link from "next/link";
import { Images } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export function GalleryGrid() {
  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-slate-100 text-slate-500">
        <Images className="h-6 w-6" />
      </span>
      <h2 className="mt-5 text-xl font-bold text-slate-900">
        No published projects yet
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-500">
        Project examples will appear here when an approved gallery source is
        available. In the meantime, explore the active product catalogue.
      </p>
      <Link
        href="/products"
        className={buttonClasses({ className: "mt-6" })}
      >
        Browse products
      </Link>
    </div>
  );
}

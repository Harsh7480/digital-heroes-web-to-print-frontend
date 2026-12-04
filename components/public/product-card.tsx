import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import type { Product } from "@/lib/types";
import { ProductThumb } from "./product-thumb";
import { formatCurrency } from "@/lib/utils";

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-soft"
    >
      <div className="relative">
        <ProductThumb
          icon={product.icon}
          from={product.from}
          to={product.to}
          image={product.image}
          label={product.name}
          className="aspect-[4/3] w-full"
          iconClassName="transition-transform duration-500 group-hover:scale-110"
        />
        {product.badge ? (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-sm backdrop-blur">
            {product.badge}
          </span>
        ) : null}
        <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/20 text-white backdrop-blur transition group-hover:bg-white group-hover:text-slate-900">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-brand-600">
            {product.category}
          </span>
          {product.reviews > 0 ? (
            <span className="flex items-center gap-1 text-xs font-semibold text-slate-600">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {product.rating}
            </span>
          ) : (
            <span className="text-xs font-semibold text-slate-500">New</span>
          )}
        </div>
        <h3 className="mt-1.5 text-lg font-bold text-slate-900 group-hover:text-brand-700">
          {product.name}
        </h3>
        <p className="mt-1 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-500">
          {product.tagline}
        </p>
        <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-4">
          <div>
            <span className="text-xs text-slate-500">From</span>
            <p className="text-lg font-bold text-slate-900">
              {formatCurrency(product.basePrice)}
              <span className="ml-1 text-xs font-medium text-slate-500">
                / {product.unit}
              </span>
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Min {product.minQty}
          </span>
        </div>
      </div>
    </Link>
  );
}

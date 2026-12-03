"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import { ProductIcon } from "@/components/ui/product-icon";
import { Button, buttonClasses } from "@/components/ui/button";
import { useCart } from "@/lib/store/cart-context";
import { formatCurrency } from "@/lib/utils";

export function CartView() {
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const [promo, setPromo] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const discount = appliedPromo ? Math.round(subtotal * 0.2 * 100) / 100 : 0;
  const shipping = items.length === 0 ? 0 : subtotal - discount >= 75 ? 0 : 6.95;
  const total = Math.round((subtotal - discount + shipping) * 100) / 100;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-50">
          <ShoppingBag className="h-7 w-7 text-brand-600" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-900">Your cart is empty</h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Browse the catalogue or jump into the design studio to create something
          worth printing.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/products" className={buttonClasses({ size: "md" })}>
            Browse products <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/design-studio"
            className={buttonClasses({ variant: "outline", size: "md" })}
          >
            Open design studio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row"
          >
            <div
              className="grid h-24 w-full shrink-0 place-items-center rounded-xl sm:w-28"
              style={{
                backgroundImage: `linear-gradient(135deg, ${item.from}, ${item.to})`,
              }}
            >
              <ProductIcon name={item.icon} className="h-9 w-9 text-white/90" />
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="truncate text-base font-bold text-slate-900 hover:text-brand-700"
                  >
                    {item.productName}
                  </Link>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {item.size} · {item.stock} · {item.finish}
                  </p>
                  <p className="text-xs text-slate-400">{item.turnaround}</p>
                  {item.artwork ? (
                    <p className="mt-1 inline-flex max-w-full items-center gap-1 truncate rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      <Check className="h-3 w-3 shrink-0" /> {item.artwork}
                    </p>
                  ) : null}
                </div>
                <div className="text-right">
                  <p className="text-base font-bold text-slate-900">
                    {formatCurrency(item.total)}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {formatCurrency(item.unitPrice)} / unit
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center rounded-lg bg-slate-50 ring-1 ring-inset ring-slate-200">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="grid h-8 w-8 place-items-center rounded-l-lg text-slate-500 hover:bg-slate-100"
                    aria-label="Decrease"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold text-slate-900">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="grid h-8 w-8 place-items-center rounded-r-lg text-slate-500 hover:bg-slate-100"
                    aria-label="Increase"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            </div>
          </div>
        ))}

        <Link
          href="/products"
          className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"
        >
          ← Continue shopping
        </Link>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
          <h2 className="text-base font-bold text-slate-900">Order summary</h2>

          <div className="mt-4">
            {appliedPromo ? (
              <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Tag className="h-4 w-4" /> {appliedPromo}
                </span>
                <button
                  type="button"
                  onClick={() => setAppliedPromo(null)}
                  className="text-xs font-medium underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (promo.trim().toUpperCase() === "HERO20") {
                    setAppliedPromo("HERO20");
                    setPromoError(null);
                    setPromo("");
                  } else {
                    setPromoError("That code isn't valid. Try HERO20.");
                  }
                }}
                className="flex gap-2"
              >
                <input
                  value={promo}
                  onChange={(event) => {
                    setPromo(event.target.value);
                    setPromoError(null);
                  }}
                  placeholder="Promo code"
                  className="h-10 min-w-0 flex-1 rounded-xl border-0 bg-slate-50 px-3 text-sm ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
                />
                <Button type="submit" variant="outline" size="sm" className="h-10">
                  Apply
                </Button>
              </form>
            )}
            {promoError ? (
              <p className="mt-1.5 text-xs text-rose-600">{promoError}</p>
            ) : null}
          </div>

          <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-semibold text-slate-800">{formatCurrency(subtotal)}</span>
            </div>
            {discount > 0 ? (
              <div className="flex justify-between text-emerald-600">
                <span>Discount (20%)</span>
                <span className="font-semibold">−{formatCurrency(discount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-slate-500">Shipping</span>
              <span className="font-semibold text-slate-800">
                {shipping === 0 ? "Free" : formatCurrency(shipping)}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-end justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-sm font-semibold text-slate-700">Total</span>
            <span className="text-2xl font-black text-slate-900">
              {formatCurrency(total)}
            </span>
          </div>

          <Link
            href="/checkout"
            className={buttonClasses({ size: "lg", className: "mt-4 w-full" })}
          >
            Checkout <ArrowRight className="h-4 w-4" />
          </Link>

          <div className="mt-4 space-y-2 text-xs text-slate-500">
            <p className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-brand-600" /> Free delivery over $75
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand-600" /> Secure checkout · proof before print
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}

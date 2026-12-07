"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Loader2,
  Minus,
  Pencil,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { ProductIcon } from "@/components/ui/product-icon";
import { Button, buttonClasses } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { loadPublicProduct } from "@/lib/product-catalogue";
import { useCart } from "@/lib/store/cart-context";
import { useCartPricing } from "@/lib/store/use-cart-pricing";
import type { PriceQuote } from "@/lib/pricing";
import type { CartItem, Product, ProductOption } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

const STANDARD_OPTION_KEYS = ["size", "material", "materials", "stock", "finish", "turnaround"];

type CartOptionChanges = Partial<
  Pick<CartItem, "size" | "stock" | "finish" | "turnaround" | "configuration">
>;

export function CartView() {
  const { items, updateQuantity, removeItem, updateItem } = useCart();
  const { quotes, errors, summary, complete } = useCartPricing(items);
  const quoteValues = items.reduce<PriceQuote[]>((result, item) => {
    const quote = quotes[item.id];
    if (quote) result.push(quote);
    return result;
  }, []);
  const subtotal = summary?.subtotal ?? quoteValues.reduce((sum, quote) => sum + quote.subtotal, 0);
  const discount = summary?.discount ?? quoteValues.reduce((sum, quote) => sum + quote.discount, 0);
  const gst = summary?.gst ?? quoteValues.reduce((sum, quote) => sum + quote.gst, 0);
  const total = summary?.total ?? quoteValues.reduce((sum, quote) => sum + quote.total, 0);
  const taxType = summary?.taxType ?? quoteValues[0]?.taxType ?? "GST";
  const gstRate = summary?.gstRate ?? quoteValues[0]?.gstRate ?? 0;
  const pricingError = Object.values(errors)[0];
  const [editingId, setEditingId] = useState<string | null>(null);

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

  function CartOptionsEditor({
    item,
    onCancel,
    onSave,
  }: {
    item: CartItem;
    onCancel: () => void;
    onSave: (changes: CartOptionChanges) => void;
  }) {
    const [product, setProduct] = useState<Product | null>(null);
    const [size, setSize] = useState(item.size);
    const [stock, setStock] = useState(item.stock);
    const [finish, setFinish] = useState(item.finish);
    const [turnaround, setTurnaround] = useState(item.turnaround);
    const [configuration, setConfiguration] = useState(item.configuration ?? {});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
      let cancelled = false;
      setLoading(true);
      setError(null);
      loadPublicProduct(item.productSlug)
        .then((loadedProduct) => {
          if (cancelled) return;
          setProduct(loadedProduct);
          setSize(item.size || loadedProduct.sizes[0]?.label || "");
          setStock(item.stock || loadedProduct.stocks[0]?.label || "");
          setFinish(item.finish || loadedProduct.finishes[0]?.label || "");
          setTurnaround(item.turnaround || loadedProduct.turnaround[0]?.label || "");
          setConfiguration((current) => {
            const defaults = Object.fromEntries(
              Object.entries(loadedProduct.configurationOptions ?? {})
                .filter(([key]) => !STANDARD_OPTION_KEYS.includes(key))
                .map(([key, options]) => [
                  key,
                  item.configuration?.[key] ?? options[0]?.label ?? "",
                ])
            );
            return { ...current, ...defaults };
          });
        })
        .catch((loadError: unknown) => {
          if (!cancelled) {
            setError(
              loadError instanceof Error
                ? loadError.message
                : "Unable to load product options."
            );
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });

      return () => {
        cancelled = true;
      };
    }, [item]);

    const additionalOptionGroups = useMemo(
      () =>
        Object.entries(product?.configurationOptions ?? {}).filter(
          ([key, options]) => options.length > 0 && !STANDARD_OPTION_KEYS.includes(key)
        ),
      [product]
    );

    const save = () => {
      onSave({
        size,
        stock,
        finish,
        turnaround,
        configuration: {
          ...configuration,
          ...(size ? { size } : {}),
          ...(stock ? { material: stock, stock } : {}),
          ...(finish ? { finish } : {}),
          ...(turnaround ? { turnaround } : {}),
        },
      });
    };

    const renderSelect = (
      label: string,
      value: string,
      options: ProductOption[],
      onChange: (next: string) => void
    ) => (
      <label key={label} className="block text-xs font-medium text-slate-600">
        {label}
        <Select
          className="mt-1"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          {options.map((option) => (
            <option key={option.label} value={option.label}>
              {option.label}
            </option>
          ))}
        </Select>
      </label>
    );

    return (
      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
        {loading ? (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading product options…
          </p>
        ) : error ? (
          <p role="alert" className="text-sm text-rose-700">
            {error}
          </p>
        ) : product ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {product.sizes.length
              ? renderSelect("Size", size, product.sizes, setSize)
              : null}
            {product.stocks.length
              ? renderSelect("Material", stock, product.stocks, setStock)
              : null}
            {product.finishes.length
              ? renderSelect("Finish", finish, product.finishes, setFinish)
              : null}
            {product.turnaround.length
              ? renderSelect("Turnaround", turnaround, product.turnaround, setTurnaround)
              : null}
            {additionalOptionGroups.map(([key, options]) =>
              renderSelect(
                key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
                configuration[key] ?? options[0]?.label ?? "",
                options,
                (value) => setConfiguration((current) => ({ ...current, [key]: value }))
              )
            )}
          </div>
        ) : null}

        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" size="sm" onClick={save} disabled={loading || Boolean(error)}>
            Save options
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        {items.map((item) => {
          const minQty = Math.max(1, item.minQty ?? 1);
          const step = minQty >= 100 ? 50 : minQty >= 25 ? 10 : 1;
          const quote = quotes[item.id];
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-col gap-4 sm:flex-row">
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
                        {item.size} A� {item.stock} A� {item.finish}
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
                        {quote
                          ? formatCurrency(quote.total)
                          : pricingError
                            ? "Unavailable"
                            : "Calculating�?�"}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {quote
                          ? `${formatCurrency(quote.unitPrice)} / unit`
                          : errors[item.id] || "Updating price"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center rounded-lg bg-slate-50 ring-1 ring-inset ring-slate-200">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - step)}
                        disabled={item.quantity <= minQty}
                        className="grid h-8 w-8 place-items-center rounded-l-lg text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Decrease"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-12 text-center text-sm font-semibold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + step)}
                        className="grid h-8 w-8 place-items-center rounded-r-lg text-slate-500 hover:bg-slate-100"
                        aria-label="Increase"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingId((current) => (current === item.id ? null : item.id))
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-brand-700"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit options
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingId === item.id) setEditingId(null);
                          removeItem(item.id);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                  {minQty > 1 ? (
                    <p className="mt-1 text-[11px] text-slate-400">
                      Minimum quantity {minQty}
                    </p>
                  ) : null}
                  {errors[item.id] ? (
                    <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
                      {errors[item.id]}
                    </p>
                  ) : null}
                </div>
              </div>

              {editingId === item.id ? (
                <CartOptionsEditor
                  item={item}
                  onCancel={() => setEditingId(null)}
                  onSave={(changes) => {
                    updateItem(item.id, changes);
                    setEditingId(null);
                  }}
                />
              ) : null}
            </div>
          );
        })}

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

          <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-semibold text-slate-800">
                {complete ? formatCurrency(subtotal) : "Calculating…"}
              </span>
            </div>
            {discount > 0 ? (
              <div className="flex justify-between text-emerald-600">
                <span>Quantity discount</span>
                <span className="font-semibold">−{formatCurrency(discount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-slate-500">
                {taxType} ({(gstRate * 100).toFixed(0)}%)
              </span>
              <span className="font-semibold text-slate-800">
                {complete ? formatCurrency(gst) : "Calculating…"}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-end justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-sm font-semibold text-slate-700">Total</span>
            <span className="text-2xl font-black text-slate-900">
              {complete ? formatCurrency(total) : "—"}
            </span>
          </div>

          {pricingError ? (
            <p role="alert" className="mt-3 text-xs font-medium text-rose-700">
              {pricingError}
            </p>
          ) : null}
          {complete ? (
            <Link
              href="/checkout"
              className={buttonClasses({ size: "lg", className: "mt-4 w-full" })}
            >
              Checkout <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Button size="lg" className="mt-4 w-full" disabled>
              {pricingError ? "Review unavailable items" : "Calculating prices…"}
            </Button>
          )}

          <div className="mt-4 space-y-2 text-xs text-slate-500">
            <p className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand-600" /> Prices and GST are recalculated by the server at checkout.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}

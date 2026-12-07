"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  Info,
  Layers,
  Minus,
  Palette,
  Plus,
  Ruler,
  ShoppingBag,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type { Product, ProductOption } from "@/lib/types";
import { ProductThumb } from "./product-thumb";
import { Button, buttonClasses } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { requestPriceQuote, type PriceQuote } from "@/lib/pricing";
import { uploadFile } from "@/lib/api";
import { useAuth } from "@/lib/store/auth-context";
import { useCart } from "@/lib/store/cart-context";
import { cn, formatCurrency } from "@/lib/utils";

type OptionKey = "size" | "stock" | "finish" | "turnaround";

function OptionGroup({
  label,
  icon: Icon,
  options,
  value,
  onChange,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  options: ProductOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
        <Icon className="h-4 w-4 text-brand-600" /> {label}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option.label === value;
          return (
            <button
              key={option.label}
              type="button"
              onClick={() => onChange(option.label)}
              className={cn(
                "rounded-xl px-3.5 py-2 text-sm transition ring-1 ring-inset",
                active
                  ? "bg-brand-50 font-semibold text-brand-700 ring-brand-300"
                  : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
              )}
            >
              {option.label}
              {option.priceAdd ? (
                <span className="ml-1 text-xs text-slate-400">
                  {option.priceAdd > 0 ? "+" : ""}
                  {formatCurrency(option.priceAdd)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Configurator({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { user } = useAuth();
  const [size, setSize] = useState(product.sizes[0]?.label ?? "");
  const [stock, setStock] = useState(product.stocks[0]?.label ?? "");
  const [finish, setFinish] = useState(product.finishes[0]?.label ?? "");
  const [turnaround, setTurnaround] = useState(product.turnaround[0]?.label ?? "");
  const [additionalOptions, setAdditionalOptions] = useState<Record<string, string>>(
    () =>
      Object.fromEntries(
        Object.entries(product.configurationOptions ?? {})
          .filter(([key]) => !["size", "material", "finish", "turnaround"].includes(key))
          .map(([key, options]) => [key, options[0]?.label ?? ""])
      )
  );
  const [quantity, setQuantity] = useState(product.minQty);
  const [artwork, setArtwork] = useState<{ id: string; name: string; mimeType: string } | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [price, setPrice] = useState<PriceQuote | null>(null);
  const [pricingLoading, setPricingLoading] = useState(true);
  const [pricingError, setPricingError] = useState<string | null>(null);
  const extraOptionGroups = Object.entries(product.configurationOptions ?? {}).filter(
    ([key, options]) =>
      options.length > 0 &&
      !["size", "material", "finish", "turnaround"].includes(key)
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const configuration = useMemo(
    () => ({
      ...additionalOptions,
      ...(size ? { size } : {}),
      ...(stock ? { material: stock, stock } : {}),
      ...(finish ? { finish } : {}),
      ...(turnaround ? { turnaround } : {}),
    }),
    [additionalOptions, size, stock, finish, turnaround]
  );

  useEffect(() => {
    let cancelled = false;
    setPrice(null);
    setPricingError(null);
    setPricingLoading(true);
    const timeout = window.setTimeout(() => {
      requestPriceQuote(
        product.id,
        Math.max(1, quantity || product.minQty),
        configuration
      )
        .then((quote) => {
          if (!cancelled) setPrice(quote);
        })
        .catch((error: unknown) => {
          if (!cancelled) {
            setPricingError(
              error instanceof Error ? error.message : "Unable to calculate this price."
            );
          }
        })
        .finally(() => {
          if (!cancelled) setPricingLoading(false);
        });
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [product.id, product.minQty, quantity, configuration]);

  const step = product.minQty >= 100 ? 50 : product.minQty >= 25 ? 10 : 1;
  const presets = [
    product.minQty,
    product.minQty * 2,
    product.minQty * 5,
    product.minQty * 10,
  ];

  const setOption = (key: OptionKey, next: string) => {
    if (key === "size") setSize(next);
    if (key === "stock") setStock(next);
    if (key === "finish") setFinish(next);
    if (key === "turnaround") setTurnaround(next);
    setAdded(false);
  };

  const setAdditionalOption = (key: string, value: string) => {
    setAdditionalOptions((current) => ({ ...current, [key]: value }));
    setAdded(false);
  };

  const handleAdd = () => {
    if (!price) return;
    addItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      from: product.from,
      to: product.to,
      icon: product.icon,
      size,
      stock,
      finish,
      turnaround,
      minQty: product.minQty,
      quantity: Math.max(1, quantity || product.minQty),
      unitPrice: price.unitPrice,
      total: price.total,
      configuration,
      artwork: artwork?.name ?? null,
      uploadId: artwork?.id ?? null,
      designId: null,
    });
    setAdded(true);
  };

  const uploadArtwork = async (file?: File) => {
    if (!file || uploadProgress !== null) return;
    setUploadError(null);
    setArtwork(null);
    setUploadProgress(0);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "ai", "png", "jpg", "jpeg", "svg"].includes(extension || "")) {
      setUploadProgress(null);
      setUploadError("Choose a PDF, AI, PNG, JPG, or SVG file.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setUploadProgress(null);
      setUploadError("Artwork files must be 50 MB or smaller.");
      return;
    }
    if (!user) {
      setUploadProgress(null);
      setUploadError("Sign in before uploading artwork. Your product selection will stay in the cart.");
      return;
    }

    try {
      const uploaded = await uploadFile<{ id: string; originalName: string; mimeType: string }>(
        "/uploads/artwork",
        file,
        setUploadProgress
      );
      setArtwork({ id: uploaded.id, name: uploaded.originalName, mimeType: uploaded.mimeType });
      if (["png", "jpg", "jpeg"].includes(extension || "")) {
        setPreviewUrl(URL.createObjectURL(file));
      }
      setAdded(false);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Artwork upload failed.");
    } finally {
      setUploadProgress(null);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="relative">
            <ProductThumb
              icon={product.icon}
              from={product.from}
              to={product.to}
              image={product.image}
              label={product.name}
              className="aspect-[16/9] w-full"
            />
            <div className="absolute inset-0 flex flex-col justify-between p-6">
              <div className="flex justify-between">
                <Badge tone="slate" className="bg-white/90">
                  {product.category}
                </Badge>
                <span className="rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                  Live preview
                </span>
              </div>
              <div>
                <p className="text-xl font-black text-white drop-shadow">
                  {product.name}
                </p>
                <p className="text-xs text-white/80">
                  {size} · {finish} · {quantity} {product.unit}s
                </p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100">
            {[
              {
                label: "Unit price",
                value: price
                  ? formatCurrency(price.unitPrice)
                  : pricingLoading
                    ? "Updating…"
                    : "Unavailable",
              },
              { label: "Finish", value: finish },
              { label: "Turnaround", value: turnaround.replace(/\s*\(.*\)/, "") },
            ].map((item) => (
              <div key={item.label} className="p-3 text-center">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">
                  {item.label}
                </p>
                <p className="truncate text-sm font-bold text-slate-900">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          {product.sizes.length > 0 ? <OptionGroup
            label="Size"
            icon={Ruler}
            options={product.sizes}
            value={size}
            onChange={(next) => setOption("size", next)}
          /> : null}
          {product.stocks.length > 0 ? <OptionGroup
            label="Paper / material"
            icon={Layers}
            options={product.stocks}
            value={stock}
            onChange={(next) => setOption("stock", next)}
          /> : null}
          {product.finishes.length > 0 ? <OptionGroup
            label="Finish"
            icon={Palette}
            options={product.finishes}
            value={finish}
            onChange={(next) => setOption("finish", next)}
          /> : null}
          {product.turnaround.length > 0 ? <OptionGroup
            label="Turnaround"
            icon={Clock}
            options={product.turnaround}
            value={turnaround}
            onChange={(next) => setOption("turnaround", next)}
          /> : null}
          {extraOptionGroups.map(([key, options]) => (
            <OptionGroup
              key={key}
              label={key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}
              icon={Layers}
              options={options}
              value={additionalOptions[key] ?? ""}
              onChange={(next) => setAdditionalOption(key, next)}
            />
          ))}

          <div className="border-t border-slate-100 pt-5">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <Sparkles className="h-4 w-4 text-brand-600" /> Quantity
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-xl bg-white ring-1 ring-inset ring-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setQuantity((q) => Math.max(product.minQty, (q || product.minQty) - step));
                    setAdded(false);
                  }}
                  className="grid h-11 w-11 place-items-center rounded-l-xl text-slate-500 hover:bg-slate-50"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  value={quantity}
                  min={product.minQty}
                  onChange={(event) => {
                    setQuantity(Number(event.target.value));
                    setAdded(false);
                  }}
                  className="h-11 w-24 border-x border-slate-100 text-center text-sm font-bold text-slate-900 focus:outline-none"
                  aria-label="Quantity"
                />
                <button
                  type="button"
                  onClick={() => {
                    setQuantity((q) => (q || product.minQty) + step);
                    setAdded(false);
                  }}
                  className="grid h-11 w-11 place-items-center rounded-r-xl text-slate-500 hover:bg-slate-50"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setQuantity(preset);
                      setAdded(false);
                    }}
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                      quantity === preset
                        ? "bg-brand-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    {preset.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Minimum order {product.minQty} {product.unit}s
            </p>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <Upload className="h-4 w-4 text-brand-600" /> Your artwork{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </p>
            {artwork ? (
              <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3.5 py-2.5 ring-1 ring-inset ring-emerald-200">
                {previewUrl ? (
                  <Image src={previewUrl} alt="" width={48} height={48} unoptimized className="mr-3 h-12 w-12 rounded-lg object-cover" />
                ) : null}
                <span className="flex items-center gap-2 truncate text-sm font-medium text-emerald-800">
                  <FileCheck2 className="h-4 w-4 shrink-0" />
                  <span className="truncate">{artwork.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setArtwork(null);
                    if (previewUrl) URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                  }}
                  className="rounded-full p-1 text-emerald-700 hover:bg-emerald-100"
                  aria-label="Remove file"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <label
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  void uploadArtwork(event.dataTransfer.files[0]);
                }}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-brand-400 hover:bg-brand-50/40"
              >
                <Upload className="h-6 w-6 text-slate-400" />
                <span className="mt-2 text-sm font-medium text-slate-700">
                  Drop a file or click to upload
                </span>
                <span className="mt-0.5 text-xs text-slate-400">
                  PDF, AI, PNG, JPG or SVG · up to 50 MB
                </span>
                <input
                  type="file"
                  className="sr-only"
                  accept=".pdf,.ai,.png,.jpg,.jpeg,.svg"
                  disabled={uploadProgress !== null}
                  onChange={(event) => {
                    void uploadArtwork(event.target.files?.[0]);
                    event.currentTarget.value = "";
                  }}
                />
              </label>
            )}
            {uploadProgress !== null ? (
              <div className="mt-2" aria-live="polite">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Uploading artwork…</span><span>{uploadProgress}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full bg-brand-600 transition-all" style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            ) : null}
            {uploadError ? <p role="alert" className="mt-2 text-xs font-medium text-rose-700">{uploadError}</p> : null}
            <Link
              href={`/design-studio/${product.slug}`}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
            >
              Or design it from scratch in the studio <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
          <h2 className="text-base font-bold text-slate-900">Order summary</h2>
          <div className="mt-4 space-y-2 text-sm">
            <Row label="Product" value={product.name} />
            <Row label="Size" value={size} />
            {stock ? <Row label="Material" value={stock} /> : null}
            {finish ? <Row label="Finish" value={finish} /> : null}
            {turnaround ? <Row label="Turnaround" value={turnaround} /> : null}
            <Row label="Quantity" value={`${Math.max(1, quantity).toLocaleString()} ${product.unit}s`} />
          </div>

          <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
            <Row
              label={`Unit price × ${Math.max(1, quantity).toLocaleString()}`}
              value={
                price
                  ? formatCurrency(price.subtotal)
                  : pricingLoading
                    ? "Updating…"
                    : "Unavailable"
              }
            />
            {price && price.discount > 0 ? (
              <div className="flex items-center justify-between text-emerald-600">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> {price.tierLabel}
                </span>
                <span className="font-semibold">−{formatCurrency(price.discount)}</span>
              </div>
            ) : null}
            {price ? (
              <Row
                label={`${price.taxType} (${(price.gstRate * 100).toFixed(0)}%)`}
                value={formatCurrency(price.gst)}
              />
            ) : null}
          </div>

          <div className="mt-4 flex items-end justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-sm font-semibold text-slate-700">Total</span>
            <span className="text-2xl font-black tracking-tight text-slate-900">
              {price ? formatCurrency(price.total) : pricingLoading ? "—" : "Unavailable"}
            </span>
          </div>
          {pricingError ? (
            <p role="alert" className="mt-3 text-xs font-medium text-rose-700">
              {pricingError}
            </p>
          ) : null}

          {added ? (
            <div className="mt-4 rounded-xl bg-emerald-50 p-3.5 ring-1 ring-inset ring-emerald-200">
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                <Check className="h-4 w-4" /> Added to cart
              </p>
              <div className="mt-2 flex gap-2">
                <Link
                  href="/cart"
                  className={buttonClasses({ size: "sm", className: "flex-1" })}
                >
                  View cart
                </Link>
                <button
                  type="button"
                  onClick={() => setAdded(false)}
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  Keep editing
                </button>
              </div>
            </div>
          ) : (
            <Button
              size="lg"
              className="mt-4 w-full"
              onClick={handleAdd}
              disabled={pricingLoading || !price}
            >
              <ShoppingBag className="h-4 w-4" /> Add to cart ·{" "}
              {price ? formatCurrency(price.total) : "…"}
            </Button>
          )}

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-brand-50/60 p-3 text-xs text-slate-600">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
            You&apos;ll approve a free digital proof before we print. No payment is
            taken until you&apos;re happy.
          </div>
        </div>
      </aside>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-slate-500">{label}</span>
      <span className="max-w-[60%] truncate text-right font-medium text-slate-800">
        {value}
      </span>
    </div>
  );
}

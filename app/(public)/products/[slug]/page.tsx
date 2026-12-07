import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Layers,
  Palette,
} from "lucide-react";
import { ProductThumb } from "@/components/public/product-thumb";
import { ProductCard } from "@/components/public/product-card";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Rating } from "@/components/ui/rating";
import { findPublicProduct, loadPublicProducts } from "@/lib/product-catalogue";
import { formatCurrency } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await findPublicProduct(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.tagline,
  };
}

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await findPublicProduct(slug);
  if (!product) notFound();

  const products = await loadPublicProducts();
  const related = products
    .filter((item) => item.id !== product.id)
    .sort((a, b) => {
      const aScore = Number(a.category === product.category);
      const bScore = Number(b.category === product.category);
      return bScore - aScore || b.rating - a.rating;
    })
    .slice(0, 4);

  const specs = [
    { label: "Sizes available", options: product.sizes },
    { label: "Materials", options: product.stocks },
    { label: "Finishes", options: product.finishes },
    { label: "Turnaround", options: product.turnaround },
  ]
    .filter((spec) => spec.options.length > 0)
    .map((spec) => ({
      label: spec.label,
      value: spec.options.map((option) => option.label).join(" · "),
    }));
  const standardOptionKeys = new Set([
    "size",
    "sizes",
    "stock",
    "stocks",
    "material",
    "materials",
    "finish",
    "finishes",
    "turnaround",
  ]);
  const additionalSpecs = Object.entries(product.configurationOptions ?? {})
    .filter(
      ([key, options]) =>
        options.length > 0 && !standardOptionKeys.has(key.toLowerCase())
    )
    .map(([key, options]) => ({
      label: key
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]/g, " ")
        .replace(/^\w/, (letter) => letter.toUpperCase()),
      value: options.map((option) => option.label).join(" · "),
    }));
  const printSpecifications = Object.values(product.printSpecifications ?? {});

  return (
    <div className="bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <nav className="container-page flex items-center gap-1.5 py-3 text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-900">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/products" className="hover:text-slate-900">Products</Link>
          <ChevronRight className="h-3 w-3" />
          <Link
            href={`/products?category=${encodeURIComponent(product.category)}`}
            className="hover:text-slate-900"
          >
            {product.category}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="truncate font-medium text-slate-700">{product.name}</span>
        </nav>
      </div>

      <section className="container-page py-8 lg:py-12">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            <div className="relative overflow-hidden rounded-3xl border border-slate-200 shadow-sm">
              <ProductThumb
                icon={product.icon}
                from={product.from}
                to={product.to}
                image={product.image}
                label={product.name}
                className="aspect-[4/3] w-full"
              />
              {product.badge ? (
                <span className="absolute left-4 top-4">
                  <Badge tone="accent">{product.badge}</Badge>
                </span>
              ) : null}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <Badge tone="brand">{product.category}</Badge>
              {product.trending ? <Badge tone="warning">Trending</Badge> : null}
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
              {product.name}
            </h1>
            <div className="mt-2">
              <Rating value={product.rating} reviews={product.reviews} />
            </div>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              {product.description}
            </p>

            <div className="mt-5 flex items-end gap-2">
              <span className="text-sm text-slate-500">From</span>
              <span className="text-3xl font-black text-slate-900">
                {formatCurrency(product.basePrice)}
              </span>
              <span className="pb-1 text-sm font-medium text-slate-500">
                / {product.unit}
              </span>
              <span className="pb-1 text-xs text-slate-400">
                · min {product.minQty}
              </span>
            </div>

            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {product.features.map((feature) => (
                <li key={feature} className="flex items-center gap-2 text-sm text-slate-700">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-50">
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                href={`/products/${product.slug}/configure`}
                className={buttonClasses({ size: "lg", className: "flex-1" })}
              >
                Configure &amp; price <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={`/design-studio/${product.slug}`}
                className={buttonClasses({ variant: "outline", size: "lg" })}
              >
                Open in studio
              </Link>
            </div>

          </div>
        </div>
      </section>

      <section className="container-page pb-12">
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Layers className="h-5 w-5 text-brand-600" /> Specifications
            </h2>
            <dl className="mt-4 divide-y divide-slate-100">
              {[
                ...specs,
                ...additionalSpecs,
                { label: "Minimum order", value: `${product.minQty} ${product.unit}` },
              ].map((spec) => (
                <div key={spec.label} className="grid gap-1 py-3 sm:grid-cols-[160px_1fr] sm:gap-4">
                  <dt className="text-sm font-medium text-slate-500">{spec.label}</dt>
                  <dd className="text-sm text-slate-800">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Palette className="h-5 w-5 text-brand-600" /> Print specifications
            </h2>
            {printSpecifications.length ? (
              <ul className="mt-4 space-y-4">
                {printSpecifications.map((specification) => (
                  <li
                    key={specification.sizeLabel}
                    className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600"
                  >
                    <p className="font-semibold text-slate-900">
                      {specification.sizeLabel}
                    </p>
                    <p className="mt-1">
                      {specification.widthMm} × {specification.heightMm} mm ·{" "}
                      {specification.trimShape} trim
                    </p>
                    <p className="mt-1">
                      {specification.bleedMm} mm bleed ·{" "}
                      {specification.safeMarginMm} mm safe margin
                    </p>
                    <p className="mt-1">
                      {specification.dpi} DPI output · minimum image resolution{" "}
                      {specification.minImageDpi} DPI
                    </p>
                    <p className="mt-1">
                      {specification.cropMarks ? "Crop marks required" : "No crop marks"}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                Product-specific artwork specifications have not been published.
                Contact us if you need help preparing a file.
              </p>
            )}
          </div>
        </div>
      </section>

      {related.length ? (
        <section className="border-t border-slate-200 bg-white py-12 lg:py-16">
          <div className="container-page">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  More active products
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Other active products in {product.category}.
                </p>
              </div>
              <Link
                href="/products"
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                All products <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  FileCheck2,
  Layers,
  Package,
  Palette,
  ShieldCheck,
  Sparkles,
  Truck,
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

const artworkTips = [
  "PDF, AI, EPS, PNG or JPG — up to 200MB",
  "300 DPI at final print size for sharp results",
  "Include 3mm bleed and keep text inside the safe area",
  "CMYK colour profile recommended for accurate brand colour",
];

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
    { label: "Sizes available", value: product.sizes.map((s) => s.label).join(" · ") },
    { label: "Paper / material", value: product.stocks.map((s) => s.label).join(" · ") },
    { label: "Finishes", value: product.finishes.map((s) => s.label).join(" · ") },
    { label: "Turnaround", value: product.turnaround.map((t) => t.label).join(" · ") },
    { label: "Minimum order", value: `${product.minQty} ${product.unit}s` },
  ];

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
              <span className="absolute bottom-4 left-4 rounded-xl bg-black/30 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
                Full-colour print preview
              </span>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-3">
              {[
                { icon: Palette, label: "Colour" },
                { icon: Layers, label: "Stock" },
                { icon: Package, label: "Finish" },
                { icon: Sparkles, label: "Custom" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                  <item.icon className="mx-auto h-4 w-4 text-brand-600" />
                  <p className="mt-1.5 text-[11px] font-medium text-slate-600">
                    {item.label}
                  </p>
                </div>
              ))}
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

            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                { icon: FileCheck2, title: "Free proof", body: "Human checked" },
                { icon: Truck, title: "Fast dispatch", body: "From 24 hours" },
                { icon: ShieldCheck, title: "Quality promise", body: "Reprint guarantee" },
              ].map((item) => (
                <div key={item.title} className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
                  <item.icon className="h-4 w-4 text-brand-600" />
                  <p className="mt-1.5 text-xs font-bold text-slate-900">{item.title}</p>
                  <p className="text-[11px] text-slate-500">{item.body}</p>
                </div>
              ))}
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
              {specs.map((spec) => (
                <div key={spec.label} className="grid gap-1 py-3 sm:grid-cols-[160px_1fr] sm:gap-4">
                  <dt className="text-sm font-medium text-slate-500">{spec.label}</dt>
                  <dd className="text-sm text-slate-800">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Palette className="h-5 w-5 text-brand-600" /> Artwork guidelines
            </h2>
            <ul className="mt-4 space-y-3">
              {artworkTips.map((tip) => (
                <li key={tip} className="flex gap-2.5 text-sm text-slate-600">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  {tip}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">
              <Clock className="h-4 w-4 shrink-0" />
              Need it faster? Rush options are available at configuration.
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-white py-12 lg:py-16">
        <div className="container-page">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                You might also like
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Popular products that pair well with {product.name.toLowerCase()}.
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
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck } from "lucide-react";
import { Configurator } from "@/components/public/configurator";
import { findPublicProduct } from "@/lib/product-catalogue";
import { Eyebrow } from "@/components/ui/section";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await findPublicProduct(slug);
  return {
    title: product ? `Configure ${product.name}` : "Configure product",
  };
}

export default async function ConfigurePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await findPublicProduct(slug);
  if (!product) notFound();

  return (
    <div className="bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <nav className="container-page flex items-center gap-1.5 py-3 text-xs text-slate-500">
          <Link href="/products" className="hover:text-slate-900">Products</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/products/${product.slug}`} className="hover:text-slate-900">
            {product.name}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="font-medium text-slate-700">Configure</span>
        </nav>
      </div>

      <section className="container-page py-8 lg:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow>Configure &amp; price</Eyebrow>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
              {product.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Choose your specifications below — pricing updates instantly with
              volume discounts applied automatically.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Free proof &amp; reprint guarantee
          </div>
        </div>

        <div className="mt-7">
          <Configurator product={product} />
        </div>
      </section>
    </div>
  );
}

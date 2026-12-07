import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { CatalogueBrowser } from "@/components/public/catalogue-browser";
import { Eyebrow } from "@/components/ui/section";

export const metadata: Metadata = {
  title: "Product Catalogue",
  description:
    "Browse active labels and stickers, race and event numbers, MTB boards, stamps, trophies and laser-cut products.",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="bg-slate-50">
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-white to-brand-50/40">
        <div className="absolute inset-0 bg-grid opacity-40" />
        <div className="container-page relative py-12 lg:py-16">
          <Eyebrow>
            <Sparkles className="h-3.5 w-3.5" /> Product catalogue
          </Eyebrow>
          <h1 className="mt-4 max-w-3xl text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">
            Print products, fully under your control
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
            Every product is customisable — choose your size, stock, finish and
            quantity, upload artwork and see the price update live before you
            order.
          </p>
        </div>
      </section>

      <section className="container-page py-10 lg:py-14">
        <CatalogueBrowser
          key={params.category ?? "all"}
          initialCategory={params.category}
        />
      </section>
    </div>
  );
}

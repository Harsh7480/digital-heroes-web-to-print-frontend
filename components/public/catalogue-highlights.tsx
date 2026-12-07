"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { ProductCard } from "@/components/public/product-card";
import { ProductIcon } from "@/components/ui/product-icon";
import { buttonClasses } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section";
import { Reveal } from "@/components/ui/reveal";
import { categoryMeta } from "@/lib/category-meta";
import { loadPublicProducts } from "@/lib/product-catalogue";
import type { Product } from "@/lib/types";

export function CatalogueHighlights() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    loadPublicProducts()
      .then((result) => {
        if (active) setProducts(result);
      })
      .catch((error: unknown) => {
        if (active) {
          setProducts([]);
          setLoadError(
            error instanceof Error
              ? error.message
              : "The product catalogue could not be loaded."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  const featured = products.filter((product) => product.featured).slice(0, 4);
  const trending = products.filter((product) => product.trending).slice(0, 4);

  function retry() {
    setLoadError(null);
    setLoading(true);
    setAttempt((current) => current + 1);
  }

  return (
    <>
      <section className="container-page py-16 lg:py-20">
        <SectionHeading
          title="Explore our product divisions"
          description="Browse six specialist print divisions, backed by active products in our catalogue."
          action={
            <Link
              href="/products"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              All products <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
        {loadError ? (
          <div
            role="alert"
            className="mt-5 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={retry}
              className="self-start font-semibold underline underline-offset-2 sm:self-auto"
            >
              Try again
            </button>
          </div>
        ) : null}
        <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categoryMeta.map((category, index) => {
            const count = products.filter(
              (product) => product.category === category.name
            ).length;
            return (
              <Reveal key={category.name} delay={index * 0.03}>
                <Link
                  href={`/products?category=${encodeURIComponent(category.name)}`}
                  className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-soft"
                >
                  <span
                    className="grid h-11 w-11 place-items-center rounded-xl text-white shadow-sm"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${category.from}, ${category.to})`,
                    }}
                  >
                    <ProductIcon name={category.icon} className="h-5 w-5" />
                  </span>
                  <span className="mt-3 text-sm font-bold text-slate-900 group-hover:text-brand-700">
                    {category.name}
                  </span>
                  <span className="mt-0.5 text-xs leading-snug text-slate-500">
                    {category.blurb}
                  </span>
                  <span className="mt-3 text-xs font-semibold text-slate-500">
                    {loading ? "Loading products…" : `${count} active product${count === 1 ? "" : "s"}`}
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white py-16 lg:py-20">
        <div className="container-page">
          <SectionHeading
            title="Featured products"
            description="Products currently highlighted in the active catalogue."
            action={
              <Link
                href="/products"
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                View catalogue <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          {loading ? (
            <div className="mt-8 flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-8 text-sm text-slate-500">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Loading featured products…
            </div>
          ) : loadError ? null : featured.length ? (
            <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((product, index) => (
                <Reveal key={product.id} delay={index * 0.05}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="mt-8 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
              No active products are currently marked as featured.
            </p>
          )}
        </div>
      </section>

      {trending.length ? (
        <section className="container-page py-16 lg:py-20">
          <SectionHeading
            title="Trending products"
            description="Active products currently marked as trending in the catalogue."
            action={
              <Link
                href="/products"
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                See all <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {trending.map((product, index) => (
              <Reveal key={product.id} delay={index * 0.05}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

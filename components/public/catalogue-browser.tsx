"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownUp, LoaderCircle, Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "./product-card";
import { ProductIcon } from "@/components/ui/product-icon";
import { loadPublicProducts } from "@/lib/product-catalogue";
import type { Product } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";

const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
  { value: "name", label: "A–Z" },
] as const;

type SortValue = (typeof sortOptions)[number]["value"];

export function CatalogueBrowser({ initialCategory }: { initialCategory?: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [category, setCategory] = useState(
    initialCategory || "All"
  );
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortValue>("featured");
  const [maxPrice, setMaxPrice] = useState(500);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      setLoading(true);
      setLoadError(null);
      try {
        const result = await loadPublicProducts();
        if (active) setProducts(result);
      } catch (error: unknown) {
        if (active) {
          setProducts([]);
          setLoadError(error instanceof Error ? error.message : "The product catalogue could not be loaded.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProducts();
    return () => {
      active = false;
    };
  }, []);

  const allCategories = useMemo(
    () => ["All", ...Array.from(new Set(products.map((product) => product.category))).sort()],
    [products]
  );

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    let list = products.filter((product) => {
      if (category !== "All" && product.category !== category) return false;
      if (product.basePrice > maxPrice) return false;
      if (!normalized) return true;
      return (
        product.name.toLowerCase().includes(normalized) ||
        product.tagline.toLowerCase().includes(normalized) ||
        product.category.toLowerCase().includes(normalized) ||
        product.tags.some((tag) => tag.includes(normalized))
      );
    });

    list = [...list];
    switch (sort) {
      case "price-asc":
        list.sort((a, b) => a.basePrice - b.basePrice);
        break;
      case "price-desc":
        list.sort((a, b) => b.basePrice - a.basePrice);
        break;
      case "rating":
        list.sort((a, b) => b.rating - a.rating);
        break;
      case "name":
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }
    return list;
  }, [category, query, sort, maxPrice, products]);

  const hasFilters = category !== "All" || query !== "" || maxPrice < 500;

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <SlidersHorizontal className="h-4 w-4 text-brand-600" /> Filters
            </h2>
            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setCategory("All");
                  setQuery("");
                  setMaxPrice(500);
                }}
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Reset
              </button>
            ) : null}
          </div>

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Category
            </p>
            <div className="flex flex-col gap-0.5">
              {allCategories.map((item) => {
                const count =
                  item === "All"
                    ? products.length
                    : products.filter((product) => product.category === item).length;
                const active = category === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCategory(item)}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition",
                      active
                        ? "bg-brand-50 font-semibold text-brand-700"
                        : "text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <span>{item}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-[11px]",
                        active ? "bg-brand-100 text-brand-700" : "bg-slate-100 text-slate-500"
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Max unit price
              </p>
              <span className="text-xs font-bold text-slate-900">{formatCurrency(maxPrice)}</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={500}
              step={10}
              value={maxPrice}
              onChange={(event) => setMaxPrice(Number(event.target.value))}
              className="mt-3 w-full accent-brand-600"
            />
          </div>

          <div className="mt-5 rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 p-4 text-white">
            <p className="text-sm font-bold">Need a custom spec?</p>
            <p className="mt-1 text-xs text-brand-100">
              We print bespoke sizes, stocks and finishes on request.
            </p>
            <a
              href="/#contact"
              className="mt-3 inline-block rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
            >
              Talk to a specialist →
            </a>
          </div>
        </div>
      </aside>

      <div>
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search products, e.g. business cards, stickers…"
              className="h-10 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-9 text-sm text-slate-900 ring-1 ring-inset ring-slate-200 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-brand-500"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          <div className="relative">
            <ArrowDownUp className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortValue)}
              aria-label="Sort products"
              className="h-10 w-full appearance-none rounded-xl border-0 bg-slate-50 pl-9 pr-8 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500 sm:w-52"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-600">
            <span className="font-bold text-slate-900">{results.length}</span>{" "}
            product{results.length === 1 ? "" : "s"}
            {category !== "All" ? (
              <>
                {" "}
                in <span className="font-semibold text-slate-900">{category}</span>
              </>
            ) : null}
          </p>
          {category !== "All" ? (
            <button
              type="button"
              onClick={() => setCategory("All")}
              className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-200"
            >
              {category}
              <X className="h-3 w-3" />
            </button>
          ) : null}
        </div>

        {loading ? (
          <div className="mt-8 flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white p-12 text-sm text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Loading products…
          </div>
        ) : loadError ? (
          <div role="alert" className="mt-8 rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center text-sm text-rose-800">
            {loadError}
          </div>
        ) : results.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-slate-100">
              <Search className="h-6 w-6 text-slate-400" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">No products found</h3>
            <p className="mt-1 text-sm text-slate-500">
              Try a different search term or reset your filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("All");
                setMaxPrice(500);
              }}
              className="mt-4 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
          {allCategories.slice(1, 7).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setCategory(name)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-brand-300 hover:text-brand-700"
            >
              <ProductIcon name={products.find((product) => product.category === name)?.icon || "Package"} className="h-3.5 w-3.5" />
              {name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

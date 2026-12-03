"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Heart, Sparkles, X } from "lucide-react";
import { galleryItems } from "@/lib/data";
import { getCategoryMeta } from "@/lib/category-meta";
import { ProductIcon } from "@/components/ui/product-icon";
import { buttonClasses } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { GalleryItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const filters = ["All", ...Array.from(new Set(galleryItems.map((item) => item.category)))];

export function GalleryGrid() {
  const [filter, setFilter] = useState("All");
  const [active, setActive] = useState<GalleryItem | null>(null);
  const [likes, setLikes] = useState<Record<string, boolean>>({});

  const items = useMemo(
    () =>
      filter === "All"
        ? galleryItems
        : galleryItems.filter((item) => item.category === filter),
    [filter]
  );

  const toggleLike = (id: string) =>
    setLikes((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm font-medium transition",
              filter === item
                ? "bg-brand-600 text-white shadow-sm"
                : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50"
            )}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="mt-6 columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
        {items.map((item, index) => {
          const meta = getCategoryMeta(item.category);
          const liked = likes[item.id];
          const aspect =
            index % 3 === 0
              ? "aspect-[4/5]"
              : index % 3 === 1
                ? "aspect-square"
                : "aspect-[5/6]";
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActive(item)}
              className="group relative block w-full break-inside-avoid overflow-hidden rounded-2xl text-left shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-soft"
            >
              <div
                className={cn("relative w-full", aspect)}
                style={{
                  backgroundImage: `linear-gradient(135deg, ${item.from}, ${item.to})`,
                }}
              >
                <div className="absolute inset-0 bg-dots opacity-20" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <ProductIcon
                  name={meta.icon}
                  className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 text-white/25"
                />
                <div className="absolute left-3 top-3 flex items-center gap-1.5">
                  <Badge tone="slate" className="bg-white/90">
                    {item.category}
                  </Badge>
                </div>
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="text-lg font-bold leading-tight text-white">
                    {item.title}
                  </p>
                  <p className="text-xs text-white/70">by {item.author}</p>
                </div>
              </div>
              <div className="flex items-center justify-between bg-white px-4 py-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {item.tags.slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
                <span
                  onClick={(event) => {
                    event.stopPropagation();
                    toggleLike(item.id);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1 text-xs font-semibold",
                    liked ? "text-rose-500" : "text-slate-500"
                  )}
                >
                  <Heart className={cn("h-3.5 w-3.5", liked && "fill-rose-500")} />
                  {item.likes + (liked ? 1 : 0)}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {active ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
            onClick={() => setActive(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(event) => event.stopPropagation()}
              className="relative w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setActive(null)}
                className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-slate-600 shadow-sm hover:bg-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="grid md:grid-cols-2">
                <div
                  className="relative aspect-square"
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${active.from}, ${active.to})`,
                  }}
                >
                  <div className="absolute inset-0 bg-dots opacity-20" />
                  <div className="absolute inset-0 flex flex-col justify-between p-6">
                    <div className="flex items-center justify-between">
                      <Badge tone="slate" className="bg-white/90">
                        {active.category}
                      </Badge>
                      <Sparkles className="h-5 w-5 text-white/70" />
                    </div>
                    <div>
                      <p className="text-2xl font-black leading-tight text-white drop-shadow">
                        {active.title}
                      </p>
                      <p className="mt-1 text-sm text-white/80">by {active.author}</p>
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                    Featured design
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-slate-900">
                    {active.title}
                  </h3>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    {active.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-slate-600">
                    Love this look? Start from this style in the design studio and
                    make it yours — swap the colours, fonts and copy, then order
                    print-ready.
                  </p>
                  <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                    <button
                      type="button"
                      onClick={() => toggleLike(active.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 text-sm font-semibold",
                        likes[active.id] ? "text-rose-500" : "text-slate-600"
                      )}
                    >
                      <Heart
                        className={cn(
                          "h-4 w-4",
                          likes[active.id] && "fill-rose-500"
                        )}
                      />
                      {active.likes + (likes[active.id] ? 1 : 0)} likes
                    </button>
                    <span className="text-xs text-slate-400">
                      {getCategoryMeta(active.category).blurb}
                    </span>
                  </div>
                  <div className="mt-5 flex flex-col gap-2">
                    <Link
                      href="/design-studio"
                      className={buttonClasses({ size: "md" })}
                    >
                      Customise this design <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href={`/products?category=${encodeURIComponent(active.category)}`}
                      className={buttonClasses({ variant: "outline", size: "md" })}
                    >
                      Shop {active.category}
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

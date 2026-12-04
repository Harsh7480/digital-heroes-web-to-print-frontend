"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Heart, Sparkles, X } from "lucide-react";
import { galleryItems } from "@/lib/data";
import { getCategoryMeta } from "@/lib/category-meta";
import { ProductIcon } from "@/components/ui/product-icon";
import { buttonClasses } from "@/components/ui/button";
import { TiltCard } from "@/components/ui/tilt-card";
import { Badge } from "@/components/ui/badge";
import type { GalleryItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const filters = ["All", ...Array.from(new Set(galleryItems.map((item) => item.category)))];

const gridVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.055, delayChildren: 0.05 },
  },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.45, ease: "easeOut" as const },
  },
  exit: { opacity: 0, scale: 0.97, transition: { duration: 0.18 } },
};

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {filters.map((item) => {
            const count =
              item === "All"
                ? galleryItems.length
                : galleryItems.filter((entry) => entry.category === item).length;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold transition",
                  filter === item
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                {item}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                    filter === item
                      ? "bg-white/15 text-white"
                      : "bg-slate-100 text-slate-500"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-sm text-slate-500">
          Showing <span className="font-bold text-slate-900">{items.length}</span>{" "}
          {items.length === 1 ? "design" : "designs"}
        </p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={filter}
          variants={gridVariants}
          initial="hidden"
          animate="show"
          exit="exit"
          className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {items.map((item) => {
            const meta = getCategoryMeta(item.category);
            const liked = likes[item.id];
            return (
              <motion.div key={item.id} variants={cardVariants} className="h-full">
                <TiltCard
                  onClick={() => setActive(item)}
                  label={`${item.title} by ${item.author}`}
                  className="h-full overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/80 transition-shadow duration-300 hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={`${item.title} by ${item.author}`}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.07]"
                      />
                    ) : (
                      <div
                        className="absolute inset-0"
                        style={{
                          backgroundImage: `linear-gradient(135deg, ${item.from}, ${item.to})`,
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-dots opacity-20" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-full" />
                    {item.image ? null : (
                      <ProductIcon
                        name={meta.icon}
                        className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 text-white/25"
                      />
                    )}
                    <div className="absolute left-3 top-3 flex items-center gap-1.5">
                      <Badge tone="slate" className="bg-white/90 backdrop-blur">
                        {item.category}
                      </Badge>
                    </div>
                    <span className="absolute right-3 top-3 grid h-9 w-9 translate-y-1 place-items-center rounded-full bg-white/90 text-slate-700 opacity-0 shadow-sm backdrop-blur transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                    <div className="absolute inset-x-0 bottom-0 translate-y-1 p-4 transition-transform duration-300 group-hover:translate-y-0">
                      <p className="text-lg font-bold leading-tight text-white">
                        {item.title}
                      </p>
                      <p className="text-xs text-white/70">by {item.author}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {item.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                    <motion.span
                      whileTap={{ scale: 0.82 }}
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleLike(item.id);
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 text-xs font-semibold transition-colors",
                        liked
                          ? "text-rose-500"
                          : "text-slate-500 hover:text-rose-500"
                      )}
                    >
                      <Heart
                        className={cn("h-3.5 w-3.5", liked && "fill-rose-500")}
                      />
                      {item.likes + (liked ? 1 : 0)}
                    </motion.span>
                  </div>
                </TiltCard>
              </motion.div>
            );
          })}
        </motion.div>
      </AnimatePresence>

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
              role="dialog"
              aria-modal="true"
              aria-label={`${active.title} design preview`}
              className="relative w-full max-w-4xl overflow-hidden rounded-[1.75rem] bg-white shadow-2xl ring-1 ring-white/20"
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
                <div className="relative aspect-square overflow-hidden">
                  {active.image ? (
                    <Image
                      src={active.image}
                      alt={`${active.title} by ${active.author}`}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                  ) : (
                    <div
                      className="absolute inset-0"
                      style={{
                        backgroundImage: `linear-gradient(135deg, ${active.from}, ${active.to})`,
                      }}
                    />
                  )}
                  <div className="absolute inset-0 bg-dots opacity-20" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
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
                <div className="flex flex-col p-6 sm:p-8 md:max-h-[90vh] md:overflow-y-auto">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">
                    Featured design
                  </span>
                  <h3 className="mt-2 text-2xl font-black tracking-tight text-slate-900">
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

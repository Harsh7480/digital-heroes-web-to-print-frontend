import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { GalleryGrid } from "@/components/public/gallery-grid";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "Explore print design inspiration from the Digital Heroes community — business cards, packaging, apparel and more.",
};

const galleryStats = [
  { value: "12k+", label: "Designs created" },
  { value: "4.9/5", label: "Average rating" },
  { value: "6", label: "Print categories" },
];

export default function GalleryPage() {
  return (
    <div className="bg-slate-50">
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-brand-50/70 via-white to-slate-50">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute -left-24 -top-16 h-72 w-72 rounded-full bg-brand-300/30 blur-3xl" />
        <div className="absolute -right-16 top-10 h-80 w-80 rounded-full bg-accent-300/25 blur-3xl" />
        <div className="container-page relative py-14 lg:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
            <div className="max-w-2xl">
              <h1 className="mt-5 text-4xl font-black leading-[1.05] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                Print inspiration,
                <br className="hidden sm:block" /> made{" "}
                <span className="text-gradient">real.</span>
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Explore standout projects from the Digital Heroes community. Open
                any piece to see the details, then customise it in the design
                studio.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/design-studio"
                  className={buttonClasses({ size: "lg" })}
                >
                  Start your own design <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/products"
                  className={buttonClasses({ variant: "outline", size: "lg" })}
                >
                  Browse products
                </Link>
              </div>

              <dl className="mt-9 grid max-w-md grid-cols-3 gap-4 border-t border-slate-200/70 pt-6">
                {galleryStats.map((stat) => (
                  <div key={stat.label}>
                    <dt className="text-2xl font-black tracking-tight text-slate-900">
                      {stat.value}
                    </dt>
                    <dd className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">
                      {stat.label}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
              <div
                className="absolute -inset-6 rounded-[2.75rem] bg-gradient-to-tr from-brand-300/30 via-accent-200/30 to-transparent blur-2xl"
                aria-hidden="true"
              />
              <div className="group relative overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/70 p-2 shadow-glow backdrop-blur-xl">
                <div className="relative aspect-[16/11] overflow-hidden rounded-[1.25rem]">
                  <Image
                    src="/images/img1.png"
                    alt="Business card and stationery print design"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-10 lg:py-14">
        <GalleryGrid />
      </section>
    </div>
  );
}

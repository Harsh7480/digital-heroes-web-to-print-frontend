import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GalleryGrid } from "@/components/public/gallery-grid";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "Browse approved Digital Heroes project examples when they are available.",
};

export default function GalleryPage() {
  return (
    <div className="bg-slate-50">
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-brand-50/70 via-white to-slate-50">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute -left-24 -top-16 h-72 w-72 rounded-full bg-brand-300/30 blur-3xl" />
        <div className="absolute -right-16 top-10 h-80 w-80 rounded-full bg-accent-300/25 blur-3xl" />
        <div className="container-page relative py-14 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="mt-5 text-4xl font-black leading-[1.05] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Project gallery
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              This gallery will show approved project examples when they are
              published. We do not display fabricated customer work.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/products"
                className={buttonClasses({ size: "lg" })}
              >
                Browse products <ArrowRight className="h-4 w-4" />
              </Link>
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

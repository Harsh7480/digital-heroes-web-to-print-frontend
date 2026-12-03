import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { GalleryGrid } from "@/components/public/gallery-grid";
import { buttonClasses } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/section";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "Explore print design inspiration from the Digital Heroes community — business cards, packaging, apparel and more.",
};

export default function GalleryPage() {
  return (
    <div className="bg-slate-50">
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-white to-brand-50/40">
        <div className="absolute inset-0 bg-grid opacity-40" />
        <div className="container-page relative flex flex-col gap-4 py-12 sm:flex-row sm:items-end sm:justify-between lg:py-16">
          <div>
            <Eyebrow>
              <Sparkles className="h-3.5 w-3.5" /> Community gallery
            </Eyebrow>
            <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">
              Print inspiration, made real
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
              Browse designs created by Digital Heroes customers. Tap any piece to
              inspect it — then make it yours in the design studio.
            </p>
          </div>
          <Link
            href="/design-studio"
            className={buttonClasses({ size: "lg", className: "self-start" })}
          >
            Start your own design
          </Link>
        </div>
      </section>

      <section className="container-page py-10 lg:py-14">
        <GalleryGrid />
      </section>
    </div>
  );
}

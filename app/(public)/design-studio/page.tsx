import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { DesignStudio } from "@/components/studio/design-studio";
import { Eyebrow } from "@/components/ui/section";

export const metadata: Metadata = {
  title: "Design Studio",
  description:
    "Design print-ready artwork in your browser with text, shapes, images, live pricing and print-safe guides.",
};

export default function DesignStudioPage() {
  return (
    <div className="bg-slate-50">
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page flex flex-col gap-3 py-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow>
              <Sparkles className="h-3.5 w-3.5" /> Fabric.js design studio
            </Eyebrow>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
              Design Studio
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
              Add text, shapes and images, keep everything inside the safe area,
              then export a print-ready PNG or add it straight to your cart.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            Autosave-ready editor
          </span>
        </div>
      </section>
      <section className="container-page py-6 lg:py-8">
        <DesignStudio />
      </section>
    </div>
  );
}

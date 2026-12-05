import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { DesignStudio } from "@/components/studio/design-studio";
import { Eyebrow } from "@/components/ui/section";

export const metadata: Metadata = {
  title: "Design Studio",
  description: "Create print-ready artwork using active products from the catalogue.",
};

export default async function ProductStudioPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;

  return (
    <div className="bg-slate-50">
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-8">
          <Eyebrow>
            <Sparkles className="h-3.5 w-3.5" /> Design Studio
          </Eyebrow>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
            Create a print design
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
            Choose an active catalogue product, build your artwork, and add it to your
            cart with a backend-calculated quote.
          </p>
        </div>
      </section>
      <section className="container-page py-6 lg:py-8">
        <DesignStudio initialSlug={productId} />
      </section>
    </div>
  );
}

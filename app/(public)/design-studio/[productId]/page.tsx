import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Sparkles } from "lucide-react";
import { DesignStudio } from "@/components/studio/design-studio";
import { getProduct } from "@/lib/data";
import { Eyebrow } from "@/components/ui/section";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ productId: string }>;
}): Promise<Metadata> {
  const { productId } = await params;
  const product = getProduct(productId);
  return {
    title: product ? `Design ${product.name}` : "Design Studio",
    description: product?.tagline,
  };
}

export default async function ProductStudioPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const product = getProduct(productId);
  if (!product) notFound();

  return (
    <div className="bg-slate-50">
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-8">
          <Eyebrow>
            <Sparkles className="h-3.5 w-3.5" /> Designing · {product.category}
          </Eyebrow>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
            Design your {product.name.toLowerCase()}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
            {product.tagline} — build your artwork, then add it to your cart with a
            single click.
          </p>
        </div>
      </section>
      <section className="container-page py-6 lg:py-8">
        <DesignStudio initialSlug={product.slug} />
      </section>
    </div>
  );
}

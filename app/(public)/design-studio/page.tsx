import type { Metadata } from "next";
import { DesignStudio } from "@/components/studio/design-studio";

export const metadata: Metadata = {
  title: "Design Studio",
  description:
    "Create and edit product-sized artwork in your browser, save it to your account, and export a preview.",
};

export default async function DesignStudioPage({
  searchParams,
}: {
  searchParams: Promise<{
    designId?: string;
    templateMode?: string;
    productId?: string;
    templateId?: string;
    templateName?: string;
  }>;
}) {
  const { designId, templateMode, productId, templateId, templateName } = await searchParams;
  const isTemplateMode = templateMode === "true" || Boolean(templateId);
  return (
    <div className="bg-slate-50">
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page flex flex-col gap-3 py-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
              {isTemplateMode ? "Template Studio" : "Design Studio"}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
              {isTemplateMode
                ? "Create or edit product-specific reusable artwork for customers."
                : "Add text, shapes and images, follow trim and safe-area guides, then save your design or attach it to an order."}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            {isTemplateMode ? "Admin-managed templates" : "Account-backed saves"}
          </span>
        </div>
      </section>
      <section className="container-page py-6 lg:py-8">
        <DesignStudio
          key={designId ?? templateId ?? `${templateMode ?? "new"}-${productId ?? ""}`}
          initialDesignId={designId}
          initialProductId={productId}
          initialTemplateId={templateId}
          initialTemplateName={templateName}
          templateMode={isTemplateMode}
        />
      </section>
    </div>
  );
}

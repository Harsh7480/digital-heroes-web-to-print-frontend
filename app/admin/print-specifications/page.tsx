"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, LoaderCircle, Ruler } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";

interface AdminProduct {
  id: string;
  name: string;
  active: boolean;
}

interface PrintSpecification {
  sizeLabel: string;
  widthMm: number;
  heightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  dpi: number;
  minImageDpi: number;
  trimShape: "rectangle" | "circle";
  cropMarks: boolean;
  adminConfirmed: boolean;
  confirmedAt?: string;
}

interface PrintSpecificationsResponse {
  productId: string;
  requiredSizeLabels: string[];
  missingSizeLabels: string[];
  needsAdminConfirmation: boolean;
  specifications: Record<string, PrintSpecification>;
}

interface SpecificationForm {
  widthMm: string;
  heightMm: string;
  bleedMm: string;
  safeMarginMm: string;
  dpi: string;
  minImageDpi: string;
  trimShape: "rectangle" | "circle";
  cropMarks: boolean;
}

const emptyForm: SpecificationForm = {
  widthMm: "",
  heightMm: "",
  bleedMm: "",
  safeMarginMm: "",
  dpi: "",
  minImageDpi: "",
  trimShape: "rectangle",
  cropMarks: false,
};

function formFromSpecification(specification?: PrintSpecification): SpecificationForm {
  if (!specification) return emptyForm;
  return {
    widthMm: String(specification.widthMm),
    heightMm: String(specification.heightMm),
    bleedMm: String(specification.bleedMm),
    safeMarginMm: String(specification.safeMarginMm),
    dpi: String(specification.dpi),
    minImageDpi: String(specification.minImageDpi),
    trimShape: specification.trimShape,
    cropMarks: specification.cropMarks,
  };
}

function specificationKey(sizeLabel: string) {
  return sizeLabel.trim().toLowerCase();
}

export default function AdminPrintSpecificationsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [productId, setProductId] = useState("");
  const [sizeLabel, setSizeLabel] = useState("");
  const [specifications, setSpecifications] = useState<PrintSpecificationsResponse | null>(null);
  const [form, setForm] = useState<SpecificationForm>(emptyForm);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingSpecifications, setLoadingSpecifications] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<AdminProduct[]>("/admin/products?limit=100")
      .then((result) => {
        if (!active) return;
        setProducts(result);
        setProductId(result[0]?.id ?? "");
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : "Products could not be loaded."
          );
        }
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!productId) {
      setSpecifications(null);
      setSizeLabel("");
      setForm(emptyForm);
      return;
    }

    let active = true;
    setLoadingSpecifications(true);
    setError(null);
    setNotice(null);
    apiRequest<PrintSpecificationsResponse>(
      `/admin/products/${encodeURIComponent(productId)}/print-specifications`
    )
      .then((result) => {
        if (!active) return;
        setSpecifications(result);
        const nextSizeLabel = result.requiredSizeLabels[0] ?? "default";
        setSizeLabel(nextSizeLabel);
        setForm(
          formFromSpecification(result.specifications[specificationKey(nextSizeLabel)])
        );
      })
      .catch((loadError: unknown) => {
        if (active) {
          setSpecifications(null);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Print specifications could not be loaded."
          );
        }
      })
      .finally(() => {
        if (active) setLoadingSpecifications(false);
      });

    return () => {
      active = false;
    };
  }, [productId]);

  const selectedProduct = products.find((product) => product.id === productId);
  const selectedSpecification = useMemo(
    () => specifications?.specifications[specificationKey(sizeLabel)],
    [specifications, sizeLabel]
  );

  const selectSize = (nextSizeLabel: string) => {
    setSizeLabel(nextSizeLabel);
    setForm(
      formFromSpecification(
        specifications?.specifications[specificationKey(nextSizeLabel)]
      )
    );
    setError(null);
    setNotice(null);
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!productId || !sizeLabel) {
      setError("Select a product and size before saving.");
      return;
    }

    const numericValues = [
      form.widthMm,
      form.heightMm,
      form.bleedMm,
      form.safeMarginMm,
      form.dpi,
      form.minImageDpi,
    ];
    if (numericValues.some((value) => value.trim() === "" || !Number.isFinite(Number(value)))) {
      setError("Enter every print specification using a valid number.");
      return;
    }
    if (form.trimShape === "circle" && Math.abs(Number(form.widthMm) - Number(form.heightMm)) > 0.1) {
      setError("Circular specifications must use equal width and height.");
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const result = await apiRequest<PrintSpecificationsResponse>(
        `/admin/products/${encodeURIComponent(productId)}/print-specifications`,
        {
          method: "PUT",
          body: {
            sizeLabel,
            widthMm: Number(form.widthMm),
            heightMm: Number(form.heightMm),
            bleedMm: Number(form.bleedMm),
            safeMarginMm: Number(form.safeMarginMm),
            dpi: Number(form.dpi),
            minImageDpi: Number(form.minImageDpi),
            trimShape: form.trimShape,
            cropMarks: form.cropMarks,
          },
        }
      );
      setSpecifications(result);
      setNotice(`${selectedProduct?.name ?? "Product"} · ${sizeLabel} specifications confirmed.`);
    } catch (saveError: unknown) {
      setError(
        saveError instanceof Error ? saveError.message : "Print specifications could not be saved."
      );
    } finally {
      setSaving(false);
    }
  };

  const updateForm = <K extends keyof SpecificationForm>(
    key: K,
    value: SpecificationForm[K]
  ) => setForm((current) => ({ ...current, [key]: value }));

  const inputClass =
    "mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Print specifications"
        description="Record verified physical dimensions and print requirements for production-file generation."
      />

      {error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      ) : null}

      <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <Ruler className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold text-slate-900">Confirmed product dimensions</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Enter values from an approved product or printer specification sheet. Estimated dimensions
              are not suitable for production output.
            </p>
          </div>
        </div>

        {loadingProducts ? (
          <p className="mt-6 flex items-center gap-2 text-sm text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Loading products…
          </p>
        ) : products.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">No products are available to configure.</p>
        ) : (
          <form className="mt-6 space-y-5" onSubmit={(event) => void save(event)}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Product
                <select
                  className={inputClass}
                  value={productId}
                  onChange={(event) => setProductId(event.target.value)}
                  required
                >
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}{product.active ? "" : " (hidden)"}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Size option
                <select
                  className={inputClass}
                  value={sizeLabel}
                  onChange={(event) => selectSize(event.target.value)}
                  disabled={loadingSpecifications || !specifications}
                >
                  {(specifications?.requiredSizeLabels ?? []).map((label) => (
                    <option key={label} value={label}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {loadingSpecifications ? (
              <p className="flex items-center gap-2 text-sm text-slate-500">
                <LoaderCircle className="h-4 w-4 animate-spin" /> Loading size requirements…
              </p>
            ) : specifications ? (
              <>
                <div
                  className={
                    selectedSpecification?.adminConfirmed
                      ? "flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800"
                      : "flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800"
                  }
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {selectedSpecification?.adminConfirmed
                    ? `Confirmed${selectedSpecification.confirmedAt ? ` on ${new Date(selectedSpecification.confirmedAt).toLocaleDateString()}` : ""}`
                    : "This size is not yet confirmed"}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Trim width (mm)
                    <input className={inputClass} type="number" min="1" max="2000" step="any" required value={form.widthMm} onChange={(event) => updateForm("widthMm", event.target.value)} />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Trim height (mm)
                    <input className={inputClass} type="number" min="1" max="2000" step="any" required value={form.heightMm} onChange={(event) => updateForm("heightMm", event.target.value)} />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Bleed (mm)
                    <input className={inputClass} type="number" min="0" max="50" step="any" required value={form.bleedMm} onChange={(event) => updateForm("bleedMm", event.target.value)} />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Safe margin (mm)
                    <input className={inputClass} type="number" min="0" max="500" step="any" required value={form.safeMarginMm} onChange={(event) => updateForm("safeMarginMm", event.target.value)} />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Output resolution (DPI)
                    <input className={inputClass} type="number" min="72" max="600" step="1" required value={form.dpi} onChange={(event) => updateForm("dpi", event.target.value)} />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Minimum image resolution (DPI)
                    <input className={inputClass} type="number" min="36" max="1200" step="1" required value={form.minImageDpi} onChange={(event) => updateForm("minImageDpi", event.target.value)} />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Trim shape
                    <select className={inputClass} value={form.trimShape} onChange={(event) => updateForm("trimShape", event.target.value as SpecificationForm["trimShape"])}>
                      <option value="rectangle">Rectangle</option>
                      <option value="circle">Circle</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-slate-700">
                    <input type="checkbox" checked={form.cropMarks} onChange={(event) => updateForm("cropMarks", event.target.checked)} />
                    Include crop marks
                  </label>
                </div>

                <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-5 text-slate-500">
                    Saving confirms these values for production use and records the administrator and timestamp.
                  </p>
                  <Button type="submit" disabled={saving || loadingSpecifications} className="shrink-0">
                    {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    {saving ? "Saving…" : "Confirm specifications"}
                  </Button>
                </div>
              </>
            ) : null}
          </form>
        )}
      </section>
    </div>
  );
}

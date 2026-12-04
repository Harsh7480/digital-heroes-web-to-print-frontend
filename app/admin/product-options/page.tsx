"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Check,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { apiRequest } from "@/lib/api";
import { formatNumber } from "@/lib/utils";

const groupTypes = [
  "size",
  "material",
  "finish",
  "turnaround",
  "orientation",
  "shape",
  "adhesive",
  "ink_color",
  "numbering",
  "mounting",
  "handle_type",
  "engraving",
  "ribbon",
  "thickness",
  "wood_type",
  "design",
] as const;

type GroupType = (typeof groupTypes)[number];

const groupLabels: Record<GroupType, string> = {
  size: "Size",
  material: "Material",
  finish: "Finish",
  turnaround: "Turnaround",
  orientation: "Orientation",
  shape: "Shape",
  adhesive: "Adhesive",
  ink_color: "Ink colour",
  numbering: "Numbering",
  mounting: "Mounting",
  handle_type: "Handle type",
  engraving: "Engraving",
  ribbon: "Ribbon",
  thickness: "Thickness",
  wood_type: "Wood type",
  design: "Design",
};

interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  category: string;
  active: boolean;
}

interface ProductOption {
  id: string;
  productId: string;
  groupType: GroupType;
  label: string;
  multiplier: number | string;
  priceAdd: number | string;
  sortOrder: number;
  active: boolean;
}

interface OptionForm {
  groupType: GroupType;
  label: string;
  multiplier: string;
  priceAdd: string;
  sortOrder: string;
  active: boolean;
}

const blankForm: OptionForm = {
  groupType: "size",
  label: "",
  multiplier: "1",
  priceAdd: "0",
  sortOrder: "0",
  active: true,
};

export default function ProductOptionsPage() {
  const [productSearch, setProductSearch] = useState("");
  const [productResults, setProductResults] = useState<AdminProduct[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<AdminProduct | null>(null);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [options, setOptions] = useState<ProductOption[]>([]);
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState<"all" | GroupType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductOption | null>(null);
  const [form, setForm] = useState<OptionForm>(blankForm);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingProducts(true);
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams({ limit: "20", archived: "false" });
      if (productSearch.trim()) params.set("search", productSearch.trim());
      try {
        const result = await apiRequest<AdminProduct[]>(`/admin/products?${params.toString()}`);
        if (active) setProductResults(result);
      } catch (loadError: unknown) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Products could not be loaded.");
      } finally {
        if (active) setLoadingProducts(false);
      }
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [productSearch]);

  useEffect(() => {
    if (!selectedProductId) {
      setOptions([]);
      setLoadingOptions(false);
      return;
    }

    let active = true;
    setLoadingOptions(true);
    setError(null);
    apiRequest<ProductOption[]>(`/admin/products/${encodeURIComponent(selectedProductId)}/options`)
      .then((result) => {
        if (active) setOptions(result);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setOptions([]);
          setError(loadError instanceof Error ? loadError.message : "Product options could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoadingOptions(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey, selectedProductId]);

  const visibleOptions = useMemo(() => {
    const term = query.trim().toLowerCase();
    return options.filter((option) => {
      if (groupFilter !== "all" && option.groupType !== groupFilter) return false;
      if (statusFilter === "active" && !option.active) return false;
      if (statusFilter === "inactive" && option.active) return false;
      return !term || option.label.toLowerCase().includes(term);
    });
  }, [groupFilter, options, query, statusFilter]);

  const refreshOptions = () => setRefreshKey((current) => current + 1);
  const productsForSelect =
    selectedProduct && !productResults.some((item) => item.id === selectedProduct.id)
      ? [selectedProduct, ...productResults]
      : productResults;
  const activeCount = options.filter((option) => option.active).length;
  const groupCount = new Set(options.map((option) => option.groupType)).size;

  const openNew = () => {
    setEditing(null);
    setForm(blankForm);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (option: ProductOption) => {
    setEditing(option);
    setForm({
      groupType: option.groupType,
      label: option.label,
      multiplier: String(Number(option.multiplier)),
      priceAdd: String(Number(option.priceAdd)),
      sortOrder: String(option.sortOrder),
      active: option.active,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const label = form.label.trim();
    const multiplier = Number(form.multiplier);
    const priceAdd = Number(form.priceAdd);
    const sortOrder = Number(form.sortOrder);
    if (!selectedProductId) {
      setFormError("Select a product first.");
      return;
    }
    if (!label || label.length > 120) {
      setFormError("Option label must contain 1 to 120 characters.");
      return;
    }
    if (!Number.isFinite(multiplier) || multiplier <= 0) {
      setFormError("Price multiplier must be greater than zero.");
      return;
    }
    if (!Number.isFinite(priceAdd) || priceAdd < 0) {
      setFormError("Price addition must be zero or greater.");
      return;
    }
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      setFormError("Sort order must be a non-negative whole number.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await apiRequest(
          `/admin/products/${encodeURIComponent(selectedProductId)}/options/${encodeURIComponent(editing.id)}`,
          {
            method: "PATCH",
            body: {
              groupType: form.groupType,
              label,
              multiplier,
              priceAdd,
              sortOrder,
              active: form.active,
            },
          }
        );
        setNotice(`${label} updated.`);
      } else {
        await apiRequest(`/admin/products/${encodeURIComponent(selectedProductId)}/options`, {
          method: "POST",
          body: {
            groupType: form.groupType,
            options: [{ label, multiplier, priceAdd, sortOrder }],
          },
        });
        setNotice(`${label} added.`);
      }
      setModalOpen(false);
      refreshOptions();
    } catch (saveError: unknown) {
      setFormError(saveError instanceof Error ? saveError.message : "Product option could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (option: ProductOption) => {
    setBusyId(option.id);
    setError(null);
    try {
      await apiRequest(
        `/admin/products/${encodeURIComponent(selectedProductId)}/options/${encodeURIComponent(option.id)}`,
        { method: "PATCH", body: { active: !option.active } }
      );
      setNotice(`${option.label} ${option.active ? "deactivated" : "activated"}.`);
      refreshOptions();
    } catch (updateError: unknown) {
      setError(updateError instanceof Error ? updateError.message : "Option status could not be updated.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (option: ProductOption) => {
    if (!window.confirm(`Delete “${option.label}” from ${selectedProduct?.name || "this product"}?`)) return;
    setBusyId(option.id);
    setError(null);
    try {
      await apiRequest(
        `/admin/products/${encodeURIComponent(selectedProductId)}/options/${encodeURIComponent(option.id)}`,
        { method: "DELETE" }
      );
      setNotice(`${option.label} deleted.`);
      refreshOptions();
    } catch (deleteError: unknown) {
      setError(deleteError instanceof Error ? deleteError.message : "Product option could not be deleted.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Product options"
        description="Configure the real size, material, finish, and other choices used by each product."
        action={<Button onClick={openNew} disabled={!selectedProductId}><Plus className="h-4 w-4" /> Add option</Button>}
      />

      {error ? (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
      ) : null}
      {notice ? <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}

      <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(0,1fr)_minmax(220px,1fr)]">
        <Field label="Find product" htmlFor="option-product-search">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input id="option-product-search" value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="Search catalogue…" className="pl-9" />
          </div>
        </Field>
        <Field label="Product" htmlFor="option-product">
          <Select
            id="option-product"
            value={selectedProductId}
            disabled={loadingProducts}
            onChange={(event) => {
              const nextId = event.target.value;
              setSelectedProductId(nextId);
              setSelectedProduct(productsForSelect.find((item) => item.id === nextId) ?? null);
            }}
          >
            <option value="">{loadingProducts ? "Loading products…" : "Select a product"}</option>
            {productsForSelect.map((product) => (
              <option key={product.id} value={product.id}>{product.name} · {product.category}</option>
            ))}
          </Select>
        </Field>
        {productSearch.trim() && productResults.length === 0 && !loadingProducts ? (
          <p className="text-xs text-slate-500 md:col-span-2">No products match this search.</p>
        ) : null}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Options" value={formatNumber(options.length)} icon={SlidersHorizontal} tone="brand" />
        <StatCard label="Active options" value={formatNumber(activeCount)} icon={Check} tone="emerald" />
        <StatCard label="Option types" value={formatNumber(groupCount)} icon={SlidersHorizontal} tone="violet" />
      </div>

      {selectedProductId ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search options…" className="h-9 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500" />
          </div>
          <Select aria-label="Filter by option type" value={groupFilter} onChange={(event) => setGroupFilter(event.target.value as typeof groupFilter)} className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm">
            <option value="all">All option types</option>
            {groupTypes.map((type) => <option key={type} value={type}>{groupLabels[type]}</option>)}
          </Select>
          <Select aria-label="Filter by option status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>
      ) : null}

      {loadingProducts ? (
        <div className="h-24 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading products" />
      ) : productResults.length === 0 && !selectedProduct ? (
        <EmptyState icon={SlidersHorizontal} title="No products found" description="Create a product first, or change the product search." />
      ) : !selectedProductId ? (
        <EmptyState icon={SlidersHorizontal} title="Select a product" description="Choose a product to view and manage its saved configuration options." />
      ) : loadingOptions ? (
        <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4" aria-label="Loading options">
          {Array.from({ length: 4 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100" />)}
        </div>
      ) : visibleOptions.length === 0 ? (
        <EmptyState icon={SlidersHorizontal} title={options.length ? "No options match" : "No options configured"} description={options.length ? "Try a different search or filter." : `Add the first option for ${selectedProduct?.name || "this product"}.`} action={options.length ? undefined : <Button onClick={openNew}><Plus className="h-4 w-4" /> Add option</Button>} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Option</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Price multiplier</th>
                  <th className="px-5 py-3 font-semibold">Price addition</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleOptions.map((option) => (
                  <tr key={option.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{option.label}</p>
                      <p className="text-xs text-slate-400">Sort order {option.sortOrder}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{groupLabels[option.groupType]}</td>
                    <td className="px-5 py-3 text-slate-600">{Number(option.multiplier).toLocaleString(undefined, { maximumFractionDigits: 4 })}×</td>
                    <td className="px-5 py-3 text-slate-600">₹{Number(option.priceAdd).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="px-5 py-3">
                      <button type="button" disabled={busyId === option.id} onClick={() => void toggleActive(option)} className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset disabled:opacity-50 ${option.active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-100 text-slate-600 ring-slate-200"}`}>
                        {option.active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" disabled={busyId === option.id} onClick={() => openEdit(option)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label={`Edit ${option.label}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" disabled={busyId === option.id} onClick={() => void remove(option)} className="grid h-8 w-8 place-items-center rounded-lg text-rose-500 hover:bg-rose-50 disabled:opacity-50" aria-label={`Delete ${option.label}`}>
                          {busyId === option.id ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            Option pricing values are validated and saved on the backend; order totals continue to be calculated by server pricing rules.
          </p>
        </div>
      )}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <button type="button" className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => !saving && setModalOpen(false)} aria-label="Close option form" />
          <form onSubmit={save} className="relative my-auto w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">{editing ? "Edit product option" : "New product option"}</h2>
              <button type="button" disabled={saving} onClick={() => setModalOpen(false)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">{selectedProduct?.name || "Selected product"}</p>
            {formError ? <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p> : null}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Option type" htmlFor="option-type">
                <Select id="option-type" value={form.groupType} onChange={(event) => setForm((current) => ({ ...current, groupType: event.target.value as GroupType }))}>
                  {groupTypes.map((type) => <option key={type} value={type}>{groupLabels[type]}</option>)}
                </Select>
              </Field>
              <Field label="Label" htmlFor="option-label">
                <Input id="option-label" required maxLength={120} value={form.label} onChange={(event) => setForm((current) => ({ ...current, label: event.target.value }))} placeholder="e.g. A4" />
              </Field>
              <Field label="Price multiplier" htmlFor="option-multiplier" hint="Must be greater than zero.">
                <Input id="option-multiplier" type="number" min="0.0001" step="0.0001" required value={form.multiplier} onChange={(event) => setForm((current) => ({ ...current, multiplier: event.target.value }))} />
              </Field>
              <Field label="Price addition (INR)" htmlFor="option-price-add">
                <Input id="option-price-add" type="number" min="0" step="0.01" required value={form.priceAdd} onChange={(event) => setForm((current) => ({ ...current, priceAdd: event.target.value }))} />
              </Field>
              <Field label="Sort order" htmlFor="option-sort">
                <Input id="option-sort" type="number" min="0" step="1" required value={form.sortOrder} onChange={(event) => setForm((current) => ({ ...current, sortOrder: event.target.value }))} />
              </Field>
              {editing ? (
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
                  <input type="checkbox" checked={form.active} onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))} className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
                  Active
                </label>
              ) : null}
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button type="button" variant="outline" disabled={saving} onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving || !selectedProductId}>
                {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {editing ? "Save changes" : "Add option"}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

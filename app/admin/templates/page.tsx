"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutTemplate, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { ProductThumb } from "@/components/public/product-thumb";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { apiRequest } from "@/lib/api";
import type {
  AdminDesignTemplate,
  DesignTemplateStatus,
} from "@/lib/types";
import { editTemplateStudioUrl, newTemplateStudioUrl } from "@/lib/template-workflow.js";
import { cn, formatDate, formatNumber } from "@/lib/utils";

interface TemplateProduct {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  from?: string;
  to?: string;
  active: boolean;
}

interface TemplateForm {
  name: string;
  productId: string;
  status: DesignTemplateStatus;
}

const blankForm: TemplateForm = {
  name: "",
  productId: "",
  status: "draft",
};

function statusLabel(status: DesignTemplateStatus): string {
  return status === "published" ? "Published" : "Draft";
}

export default function TemplatesPage() {
  const router = useRouter();
  const [list, setList] = useState<AdminDesignTemplate[]>([]);
  const [products, setProducts] = useState<TemplateProduct[]>([]);
  const [query, setQuery] = useState("");
  const [productFilter, setProductFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminDesignTemplate | null>(null);
  const [form, setForm] = useState<TemplateForm>(blankForm);
  const [saving, setSaving] = useState(false);
  const [busyTemplateId, setBusyTemplateId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [templates, productRows] = await Promise.all([
        apiRequest<AdminDesignTemplate[]>("/admin/templates"),
        apiRequest<TemplateProduct[]>("/admin/products?limit=100&archived=false"),
      ]);
      setList(templates);
      setProducts(productRows.filter((product) => product.active));
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Could not load template management data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return list.filter((template) => {
      if (productFilter !== "all" && template.productId !== productFilter) return false;
      if (!term) return true;
      return (
        template.name.toLowerCase().includes(term) ||
        template.productName.toLowerCase().includes(term)
      );
    });
  }, [list, query, productFilter]);

  const openNew = () => {
    setEditing(null);
    setForm({ ...blankForm, productId: products[0]?.id ?? "" });
    setActionError(null);
    setModalOpen(true);
  };

  const openEdit = (template: AdminDesignTemplate) => {
    setEditing(template);
    setForm({
      name: template.name,
      productId: template.productId,
      status: template.status ?? "draft",
    });
    setActionError(null);
    setModalOpen(true);
  };

  const save = async () => {
    const name = form.name.trim();
    if (!name) return;
    setSaving(true);
    setActionError(null);
    try {
      if (editing) {
        await apiRequest<AdminDesignTemplate>(`/admin/templates/${editing.id}`, {
          method: "PATCH",
          body: { name, status: form.status },
        });
        setModalOpen(false);
        setNotice(`${name} updated.`);
        await loadData();
      } else {
        if (!form.productId) {
          setActionError("Select an active product before building a template.");
          return;
        }
        setModalOpen(false);
        router.push(newTemplateStudioUrl({ productId: form.productId, name }));
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not save this template.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (template: AdminDesignTemplate) => {
    const status = template.status === "published" ? "draft" : "published";
    setBusyTemplateId(template.id);
    setActionError(null);
    try {
      await apiRequest<AdminDesignTemplate>(`/admin/templates/${template.id}`, {
        method: "PATCH",
        body: { status },
      });
      setNotice(`${template.name} ${status === "published" ? "published" : "unpublished"}.`);
      await loadData();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update template status.");
    } finally {
      setBusyTemplateId(null);
    }
  };

  const remove = async (template: AdminDesignTemplate) => {
    if (!window.confirm(`Delete "${template.name}"? Existing customer designs will be kept.`)) {
      return;
    }
    setBusyTemplateId(template.id);
    setActionError(null);
    try {
      await apiRequest(`/admin/templates/${template.id}`, { method: "DELETE" });
      setNotice(`${template.name} deleted.`);
      await loadData();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not delete this template.");
    } finally {
      setBusyTemplateId(null);
    }
  };

  const totalUses = list.reduce((sum, template) => sum + (template.uses ?? 0), 0);
  const publishedCount = list.filter((template) => template.status === "published").length;
  const productById = new Map(products.map((product) => [product.id, product]));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Design templates"
        description="Build reusable artwork in Design Studio, then publish it for compatible products."
        action={
          <Button onClick={openNew} disabled={products.length === 0}>
            <Plus className="h-4 w-4" /> Create template
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Templates" value={String(list.length)} icon={LayoutTemplate} tone="brand" />
        <StatCard label="Published" value={String(publishedCount)} icon={LayoutTemplate} tone="emerald" />
        <StatCard label="Customer uses" value={formatNumber(totalUses)} icon={LayoutTemplate} tone="violet" />
      </div>

      {notice ? (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}
      {actionError ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {actionError}
        </div>
      ) : null}

      {loading ? (
        <p role="status" className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          Loading templates…
        </p>
      ) : null}
      {loadError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <span>Could not load template management data: {loadError}</span>
          <Button variant="outline" size="sm" onClick={() => void loadData()}>
            Retry
          </Button>
        </div>
      ) : null}

      {!loading && !loadError ? (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search templates…"
                className="h-9 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <select
              value={productFilter}
              onChange={(event) => setProductFilter(event.target.value)}
              aria-label="Filter templates by product"
              className="h-9 rounded-xl border-0 bg-slate-50 px-3 text-sm ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">All products</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>{product.name}</option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((template) => {
              const product = productById.get(template.productId);
              const status = template.status ?? "draft";
              return (
                <article key={template.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="relative">
                    <ProductThumb
                      icon={product?.icon ?? "image"}
                      from={product?.from ?? "#4f46e5"}
                      to={product?.to ?? "#7c3aed"}
                      className="h-32"
                      iconClassName="h-1/2 w-1/2"
                    />
                    <span
                      className={cn(
                        "absolute left-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide backdrop-blur",
                        status === "published"
                          ? "bg-white/90 text-emerald-700"
                          : "bg-white/90 text-slate-500"
                      )}
                    >
                      {statusLabel(status)}
                    </span>
                    <div className="absolute right-2 top-2 flex gap-1">
                      <button
                        type="button"
                        onClick={() => router.push(editTemplateStudioUrl(template.id))}
                        className="grid h-8 w-8 place-items-center rounded-lg bg-white/90 text-slate-700 shadow hover:bg-white"
                        aria-label={`Edit artwork for ${template.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(template)}
                        className="grid h-8 w-8 place-items-center rounded-lg bg-white/90 text-slate-700 shadow hover:bg-white"
                        aria-label={`Edit details for ${template.name}`}
                      >
                        <LayoutTemplate className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(template)}
                        disabled={busyTemplateId === template.id}
                        className="grid h-8 w-8 place-items-center rounded-lg bg-white/90 text-rose-600 shadow hover:bg-white disabled:opacity-50"
                        aria-label={`Delete ${template.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="truncate text-sm font-bold text-slate-900">{template.name}</p>
                    <p className="truncate text-xs text-slate-500">{template.productName}</p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                      <span>{formatNumber(template.uses ?? 0)} uses</span>
                      <span>Updated {formatDate(template.updatedAt)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleStatus(template)}
                      disabled={busyTemplateId === template.id}
                      className={cn(
                        "mt-3 w-full rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition disabled:opacity-50",
                        status === "published"
                          ? "text-slate-600 ring-slate-200 hover:bg-slate-50"
                          : "text-emerald-700 ring-emerald-200 hover:bg-emerald-50"
                      )}
                    >
                      {status === "published" ? "Unpublish template" : "Publish template"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              {list.length === 0 ? "No templates have been created yet." : "No templates match your search."}
            </div>
          ) : null}
        </>
      ) : null}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setModalOpen(false)} aria-hidden />
          <div role="dialog" aria-modal="true" aria-labelledby="template-form-title" className="relative w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 id="template-form-title" className="text-base font-bold text-slate-900">
                {editing ? "Edit template details" : "Build a reusable template"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid gap-4">
              <Field label="Template name" htmlFor="template-name">
                <Input
                  id="template-name"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="e.g. Minimal Monogram Cards"
                />
              </Field>
              {editing ? (
                <Field label="Availability" htmlFor="template-status">
                  <Select
                    id="template-status"
                    value={form.status}
                    onChange={(event) => setForm({ ...form, status: event.target.value as DesignTemplateStatus })}
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </Select>
                </Field>
              ) : (
                <Field label="Compatible product" htmlFor="template-product">
                  <Select
                    id="template-product"
                    value={form.productId}
                    onChange={(event) => setForm({ ...form, productId: event.target.value })}
                  >
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>{product.name}</option>
                    ))}
                  </Select>
                </Field>
              )}
            </div>
            {actionError ? <p role="alert" className="mt-3 text-sm text-rose-700">{actionError}</p> : null}
            {!editing ? (
              <p className="mt-3 text-xs text-slate-500">
                The next step opens Design Studio. Templates are bound to this product; private image uploads are not shared.
              </p>
            ) : null}
            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
              <Button onClick={() => void save()} disabled={saving || !form.name.trim() || (!editing && !form.productId)}>
                {saving ? "Saving…" : editing ? "Save changes" : "Build artwork"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

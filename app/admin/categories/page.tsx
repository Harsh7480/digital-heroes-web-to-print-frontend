"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { CheckCircle2, LoaderCircle, Pencil, Plus, Search, Tags, Trash2, X } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { apiRequest } from "@/lib/api";
import { formatNumber } from "@/lib/utils";

interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  active: boolean;
  productCount: number;
}

interface CategoryForm {
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: string;
  active: boolean;
}

const blankForm: CategoryForm = {
  name: "",
  slug: "",
  description: "",
  icon: "",
  sortOrder: "0",
  active: true,
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [form, setForm] = useState<CategoryForm>(blankForm);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<AdminCategory[]>("/admin/categories")
      .then((result) => {
        if (active) setCategories(result);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Categories could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return categories.filter((category) => {
      if (statusFilter === "active" && !category.active) return false;
      if (statusFilter === "inactive" && category.active) return false;
      return !term || `${category.name} ${category.slug} ${category.description || ""}`.toLowerCase().includes(term);
    });
  }, [categories, query, statusFilter]);

  const refresh = () => setRefreshKey((current) => current + 1);

  const openNew = () => {
    setEditing(null);
    setForm(blankForm);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (category: AdminCategory) => {
    setEditing(category);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description || "",
      icon: category.icon || "",
      sortOrder: String(category.sortOrder),
      active: category.active,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    const sortOrder = Number(form.sortOrder);
    if (name.length < 2) {
      setFormError("Category name must contain at least 2 characters.");
      return;
    }
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      setFormError("Sort order must be a non-negative whole number.");
      return;
    }

    const body = {
      name,
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      description: form.description.trim() || null,
      icon: form.icon.trim() || null,
      sortOrder,
      active: form.active,
    };

    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await apiRequest(`/admin/categories/${encodeURIComponent(editing.id)}`, {
          method: "PATCH",
          body,
        });
        setNotice(`${name} updated.`);
      } else {
        await apiRequest("/admin/categories", { method: "POST", body });
        setNotice(`${name} created.`);
      }
      setModalOpen(false);
      refresh();
    } catch (saveError: unknown) {
      setFormError(saveError instanceof Error ? saveError.message : "Category could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (category: AdminCategory) => {
    setBusyId(category.id);
    setError(null);
    try {
      await apiRequest(`/admin/categories/${encodeURIComponent(category.id)}`, {
        method: "PATCH",
        body: { active: !category.active },
      });
      setNotice(`${category.name} ${category.active ? "deactivated" : "activated"}.`);
      refresh();
    } catch (updateError: unknown) {
      setError(updateError instanceof Error ? updateError.message : "Category status could not be updated.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (category: AdminCategory) => {
    if (category.productCount > 0) {
      setError("Categories assigned to products cannot be deleted. Deactivate the category instead.");
      return;
    }
    if (!window.confirm(`Delete category “${category.name}”? This cannot be undone.`)) return;
    setBusyId(category.id);
    setError(null);
    try {
      await apiRequest(`/admin/categories/${encodeURIComponent(category.id)}`, { method: "DELETE" });
      setNotice(`${category.name} deleted.`);
      refresh();
    } catch (deleteError: unknown) {
      setError(deleteError instanceof Error ? deleteError.message : "Category could not be deleted.");
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = categories.filter((category) => category.active).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Categories"
        description="Manage product categories. Categories in use can be deactivated but cannot be deleted."
        action={<Button onClick={openNew}><Plus className="h-4 w-4" /> New category</Button>}
      />

      {error ? (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={() => setError(null)}>Dismiss</Button>
        </div>
      ) : null}
      {notice ? <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Categories" value={formatNumber(categories.length)} icon={Tags} tone="brand" />
        <StatCard label="Active" value={formatNumber(activeCount)} icon={CheckCircle2} tone="emerald" />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search categories…"
            className="h-9 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <Select
          aria-label="Filter by category status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
          className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="all">All categories</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4" aria-label="Loading categories">
          {Array.from({ length: 4 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100" />)}
        </div>
      ) : error && categories.length === 0 ? (
        <EmptyState icon={Tags} title="Categories could not be loaded" description="Check the connection and try again." action={<Button onClick={refresh}>Retry</Button>} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Tags} title={categories.length ? "No categories match" : "No categories yet"} description={categories.length ? "Try a different search or status filter." : "Create a category to organize products."} action={!categories.length ? <Button onClick={openNew}><Plus className="h-4 w-4" /> New category</Button> : undefined} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Slug</th>
                  <th className="px-5 py-3 font-semibold">Products</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((category) => (
                  <tr key={category.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{category.name}</p>
                      {category.description ? <p className="mt-0.5 max-w-sm truncate text-xs text-slate-500">{category.description}</p> : null}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-600">{category.slug}</td>
                    <td className="px-5 py-3 text-slate-600">{formatNumber(category.productCount)}</td>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        disabled={busyId === category.id}
                        onClick={() => void toggleActive(category)}
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset disabled:opacity-50 ${category.active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-100 text-slate-600 ring-slate-200"}`}
                      >
                        {category.active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" disabled={busyId === category.id} onClick={() => openEdit(category)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label={`Edit ${category.name}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === category.id || category.productCount > 0}
                          onClick={() => void remove(category)}
                          title={category.productCount > 0 ? "Category is assigned to products; deactivate it instead" : "Delete category"}
                          className="grid h-8 w-8 place-items-center rounded-lg text-rose-500 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Delete ${category.name}`}
                        >
                          {busyId === category.id ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            Product associations include archived products and prevent unsafe category deletion.
          </p>
        </div>
      )}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <button type="button" className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => !saving && setModalOpen(false)} aria-label="Close category form" />
          <form onSubmit={save} className="relative my-auto w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">{editing ? "Edit category" : "New category"}</h2>
              <button type="button" disabled={saving} onClick={() => setModalOpen(false)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            {formError ? <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p> : null}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor="category-name">
                <Input id="category-name" required minLength={2} maxLength={120} value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
              </Field>
              <Field label="URL slug" htmlFor="category-slug" optional hint={editing ? "Changing this changes the public category URL." : "Leave blank to generate from the name."}>
                <Input id="category-slug" maxLength={140} value={form.slug} onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))} />
              </Field>
              <Field label="Sort order" htmlFor="category-sort">
                <Input id="category-sort" type="number" min="0" step="1" required value={form.sortOrder} onChange={(event) => setForm((current) => ({ ...current, sortOrder: event.target.value }))} />
              </Field>
              <Field label="Icon name" htmlFor="category-icon" optional>
                <Input id="category-icon" maxLength={80} value={form.icon} onChange={(event) => setForm((current) => ({ ...current, icon: event.target.value }))} />
              </Field>
              <Field label="Description" htmlFor="category-description" optional className="sm:col-span-2">
                <textarea id="category-description" maxLength={1000} rows={3} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
              </Field>
              <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
                <input type="checkbox" checked={form.active} onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))} className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
                Category is active
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button type="button" variant="outline" disabled={saving} onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {editing ? "Save changes" : "Create category"}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { LayoutTemplate, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { ProductThumb } from "@/components/public/product-thumb";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { categories, templates as seedTemplates } from "@/lib/data";
import type { Category, Template } from "@/lib/types";
import { cn, formatDate, formatNumber } from "@/lib/utils";

const palettes = [
  ["#4f46e5", "#7c3aed"],
  ["#0ea5e9", "#2563eb"],
  ["#059669", "#0d9488"],
  ["#e11d48", "#7c3aed"],
  ["#f59e0b", "#ea580c"],
  ["#0f766e", "#134e4a"],
];

interface TemplateForm {
  name: string;
  category: Category;
  product: string;
  status: Template["status"];
}

const blankForm: TemplateForm = {
  name: "",
  category: "Business Cards",
  product: "",
  status: "Live",
};

export default function TemplatesPage() {
  const [list, setList] = useState<Template[]>(seedTemplates);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Template | null>(null);
  const [form, setForm] = useState<TemplateForm>(blankForm);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return list.filter((template) => {
      if (category !== "All" && template.category !== category) return false;
      if (!term) return true;
      return (
        template.name.toLowerCase().includes(term) ||
        template.product.toLowerCase().includes(term)
      );
    });
  }, [list, query, category]);

  const openNew = () => {
    setEditing(null);
    setForm(blankForm);
    setModalOpen(true);
  };

  const openEdit = (template: Template) => {
    setEditing(template);
    setForm({
      name: template.name,
      category: template.category,
      product: template.product,
      status: template.status,
    });
    setModalOpen(true);
  };

  const save = () => {
    const name = form.name.trim();
    if (!name) return;
    if (editing) {
      setList((prev) =>
        prev.map((template) =>
          template.id === editing.id
            ? {
                ...template,
                name,
                category: form.category,
                product: form.product || template.product,
                status: form.status,
              }
            : template
        )
      );
      setNotice(`${name} updated`);
    } else {
      const palette = palettes[list.length % palettes.length];
      setList((prev) => [
        {
          id: `TPL-${Date.now()}`,
          name,
          category: form.category,
          product: form.product || `${form.category} template`,
          uses: 0,
          updated: new Date().toISOString().slice(0, 10),
          from: palette[0],
          to: palette[1],
          icon: "image",
          status: form.status,
        },
        ...prev,
      ]);
      setNotice(`${name} uploaded`);
    }
    setModalOpen(false);
    window.setTimeout(() => setNotice(null), 2500);
  };

  const toggleStatus = (id: string) => {
    setList((prev) =>
      prev.map((template) =>
        template.id === id
          ? { ...template, status: template.status === "Live" ? "Draft" : "Live" }
          : template
      )
    );
  };

  const remove = (template: Template) => {
    setList((prev) => prev.filter((item) => item.id !== template.id));
    setNotice(`${template.name} removed`);
    window.setTimeout(() => setNotice(null), 2500);
  };

  const totalUses = list.reduce((sum, template) => sum + template.uses, 0);
  const liveCount = list.filter((template) => template.status === "Live").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Design templates"
        description="Curate the starting points customers can pick in the design studio."
        action={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> Upload template
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Templates" value={String(list.length)} icon={LayoutTemplate} tone="brand" />
        <StatCard label="Live" value={String(liveCount)} icon={LayoutTemplate} tone="emerald" />
        <StatCard label="Total uses" value={formatNumber(totalUses)} icon={LayoutTemplate} tone="violet" />
      </div>

      {notice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}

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
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="h-9 rounded-xl border-0 bg-slate-50 px-3 text-sm ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
        >
          <option value="All">All categories</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((template) => (
          <article
            key={template.id}
            className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="relative">
              <ProductThumb
                icon={template.icon}
                from={template.from}
                to={template.to}
                className="h-32"
                iconClassName="h-1/2 w-1/2"
              />
              <span
                className={cn(
                  "absolute left-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide backdrop-blur",
                  template.status === "Live"
                    ? "bg-white/90 text-emerald-700"
                    : "bg-white/90 text-slate-500"
                )}
              >
                {template.status}
              </span>
              <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => openEdit(template)}
                  className="grid h-7 w-7 place-items-center rounded-lg bg-white/90 text-slate-700 shadow hover:bg-white"
                  aria-label="Edit template"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(template)}
                  className="grid h-7 w-7 place-items-center rounded-lg bg-white/90 text-rose-600 shadow hover:bg-white"
                  aria-label="Delete template"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="p-4">
              <p className="truncate text-sm font-bold text-slate-900">{template.name}</p>
              <p className="truncate text-xs text-slate-500">{template.product}</p>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                <span>{formatNumber(template.uses)} uses</span>
                <span>Updated {formatDate(template.updated)}</span>
              </div>
              <button
                type="button"
                onClick={() => toggleStatus(template.id)}
                className={cn(
                  "mt-3 w-full rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition",
                  template.status === "Live"
                    ? "text-slate-600 ring-slate-200 hover:bg-slate-50"
                    : "text-emerald-700 ring-emerald-200 hover:bg-emerald-50"
                )}
              >
                {template.status === "Live" ? "Unpublish" : "Publish template"}
              </button>
            </div>
          </article>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No templates match your search.
        </div>
      ) : null}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
            aria-hidden
          />
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? "Edit template" : "Upload template"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Template name" htmlFor="template-name" className="sm:col-span-2">
                <Input
                  id="template-name"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="e.g. Minimal Monogram Cards"
                />
              </Field>
              <Field label="Category" htmlFor="template-category">
                <Select
                  id="template-category"
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value as Category })
                  }
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Product" htmlFor="template-product">
                <Input
                  id="template-product"
                  value={form.product}
                  onChange={(event) => setForm({ ...form, product: event.target.value })}
                  placeholder="Linked product"
                />
              </Field>
              <Field label="Status" htmlFor="template-status" className="sm:col-span-2">
                <Select
                  id="template-status"
                  value={form.status}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value as Template["status"] })
                  }
                >
                  <option value="Live">Live</option>
                  <option value="Draft">Draft</option>
                </Select>
              </Field>
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={save} disabled={!form.name.trim()}>
                {editing ? "Save changes" : "Upload"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

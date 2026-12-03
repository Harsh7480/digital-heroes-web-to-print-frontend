"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  DollarSign,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { ProductThumb } from "@/components/public/product-thumb";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { categories, products as seedProducts } from "@/lib/data";
import type { Category, Product } from "@/lib/types";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";

interface ProductForm {
  name: string;
  category: Category;
  basePrice: string;
  minQty: string;
  tagline: string;
}

const blankForm: ProductForm = {
  name: "",
  category: "Business Cards",
  basePrice: "",
  minQty: "100",
  tagline: "",
};

export default function AdminProductsPage() {
  const [list, setList] = useState<Product[]>(seedProducts);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [filter, setFilter] = useState<"All" | "Active" | "Hidden">("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(blankForm);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return list.filter((product) => {
      if (category !== "All" && product.category !== category) return false;
      if (filter === "Active" && !product.active) return false;
      if (filter === "Hidden" && product.active) return false;
      if (!term) return true;
      return (
        product.name.toLowerCase().includes(term) ||
        product.category.toLowerCase().includes(term) ||
        product.tagline.toLowerCase().includes(term)
      );
    });
  }, [list, query, category, filter]);

  const openNew = () => {
    setEditing(null);
    setForm(blankForm);
    setModalOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    setForm({
      name: product.name,
      category: product.category,
      basePrice: String(product.basePrice),
      minQty: String(product.minQty),
      tagline: product.tagline,
    });
    setModalOpen(true);
  };

  const save = () => {
    const name = form.name.trim();
    if (!name) return;
    if (editing) {
      setList((prev) =>
        prev.map((product) =>
          product.id === editing.id
            ? {
                ...product,
                name,
                category: form.category,
                basePrice: Number(form.basePrice) || product.basePrice,
                minQty: Number(form.minQty) || product.minQty,
                tagline: form.tagline || product.tagline,
              }
            : product
        )
      );
      setNotice(`${name} updated`);
    } else {
      const template = seedProducts[0];
      const created: Product = {
        ...template,
        id: `p-${Date.now()}`,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
        name,
        category: form.category,
        tagline: form.tagline || "New catalogue product",
        description: form.tagline || "Freshly added to the Digital Heroes catalogue.",
        basePrice: Number(form.basePrice) || template.basePrice,
        minQty: Number(form.minQty) || 1,
        badge: "New",
        featured: false,
        trending: false,
        active: true,
        stockCount: 0,
        reviews: 0,
        rating: 0,
      };
      setList((prev) => [created, ...prev]);
      setNotice(`${name} added to the catalogue`);
    }
    setModalOpen(false);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const toggleActive = (id: string) => {
    setList((prev) =>
      prev.map((product) =>
        product.id === id ? { ...product, active: !product.active } : product
      )
    );
  };

  const remove = (product: Product) => {
    setList((prev) => prev.filter((item) => item.id !== product.id));
    setNotice(`${product.name} removed`);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const activeCount = list.filter((product) => product.active).length;
  const avgPrice = list.reduce((sum, product) => sum + product.basePrice, 0) / Math.max(1, list.length);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Products"
        description="Add, edit and publish the products customers can configure and order."
        action={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> New product
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Products" value={String(list.length)} icon={Package} tone="brand" />
        <StatCard label="Published" value={String(activeCount)} icon={CheckCircle2} tone="emerald" />
        <StatCard
          label="Categories"
          value={String(new Set(list.map((product) => product.category)).size)}
          icon={Package}
          tone="violet"
        />
        <StatCard label="Avg. base price" value={formatCurrency(avgPrice)} icon={DollarSign} tone="amber" />
      </div>

      {notice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products…"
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
        <div className="flex gap-1">
          {(["All", "Active", "Hidden"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                filter === item ? "bg-brand-600 text-white" : "text-slate-500 hover:bg-slate-100"
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 font-semibold">Base price</th>
                <th className="px-5 py-3 font-semibold">Min qty</th>
                <th className="px-5 py-3 font-semibold">Stock</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((product) => (
                <tr key={product.id} className="transition hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <ProductThumb
                        icon={product.icon}
                        from={product.from}
                        to={product.to}
                        className="h-10 w-10 shrink-0 rounded-lg"
                        iconClassName="h-1/2 w-1/2"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">{product.name}</p>
                        <p className="max-w-[220px] truncate text-xs text-slate-400">
                          {product.tagline}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{product.category}</td>
                  <td className="px-5 py-3 font-semibold text-slate-900">
                    {formatCurrency(product.basePrice)}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{formatNumber(product.minQty)}</td>
                  <td className="px-5 py-3">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold",
                        product.stockCount > 100
                          ? "bg-emerald-50 text-emerald-700"
                          : product.stockCount > 0
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-700"
                      )}
                    >
                      {product.stockCount > 0 ? formatNumber(product.stockCount) : "Backorder"}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(product.id)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset transition",
                        product.active
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100"
                          : "bg-slate-100 text-slate-500 ring-slate-200 hover:bg-slate-200"
                      )}
                    >
                      {product.active ? "Published" : "Hidden"}
                    </button>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(product)}
                        className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        aria-label="Edit product"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(product)}
                        className="grid h-8 w-8 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"
                        aria-label="Delete product"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          Showing {filtered.length} of {list.length} products
        </div>
      </div>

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
                {editing ? "Edit product" : "New product"}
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
              <Field label="Product name" htmlFor="product-name" className="sm:col-span-2">
                <Input
                  id="product-name"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="e.g. Soft Touch Business Cards"
                />
              </Field>
              <Field label="Category" htmlFor="product-category">
                <Select
                  id="product-category"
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
              <Field label="Base price (USD)" htmlFor="product-price">
                <Input
                  id="product-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.basePrice}
                  onChange={(event) => setForm({ ...form, basePrice: event.target.value })}
                  placeholder="0.00"
                />
              </Field>
              <Field label="Minimum quantity" htmlFor="product-min">
                <Input
                  id="product-min"
                  type="number"
                  min="1"
                  value={form.minQty}
                  onChange={(event) => setForm({ ...form, minQty: event.target.value })}
                />
              </Field>
              <Field label="Short tagline" htmlFor="product-tagline" optional>
                <Input
                  id="product-tagline"
                  value={form.tagline}
                  onChange={(event) => setForm({ ...form, tagline: event.target.value })}
                  placeholder="One-line description"
                />
              </Field>
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={save} disabled={!form.name.trim()}>
                {editing ? "Save changes" : "Add product"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

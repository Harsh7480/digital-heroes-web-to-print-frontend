"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  Archive,
  CheckCircle2,
  DollarSign,
  ImagePlus,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  Search,
  Star,
  Tags,
  Upload,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StatCard } from "@/components/dashboard/stat-card";
import { ProductThumb } from "@/components/public/product-thumb";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { apiRequest, apiUrl, uploadFile } from "@/lib/api";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";

const PAGE_SIZE = 20;

interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  active: boolean;
}

interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  category: string;
  categorySlug?: string;
  categoryActive?: boolean;
  tagline?: string | null;
  description?: string | null;
  basePrice: number;
  unit: string;
  minQty: number;
  rating: number;
  reviews: number;
  badge?: string | null;
  from?: string;
  to?: string;
  icon?: string | null;
  image?: string | null;
  imageUploadId?: string | null;
  tags: string[];
  features: string[];
  featured: boolean;
  trending: boolean;
  active: boolean;
  archivedAt?: string | null;
}

interface ProductSummary {
  totalProducts: number;
  activeProducts: number;
  averageBasePrice: number;
  activeCategories: number;
}

interface ProductForm {
  name: string;
  categoryId: string;
  basePrice: string;
  minQty: string;
  tagline: string;
  featured: boolean;
  imageUploadId: string | null;
}

const blankForm: ProductForm = {
  name: "",
  categoryId: "",
  basePrice: "",
  minQty: "1",
  tagline: "",
  featured: false,
  imageUploadId: null,
};

type ProductStatusFilter = "all" | "active" | "inactive" | "archived";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [summary, setSummary] = useState<ProductSummary | null>(null);
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [form, setForm] = useState<ProductForm>(blankForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const previewObjectUrl = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
    },
    []
  );

  const setPreview = (url: string | null, ownsUrl = false) => {
    if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
    previewObjectUrl.current = ownsUrl ? url : null;
    setImagePreview(url);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setImageFile(null);
    setPreview(null);
  };

  useEffect(() => {
    let active = true;
    apiRequest<AdminCategory[]>("/admin/categories")
      .then((result) => {
        if (active) setCategories(result);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Categories could not be loaded.");
        }
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const loadSummary = useCallback(async () => {
    try {
      setSummary(await apiRequest<ProductSummary>("/admin/products/summary"));
      setSummaryError(null);
    } catch (loadError: unknown) {
      setSummaryError(
        loadError instanceof Error ? loadError.message : "Product summary could not be loaded."
      );
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary, refreshKey]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        sort,
        archived: String(statusFilter === "archived"),
      });
      if (query.trim()) params.set("search", query.trim());
      if (categoryId) {
        const selectedCategory = categories.find((item) => item.id === categoryId);
        if (selectedCategory) params.set("category", selectedCategory.slug);
      }
      if (statusFilter === "active") params.set("active", "true");
      if (statusFilter === "inactive") params.set("active", "false");

      try {
        const result = await apiRequest<AdminProduct[]>(`/admin/products?${params.toString()}`);
        if (!active) return;
        setProducts(result);
        setHasMore(result.length === PAGE_SIZE);
        if (result.length === 0 && page > 1) setPage((current) => current - 1);
      } catch (loadError: unknown) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Products could not be loaded.");
          setProducts([]);
          setHasMore(false);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [categories, categoryId, page, query, refreshKey, sort, statusFilter]);

  const refresh = () => setRefreshKey((current) => current + 1);

  const openNew = () => {
    setEditing(null);
    setForm({
      ...blankForm,
      categoryId: categories.find((item) => item.active)?.id ?? "",
    });
    setImageFile(null);
    setPreview(null);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (product: AdminProduct) => {
    setEditing(product);
    setForm({
      name: product.name,
      categoryId: product.categoryId,
      basePrice: String(product.basePrice),
      minQty: String(product.minQty),
      tagline: product.tagline ?? "",
      featured: product.featured,
      imageUploadId: product.imageUploadId ?? null,
    });
    setImageFile(null);
    setPreview(product.image ? apiUrl(product.image) : null);
    setFormError(null);
    setModalOpen(true);
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    const basePrice = Number(form.basePrice);
    const minQty = Number(form.minQty);
    const selectedCategory = categories.find((item) => item.id === form.categoryId);

    if (name.length < 2) {
      setFormError("Product name must contain at least 2 characters.");
      return;
    }
    if (!form.basePrice.trim() || !Number.isFinite(basePrice) || basePrice < 0) {
      setFormError("Enter a valid non-negative INR base price.");
      return;
    }
    if (!Number.isInteger(minQty) || minQty < 1) {
      setFormError("Minimum quantity must be a whole number greater than zero.");
      return;
    }
    if (!selectedCategory || (!selectedCategory.active && selectedCategory.id !== editing?.categoryId)) {
      setFormError("Choose an active category.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      let imageUploadId = form.imageUploadId;
      if (imageFile) {
        const uploaded = await uploadFile<{ id: string } | Array<{ id: string }>>(
          "/uploads/images",
          imageFile
        );
        const imageUpload = Array.isArray(uploaded) ? uploaded[0] : uploaded;
        if (!imageUpload?.id) throw new Error("The product image upload did not return an upload ID.");
        imageUploadId = imageUpload.id;
      }
      const body = {
        name,
        ...(editing && form.categoryId === editing.categoryId ? {} : { categoryId: form.categoryId }),
        basePrice,
        minQty,
        tagline: form.tagline.trim() || null,
        featured: form.featured,
        imageUploadId,
      };
      if (editing) {
        await apiRequest(`/admin/products/${encodeURIComponent(editing.id)}`, {
          method: "PATCH",
          body,
        });
        setNotice(`${name} updated.`);
      } else {
        await apiRequest("/admin/products", { method: "POST", body });
        setNotice(`${name} added to the catalogue.`);
      }
      setModalOpen(false);
      setImageFile(null);
      setPreview(null);
      refresh();
    } catch (saveError: unknown) {
      setFormError(saveError instanceof Error ? saveError.message : "Product could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (product: AdminProduct) => {
    setBusyId(product.id);
    setError(null);
    try {
      await apiRequest(`/admin/products/${encodeURIComponent(product.id)}`, {
        method: "PATCH",
        body: { active: !product.active },
      });
      setNotice(`${product.name} ${product.active ? "hidden" : "published"}.`);
      refresh();
    } catch (updateError: unknown) {
      setError(updateError instanceof Error ? updateError.message : "Product status could not be updated.");
    } finally {
      setBusyId(null);
    }
  };

  const toggleFeatured = async (product: AdminProduct) => {
    setBusyId(product.id);
    setError(null);
    try {
      await apiRequest(`/admin/products/${encodeURIComponent(product.id)}`, {
        method: "PATCH",
        body: { featured: !product.featured },
      });
      setNotice(
        product.featured
          ? `${product.name} removed from featured products.`
          : `${product.name} added to featured products.`
      );
      refresh();
    } catch (updateError: unknown) {
      setError(updateError instanceof Error ? updateError.message : "Featured status could not be updated.");
    } finally {
      setBusyId(null);
    }
  };

  const archive = async (product: AdminProduct) => {
    if (!window.confirm(`Archive “${product.name}”? It will no longer be available to customers.`)) {
      return;
    }
    setBusyId(product.id);
    setError(null);
    try {
      await apiRequest(`/admin/products/${encodeURIComponent(product.id)}`, { method: "DELETE" });
      setNotice(`${product.name} archived.`);
      if (products.length === 1 && page > 1) setPage((current) => current - 1);
      else refresh();
    } catch (archiveError: unknown) {
      setError(archiveError instanceof Error ? archiveError.message : "Product could not be archived.");
    } finally {
      setBusyId(null);
    }
  };

  const changeFilter = (next: ProductStatusFilter) => {
    setStatusFilter(next);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Products"
        description="Manage the products customers can configure and order."
        action={
          <Button onClick={openNew} disabled={!categories.some((item) => item.active)}>
            <Plus className="h-4 w-4" /> New product
          </Button>
        }
      />

      {error ? (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}
      {summaryError ? (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {summaryError}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Products" value={summary ? formatNumber(summary.totalProducts) : "—"} icon={Package} tone="brand" />
        <StatCard label="Published" value={summary ? formatNumber(summary.activeProducts) : "—"} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Active categories" value={summary ? formatNumber(summary.activeCategories) : "—"} icon={Tags} tone="violet" />
        <StatCard label="Avg. base price" value={summary ? formatCurrency(summary.averageBasePrice) : "—"} icon={DollarSign} tone="amber" />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Search products…"
            className="h-9 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <Select
          aria-label="Filter by category"
          value={categoryId}
          onChange={(event) => {
            setCategoryId(event.target.value);
            setPage(1);
          }}
          className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}{item.active ? "" : " (inactive)"}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by product status"
          value={statusFilter}
          onChange={(event) => changeFilter(event.target.value as ProductStatusFilter)}
          className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="all">All products</option>
          <option value="active">Published</option>
          <option value="inactive">Hidden</option>
          <option value="archived">Archived</option>
        </Select>
        <Select
          aria-label="Sort products"
          value={sort}
          onChange={(event) => {
            setSort(event.target.value);
            setPage(1);
          }}
          className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="newest">Newest</option>
          <option value="name">Name</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="rating">Rating</option>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4" aria-label="Loading products">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={Package}
          title={statusFilter === "archived" ? "No archived products" : "No products found"}
          description="Try changing the search or filters, or add a product to the catalogue."
          action={statusFilter !== "archived" ? <Button onClick={openNew}><Plus className="h-4 w-4" /> New product</Button> : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Base price</th>
                  <th className="px-5 py-3 font-semibold">Min qty</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Featured</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => {
                  const archived = Boolean(product.archivedAt);
                  return (
                    <tr key={product.id} className="transition hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <ProductThumb
                            icon={product.icon || "Package"}
                            from={product.from || "#4f46e5"}
                            to={product.to || "#7c3aed"}
                            image={product.image ? apiUrl(product.image) : undefined}
                            className="h-10 w-10 shrink-0 rounded-lg"
                            iconClassName="h-1/2 w-1/2"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{product.name}</p>
                            <p className="max-w-[220px] truncate text-xs text-slate-400">{product.tagline || product.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{product.category}</td>
                      <td className="px-5 py-3 font-semibold text-slate-900">{formatCurrency(Number(product.basePrice))}</td>
                      <td className="px-5 py-3 text-slate-600">{formatNumber(product.minQty)}</td>
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          disabled={archived || busyId === product.id}
                          onClick={() => void toggleActive(product)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset transition disabled:cursor-not-allowed disabled:opacity-60",
                            archived
                              ? "bg-slate-100 text-slate-500 ring-slate-200"
                              : product.active
                                ? "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100"
                                : "bg-slate-100 text-slate-500 ring-slate-200 hover:bg-slate-200"
                          )}
                        >
                          {archived
                            ? "Archived"
                            : product.categoryActive === false
                              ? "Category inactive"
                              : product.active
                                ? "Published"
                                : "Hidden"}
                        </button>
                      </td>
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          disabled={archived || busyId === product.id}
                          onClick={() => void toggleFeatured(product)}
                          aria-pressed={product.featured}
                          aria-label={`${product.featured ? "Remove" : "Add"} ${product.name} ${product.featured ? "from" : "to"} featured products`}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset transition disabled:cursor-not-allowed disabled:opacity-60",
                            product.featured
                              ? "bg-amber-50 text-amber-700 ring-amber-200 hover:bg-amber-100"
                              : "bg-slate-50 text-slate-500 ring-slate-200 hover:bg-amber-50 hover:text-amber-700"
                          )}
                        >
                          {busyId === product.id ? (
                            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Star
                              className={cn(
                                "h-3.5 w-3.5",
                                product.featured && "fill-amber-400 text-amber-500"
                              )}
                            />
                          )}
                          {product.featured ? "Featured" : "Set featured"}
                        </button>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {!archived ? (
                            <>
                              <button type="button" onClick={() => openEdit(product)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label={`Edit ${product.name}`}>
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button type="button" disabled={busyId === product.id} onClick={() => void archive(product)} className="grid h-8 w-8 place-items-center rounded-lg text-rose-500 hover:bg-rose-50 disabled:opacity-50" aria-label={`Archive ${product.name}`}>
                                {busyId === product.id ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Archive className="h-3.5 w-3.5" />}
                              </button>
                            </>
                          ) : <span className="text-xs text-slate-400">No actions</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <span>Showing {products.length} product{products.length === 1 ? "" : "s"} · Page {page}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>Previous</Button>
              <Button variant="outline" size="sm" disabled={!hasMore} onClick={() => setPage((current) => current + 1)}>Next</Button>
            </div>
          </div>
        </div>
      )}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <button type="button" className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={closeModal} aria-label="Close product form" />
          <form onSubmit={save} className="relative my-auto w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">{editing ? "Edit product" : "New product"}</h2>
              <button type="button" disabled={saving} onClick={closeModal} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            {formError ? <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p> : null}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Product name" htmlFor="product-name" className="sm:col-span-2">
                <Input id="product-name" required minLength={2} maxLength={160} value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Soft Touch Business Cards" />
              </Field>
              <Field label="Category" htmlFor="product-category">
                <Select id="product-category" required value={form.categoryId} onChange={(event) => setForm((current) => ({ ...current, categoryId: event.target.value }))}>
                  <option value="" disabled>Select a category</option>
                  {categories.map((item) => (
                    <option key={item.id} value={item.id} disabled={!item.active && item.id !== editing?.categoryId}>
                      {item.name}{item.active ? "" : " (inactive)"}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Base price (INR)" htmlFor="product-price">
                <Input id="product-price" type="number" min="0" step="0.01" required value={form.basePrice} onChange={(event) => setForm((current) => ({ ...current, basePrice: event.target.value }))} placeholder="0.00" />
              </Field>
              <Field label="Minimum quantity" htmlFor="product-min">
                <Input id="product-min" type="number" min="1" step="1" required value={form.minQty} onChange={(event) => setForm((current) => ({ ...current, minQty: event.target.value }))} />
              </Field>
              <Field label="Short tagline" htmlFor="product-tagline" optional>
                <Input id="product-tagline" maxLength={240} value={form.tagline} onChange={(event) => setForm((current) => ({ ...current, tagline: event.target.value }))} placeholder="One-line description" />
              </Field>
              <Field label="Homepage placement" htmlFor="product-featured" optional className="sm:col-span-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 transition hover:bg-slate-50">
                  <input
                    id="product-featured"
                    type="checkbox"
                    checked={form.featured}
                    onChange={(event) => setForm((current) => ({ ...current, featured: event.target.checked }))}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-slate-800">Featured product</span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      Show this product in the Featured products section on the home page. Published products only.
                    </span>
                  </span>
                </label>
              </Field>
              <Field
                label="Product image"
                htmlFor="product-image"
                optional
                hint="Upload a PNG, JPG or SVG image. It will be shown on the public product catalogue."
                className="sm:col-span-2"
              >
                <div className="flex flex-col gap-3 rounded-xl border border-dashed border-slate-300 p-3 sm:flex-row sm:items-center">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Product image preview"
                      className="h-24 w-32 rounded-lg bg-slate-100 object-cover"
                    />
                  ) : (
                    <div className="grid h-24 w-32 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400">
                      <ImagePlus className="h-7 w-7" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <label
                      htmlFor="product-image"
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                    >
                      <Upload className="h-4 w-4" />
                      {imageFile ? "Choose another image" : imagePreview ? "Replace image" : "Choose image"}
                    </label>
                    <input
                      id="product-image"
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml"
                      className="sr-only"
                      disabled={saving}
                      onChange={(event) => {
                        const file = event.target.files?.[0] ?? null;
                        event.currentTarget.value = "";
                        if (!file) return;
                        if (!["image/png", "image/jpeg", "image/svg+xml"].includes(file.type)) {
                          setFormError("Choose a PNG, JPG or SVG image.");
                          return;
                        }
                        setFormError(null);
                        setImageFile(file);
                        setPreview(URL.createObjectURL(file), true);
                      }}
                    />
                    {imagePreview ? (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          setImageFile(null);
                          setForm((current) => ({ ...current, imageUploadId: null }));
                          setPreview(null);
                        }}
                        className="rounded-xl px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                      >
                        Remove image
                      </button>
                    ) : null}
                  </div>
                </div>
              </Field>
            </div>
            <p className="mt-3 text-xs text-slate-500">The backend validates and stores all pricing and quantity values.</p>
            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button type="button" variant="outline" disabled={saving} onClick={closeModal}>Cancel</Button>
              <Button type="submit" disabled={saving || !categories.some((item) => item.active)}>
                {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {editing ? "Save changes" : "Add product"}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

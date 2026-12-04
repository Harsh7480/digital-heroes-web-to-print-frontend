"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BadgePercent,
  Check,
  CircleDollarSign,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { apiRequest } from "@/lib/api";
import type { PricingRule } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

type RuleType = PricingRule["type"];

interface AdminProduct {
  id: string;
  name: string;
  category: string;
  categoryActive?: boolean;
  active: boolean;
  archivedAt?: string | null;
}

interface RuleForm {
  name: string;
  productId: string;
  type: RuleType;
  minQty: string;
  maxQty: string;
  ratePercent: string;
  value: string;
  priority: string;
  description: string;
}

const ruleTypes: { value: RuleType; label: string }[] = [
  { value: "volume", label: "Volume discount" },
  { value: "surcharge", label: "Surcharge" },
  { value: "fixed", label: "Fixed price" },
  { value: "promo", label: "Promo" },
];

const blankForm: RuleForm = {
  name: "",
  productId: "",
  type: "volume",
  minQty: "1",
  maxQty: "",
  ratePercent: "0",
  value: "0",
  priority: "0",
  description: "",
};

const PAGE_SIZE = 100;

function formatRate(rate: number): string {
  return `${(Number(rate) * 100).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}%`;
}

function formatINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

async function loadAdminProducts(): Promise<AdminProduct[]> {
  const products: AdminProduct[] = [];
  let page = 1;

  while (true) {
    const batch = await apiRequest<AdminProduct[]>(
      `/admin/products?page=${page}&limit=${PAGE_SIZE}&archived=false&sort=name`
    );
    products.push(...batch);
    if (batch.length < PAGE_SIZE) return products;
    page += 1;
  }
}

export default function PricingRulesPage() {
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PricingRule | null>(null);
  const [form, setForm] = useState<RuleForm>(blankForm);
  const [search, setSearch] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [nextRules, nextProducts] = await Promise.all([
        apiRequest<PricingRule[]>("/admin/pricing/rules"),
        loadAdminProducts(),
      ]);
      setRules(nextRules);
      setProducts(nextProducts);
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Pricing rules could not be loaded."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshKey]);

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products]
  );
  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category).filter(Boolean))].sort(),
    [products]
  );
  const eligibleProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          product.active &&
          product.categoryActive !== false &&
          !product.archivedAt
      ),
    [products]
  );

  const filteredRules = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rules.filter((rule) => {
      const product = productById.get(rule.productId);
      if (
        needle &&
        ![rule.name, rule.description ?? "", rule.productName]
          .some((value) => value.toLowerCase().includes(needle))
      ) {
        return false;
      }
      if (productFilter && rule.productId !== productFilter) return false;
      if (categoryFilter && product?.category !== categoryFilter) return false;
      if (typeFilter && rule.type !== typeFilter) return false;
      if (statusFilter === "active" && !rule.active) return false;
      if (statusFilter === "inactive" && rule.active) return false;
      return true;
    });
  }, [categoryFilter, productById, productFilter, rules, search, statusFilter, typeFilter]);

  const activeRules = rules.filter((rule) => rule.active);
  const volumeRules = activeRules.filter((rule) => rule.type === "volume");
  const highestTier = volumeRules.reduce(
    (highest, rule) => Math.max(highest, Number(rule.minQty) || 0),
    0
  );

  const refresh = () => {
    setRefreshing(true);
    setRefreshKey((current) => current + 1);
  };

  const openNew = () => {
    setEditing(null);
    setForm({
      ...blankForm,
      productId: eligibleProducts[0]?.id ?? "",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (rule: PricingRule) => {
    setEditing(rule);
    setForm({
      name: rule.name,
      productId: rule.productId,
      type: rule.type,
      minQty: String(rule.minQty),
      maxQty: rule.maxQty === null ? "" : String(rule.maxQty),
      ratePercent: String((Number(rule.rate) || 0) * 100),
      value: String(rule.value ?? 0),
      priority: String(rule.priority ?? 0),
      description: rule.description ?? "",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    const minQty = Number(form.minQty);
    const maxQty = form.maxQty.trim() ? Number(form.maxQty) : null;
    const ratePercent = Number(form.ratePercent);
    const value = Number(form.value);
    const priority = Number(form.priority);
    const selectedProduct = productById.get(form.productId);

    if (name.length < 2) {
      setFormError("Rule name must contain at least 2 characters.");
      return;
    }
    if (!selectedProduct && (!editing || form.productId !== editing.productId)) {
      setFormError("Choose a product for this rule.");
      return;
    }
    if (
      selectedProduct &&
      (!selectedProduct.active || selectedProduct.categoryActive === false || selectedProduct.archivedAt)
    ) {
      if (!editing || form.productId !== editing.productId) {
        setFormError("Choose an active product in an active category.");
        return;
      }
    }
    if (!Number.isInteger(minQty) || minQty < 1) {
      setFormError("Minimum quantity must be a whole number greater than zero.");
      return;
    }
    if (maxQty !== null && (!Number.isInteger(maxQty) || maxQty < minQty)) {
      setFormError("Maximum quantity must be blank or a whole number at least as large as the minimum.");
      return;
    }
    if (!Number.isFinite(ratePercent) || ratePercent < 0 || ratePercent > 100) {
      setFormError("Rate must be a percentage from 0 to 100.");
      return;
    }
    if (!Number.isFinite(value) || value < 0) {
      setFormError("Value must be a non-negative amount in INR.");
      return;
    }
    if (!Number.isInteger(priority)) {
      setFormError("Priority must be a whole number.");
      return;
    }

    setSaving(true);
    setFormError(null);
    const payload = {
      ...(editing && form.productId === editing.productId
        ? {}
        : { productId: form.productId }),
      name,
      type: form.type,
      minQty,
      maxQty,
      rate: ratePercent / 100,
      value,
      priority,
      description: form.description.trim() || null,
    };

    try {
      if (editing) {
        await apiRequest(`/admin/pricing/rules/${encodeURIComponent(editing.id)}`, {
          method: "PATCH",
          body: payload,
        });
        setNotice(`${name} updated.`);
      } else {
        await apiRequest("/admin/pricing/rules", {
          method: "POST",
          body: { ...payload, productId: form.productId },
        });
        setNotice(`${name} created.`);
      }
      setModalOpen(false);
      setRefreshKey((current) => current + 1);
    } catch (saveError: unknown) {
      setFormError(
        saveError instanceof Error ? saveError.message : "The pricing rule could not be saved."
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (rule: PricingRule) => {
    setBusyId(rule.id);
    setError(null);
    try {
      await apiRequest(`/admin/pricing/rules/${encodeURIComponent(rule.id)}`, {
        method: "PATCH",
        body: { active: !rule.active },
      });
      setNotice(`${rule.name} ${rule.active ? "deactivated" : "activated"}.`);
      setRefreshKey((current) => current + 1);
    } catch (toggleError: unknown) {
      setError(
        toggleError instanceof Error
          ? toggleError.message
          : "The pricing rule status could not be changed."
      );
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (rule: PricingRule) => {
    if (
      !window.confirm(
        `Delete "${rule.name}" for ${rule.productName}? This permanently removes the rule.`
      )
    ) {
      return;
    }

    setBusyId(rule.id);
    setError(null);
    try {
      await apiRequest(`/admin/pricing/rules/${encodeURIComponent(rule.id)}`, {
        method: "DELETE",
      });
      setNotice(`${rule.name} deleted.`);
      setRefreshKey((current) => current + 1);
    } catch (deleteError: unknown) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "The pricing rule could not be deleted."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Pricing rules"
        description="Manage product-specific quantity rules. Volume discounts use the configured rate; checkout tax and pricing calculations remain backend-controlled."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={refresh} disabled={loading || refreshing}>
              {refreshing ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Refresh
            </Button>
            <Button onClick={openNew} disabled={eligibleProducts.length === 0}>
              <Plus className="h-4 w-4" /> New rule
            </Button>
          </div>
        }
      />

      {error ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <Button variant="outline" onClick={refresh} disabled={loading || refreshing}>
            Try again
          </Button>
        </div>
      ) : null}
      {notice ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800"
        >
          {notice}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Total rules"
          value={loading ? "—" : String(rules.length)}
          icon={BadgePercent}
          tone="brand"
        />
        <StatCard
          label="Active rules"
          value={loading ? "—" : String(activeRules.length)}
          icon={Check}
          tone="emerald"
        />
        <StatCard
          label="Highest volume tier"
          value={loading ? "—" : highestTier ? `${formatNumber(highestTier)}+` : "—"}
          icon={CircleDollarSign}
          tone="violet"
          caption="units for a configured rule"
        />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <label className="relative block xl:col-span-2">
            <span className="sr-only">Search pricing rules</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-9"
              placeholder="Search rule, description, or product"
            />
          </label>
          <Field label="Category" htmlFor="pricing-category-filter">
            <Select
              id="pricing-category-filter"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Product" htmlFor="pricing-product-filter">
            <Select
              id="pricing-product-filter"
              value={productFilter}
              onChange={(event) => setProductFilter(event.target.value)}
            >
              <option value="">All products</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type" htmlFor="pricing-type-filter">
              <Select
                id="pricing-type-filter"
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
              >
                <option value="">All types</option>
                {ruleTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Status" htmlFor="pricing-status-filter">
              <Select
                id="pricing-status-filter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </Field>
          </div>
        </div>
      </section>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-semibold">Rule</th>
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Quantity range</th>
                <th className="px-5 py-3 font-semibold">Rate / value</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 5 }, (_, index) => (
                  <tr key={index} aria-hidden="true">
                    {Array.from({ length: 7 }, (_, cell) => (
                      <td key={cell} className="px-5 py-4">
                        <div className="h-4 animate-pulse rounded bg-slate-100" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                filteredRules.map((rule) => (
                  <tr key={rule.id} className="transition hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{rule.name}</p>
                      <p className="max-w-[260px] truncate text-xs text-slate-400">
                        {rule.description || "No description"}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-800">
                        {rule.productName || productById.get(rule.productId)?.name || "Unavailable product"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {productById.get(rule.productId)?.category || "Category unavailable"}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {ruleTypes.find((type) => type.value === rule.type)?.label ?? rule.type}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatNumber(Number(rule.minQty))}–{rule.maxQty == null ? "∞" : formatNumber(Number(rule.maxQty))}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <p className="font-semibold text-slate-900">{formatRate(Number(rule.rate) || 0)}</p>
                      <p className="text-xs text-slate-500">{formatINR(Number(rule.value) || 0)}</p>
                    </td>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => void toggleActive(rule)}
                        disabled={busyId === rule.id}
                        role="switch"
                        aria-label={`${rule.active ? "Deactivate" : "Activate"} ${rule.name}`}
                        aria-checked={rule.active}
                        className={cn(
                          "relative h-6 w-11 rounded-full transition-colors disabled:opacity-50",
                          rule.active ? "bg-brand-600" : "bg-slate-300"
                        )}
                      >
                        <span
                          className={cn(
                            "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
                            rule.active && "translate-x-5"
                          )}
                        />
                      </button>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(rule)}
                          disabled={busyId === rule.id}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                          aria-label={`Edit ${rule.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void remove(rule)}
                          disabled={busyId === rule.id}
                          className="grid h-8 w-8 place-items-center rounded-lg text-rose-500 hover:bg-rose-50 disabled:opacity-50"
                          aria-label={`Delete ${rule.name}`}
                        >
                          {busyId === rule.id ? (
                            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading && filteredRules.length === 0 ? (
          <div className="p-5">
            {rules.length === 0 ? (
              <EmptyState
                icon={BadgePercent}
                title="No pricing rules yet"
                description="Create a product-specific pricing rule to manage quantity-based pricing."
                action={
                  <Button onClick={openNew} disabled={eligibleProducts.length === 0}>
                    <Plus className="h-4 w-4" /> Create first rule
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Search}
                title="No matching pricing rules"
                description="Try changing the search text or filters."
              />
            )}
          </div>
        ) : null}
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => !saving && setModalOpen(false)}
            aria-hidden
          />
          <form
            onSubmit={save}
            className="relative my-auto w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {editing ? "Edit pricing rule" : "New pricing rule"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Rules are attached to a product. Category selection is available as a list filter.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Rule name" htmlFor="pricing-rule-name" className="sm:col-span-2">
                <Input
                  id="pricing-rule-name"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  maxLength={160}
                  required
                  placeholder="e.g. 500+ unit discount"
                />
              </Field>
              <Field label="Product" htmlFor="pricing-rule-product">
                <Select
                  id="pricing-rule-product"
                  value={form.productId}
                  onChange={(event) => setForm({ ...form, productId: event.target.value })}
                  required
                >
                  <option value="" disabled>
                    Select a product
                  </option>
                  {editing && !productById.has(editing.productId) ? (
                    <option value={editing.productId}>{editing.productName} (unavailable)</option>
                  ) : null}
                  {products.map((product) => {
                    const eligible =
                      product.active &&
                      product.categoryActive !== false &&
                      !product.archivedAt;
                    const isCurrent = editing?.productId === product.id;
                    return (
                      <option
                        key={product.id}
                        value={product.id}
                        disabled={!eligible && !isCurrent}
                      >
                        {product.name} · {product.category}
                        {!eligible ? " (inactive)" : ""}
                      </option>
                    );
                  })}
                </Select>
              </Field>
              <Field label="Rule type" htmlFor="pricing-rule-type">
                <Select
                  id="pricing-rule-type"
                  value={form.type}
                  onChange={(event) =>
                    setForm({ ...form, type: event.target.value as RuleType })
                  }
                >
                  {ruleTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Minimum quantity" htmlFor="pricing-rule-min-qty">
                <Input
                  id="pricing-rule-min-qty"
                  type="number"
                  min="1"
                  step="1"
                  value={form.minQty}
                  onChange={(event) => setForm({ ...form, minQty: event.target.value })}
                  required
                />
              </Field>
              <Field label="Maximum quantity" htmlFor="pricing-rule-max-qty" optional>
                <Input
                  id="pricing-rule-max-qty"
                  type="number"
                  min={form.minQty || 1}
                  step="1"
                  value={form.maxQty}
                  onChange={(event) => setForm({ ...form, maxQty: event.target.value })}
                  placeholder="No upper limit"
                />
              </Field>
              <Field label="Rate (%)" htmlFor="pricing-rule-rate" hint="Stored as a decimal rate; maximum 100%.">
                <Input
                  id="pricing-rule-rate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={form.ratePercent}
                  onChange={(event) => setForm({ ...form, ratePercent: event.target.value })}
                  required
                />
              </Field>
              <Field label="Value (INR)" htmlFor="pricing-rule-value">
                <Input
                  id="pricing-rule-value"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.value}
                  onChange={(event) => setForm({ ...form, value: event.target.value })}
                  required
                />
              </Field>
              <Field label="Priority" htmlFor="pricing-rule-priority" hint="Higher-priority rules are considered first.">
                <Input
                  id="pricing-rule-priority"
                  type="number"
                  step="1"
                  value={form.priority}
                  onChange={(event) => setForm({ ...form, priority: event.target.value })}
                  required
                />
              </Field>
              <Field label="Description" htmlFor="pricing-rule-description" className="sm:col-span-2">
                <Textarea
                  id="pricing-rule-description"
                  rows={3}
                  maxLength={500}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Explain when this rule applies."
                />
              </Field>
            </div>

            {form.type !== "volume" ? (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                The current checkout calculator applies active volume discounts. Other rule types can be managed here but are not automatically applied by checkout.
              </p>
            ) : null}
            {formError ? (
              <p role="alert" className="mt-3 text-sm font-medium text-rose-600">
                {formError}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving || (!editing && eligibleProducts.length === 0)}>
                {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
                {saving ? "Saving…" : editing ? "Save changes" : "Create rule"}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

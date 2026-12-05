"use client";

import { useEffect, useState } from "react";
import { Archive, Factory, Search } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { apiRequestWithMeta } from "@/lib/api";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const PAGE_SIZE = 20;

const tabs = [
  { id: "products", label: "Archived products" },
  { id: "jobs", label: "Completed jobs" },
] as const;

type ArchiveTab = (typeof tabs)[number]["id"];

interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface ArchivedProduct {
  id: string;
  name: string;
  slug: string;
  categoryName: string;
  basePrice: number | string;
  archivedAt: string | null;
}

interface ProductionOrderItem {
  productName: string;
  quantity: number;
}

interface CompletedJob {
  id: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  customerName: string;
  customerEmail: string;
  total: number | string;
  currency: string;
  stage: string;
  status: string;
  completedAt: string | null;
  orderItems: ProductionOrderItem[];
  totalQuantity: number;
}

function isPageMeta(value: unknown): value is PageMeta {
  if (!value || typeof value !== "object") return false;
  const meta = value as Record<string, unknown>;
  return (
    typeof meta.page === "number" &&
    typeof meta.limit === "number" &&
    typeof meta.total === "number" &&
    typeof meta.totalPages === "number" &&
    typeof meta.hasNextPage === "boolean" &&
    typeof meta.hasPreviousPage === "boolean"
  );
}

function displayDate(value: string | null | undefined): string {
  return value ? formatDate(value) : "Not recorded";
}

export default function ArchivePage() {
  const [tab, setTab] = useState<ArchiveTab>("products");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [products, setProducts] = useState<ArchivedProduct[]>([]);
  const [jobs, setJobs] = useState<CompletedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setMeta(null);

    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (query.trim()) params.set("search", query.trim());

      try {
        if (tab === "products") {
          const result = await apiRequestWithMeta<ArchivedProduct[]>(
            `/admin/products?${params.toString()}&archived=true`
          );
          if (!isPageMeta(result.meta)) {
            throw new Error("The archive response did not include pagination details.");
          }
          if (!active) return;
          setMeta(result.meta);
          setProducts(result.data);
        } else {
          const result = await apiRequestWithMeta<CompletedJob[]>(
            `/admin/production/archive?${params.toString()}`
          );
          if (!isPageMeta(result.meta)) {
            throw new Error("The archive response did not include pagination details.");
          }
          if (!active) return;
          setMeta(result.meta);
          setJobs(result.data);
        }
      } catch (loadError: unknown) {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : "Archive records could not be loaded.");
        if (tab === "products") setProducts([]);
        else setJobs([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, query, tab]);

  const visibleCount = meta?.total ?? 0;
  const pageDescription = meta
    ? `Page ${meta.page} of ${meta.totalPages || 1}`
    : "Archive records";
  const productRows = tab === "products" ? products : [];
  const jobRows = tab === "jobs" ? jobs : [];
  const hasRows = tab === "products" ? productRows.length > 0 : jobRows.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Files & reports"
        title="Archive"
        description="Review archived products and completed production jobs. Records remain read-only here."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label={tab === "products" ? "Archived products" : "Completed production jobs"}
          value={meta ? String(visibleCount) : loading ? "…" : "0"}
          caption={pageDescription}
          icon={tab === "products" ? Archive : Factory}
          tone={tab === "products" ? "brand" : "emerald"}
        />
        <div className="flex items-center rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600 shadow-sm">
          Orders, proofs, and generated production files do not have archive APIs and are not listed
          here. Restore and permanent deletion are not supported.
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-3 sm:flex-row sm:items-center">
          <div className="flex gap-1">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setPage(1);
                }}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                  tab === item.id ? "bg-brand-600 text-white" : "text-slate-500 hover:bg-slate-100"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder={
                tab === "products"
                  ? "Search archived products…"
                  : "Search by order, customer, assignee or product…"
              }
              aria-label="Search archive records"
              className="h-9 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        {error ? (
          <div role="alert" className="m-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        ) : null}

        {loading ? (
          <p role="status" className="px-5 py-10 text-center text-sm text-slate-500">
            Loading archive records…
          </p>
        ) : null}

        {!loading && !error && !hasRows ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            {tab === "products" ? "No archived products found." : "No completed production jobs found."}
          </p>
        ) : null}

        {!loading && !error && tab === "products" && productRows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Archived on</th>
                  <th className="px-5 py-3 text-right font-semibold">Base price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {productRows.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{product.name}</p>
                      <p className="text-xs text-slate-400">{product.slug}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{product.categoryName || "—"}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {displayDate(product.archivedAt)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(Number(product.basePrice) || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {!loading && !error && tab === "jobs" && jobRows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Customer / products</th>
                  <th className="px-5 py-3 font-semibold">Completed on</th>
                  <th className="px-5 py-3 font-semibold">Order status</th>
                  <th className="px-5 py-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobRows.map((job) => {
                  const firstItem = job.orderItems?.[0];
                  const additionalItems = Math.max((job.orderItems?.length || 0) - 1, 0);
                  return (
                    <tr key={job.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <p className="font-mono text-xs font-semibold text-slate-800">{job.orderNumber}</p>
                        <p className="mt-1 text-xs capitalize text-slate-500">{job.status.replaceAll("_", " ")}</p>
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900">{job.customerName}</p>
                        <p className="text-xs text-slate-500">{job.customerEmail}</p>
                        <p className="mt-1 text-xs text-slate-600">
                          {firstItem?.productName || "No item summary"}
                          {firstItem ? ` · Qty ${job.totalQuantity || firstItem.quantity}` : ""}
                          {additionalItems > 0 ? ` · +${additionalItems} more` : ""}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                        {displayDate(job.completedAt)}
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold capitalize text-emerald-700">
                          {job.orderStatus.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-slate-900">
                        {formatCurrency(Number(job.total) || 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}

        {!loading && meta && meta.totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
            <p className="text-xs text-slate-500">
              Showing page {meta.page} of {meta.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!meta.hasPreviousPage}
                onClick={() => setPage((current) => Math.max(current - 1, 1))}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!meta.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

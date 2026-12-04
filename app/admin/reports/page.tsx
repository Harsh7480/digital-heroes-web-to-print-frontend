"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Download,
  Factory,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { RevenueChart, CategoryBars } from "@/components/dashboard/charts";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";

type GroupBy = "day" | "week" | "month";

interface ReportFilters {
  dateFrom: string;
  dateTo: string;
  groupBy: GroupBy;
}

interface OverviewReport {
  currency: string;
  orders: {
    totalOrders: number;
    paidOrders: number;
    revenue: number;
    averageOrderValue: number;
  };
  customers: {
    totalCustomers: number;
    newCustomers: number;
  };
  proofs: {
    awaitingApproval: number;
    approved: number;
    changesRequested: number;
  };
  revenueByCategory: Array<{
    categoryName: string;
    revenue: number;
    quantity: number;
  }>;
  production: {
    totalJobs: number;
    activeJobs: number;
    onHoldJobs: number;
    completedJobs: number;
    cancelledJobs: number;
    averageTurnaroundDays: number;
    stageBreakdown: Array<{ stage: string; status: string; count: number }>;
  };
}

interface RevenueReport {
  groupBy: GroupBy;
  series: Array<{ period: string; revenue: number; orders: number }>;
  totals: { revenue: number; orders: number; averageOrderValue: number };
}

interface OrdersReport {
  groupBy: GroupBy;
  statusBreakdown: Array<{ status: string; count: number; total: number }>;
  stageBreakdown: Array<{ productionStage: string; count: number }>;
  series: Array<{ period: string; orders: number }>;
}

interface ProductSales {
  productId: string | null;
  productName: string;
  categoryName: string;
  quantity: number;
  revenue: number;
  orders: number;
}

interface CategorySales {
  categoryName: string;
  quantity: number;
  revenue: number;
  orders: number;
}

interface ProductsReport {
  products: ProductSales[];
  categories: CategorySales[];
}

interface ReportsData {
  overview: OverviewReport;
  revenue: RevenueReport;
  orders: OrdersReport;
  products: ProductsReport;
}

const categoryColors = ["#4f46e5", "#f97316", "#10b981", "#0ea5e9", "#8b5cf6", "#f43f5e"];

function localDateInput(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

function defaultFilters(): ReportFilters {
  const end = new Date();
  const start = new Date(end);
  start.setMonth(start.getMonth() - 5);
  return {
    dateFrom: localDateInput(start),
    dateTo: localDateInput(end),
    groupBy: "month",
  };
}

function toApiDate(value: string, endOfDay: boolean): string {
  return new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}`).toISOString();
}

function queryString(filters: ReportFilters, includeGroupBy: boolean): string {
  const params = new URLSearchParams();
  if (filters.dateFrom) params.set("dateFrom", toApiDate(filters.dateFrom, false));
  if (filters.dateTo) params.set("dateTo", toApiDate(filters.dateTo, true));
  if (includeGroupBy) params.set("groupBy", filters.groupBy);
  return params.toString();
}

function periodLabel(period: string, groupBy: GroupBy): string {
  const date = new Date(`${period}T12:00:00`);
  if (!Number.isFinite(date.getTime())) return period;
  if (groupBy === "month") {
    return new Intl.DateTimeFormat("en", { month: "short", year: "2-digit" }).format(date);
  }
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date);
}

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending_payment: "Pending Payment",
    paid: "Paid",
    in_production: "In Production",
    shipped: "Shipped",
    delivered: "Completed",
    cancellation_requested: "Cancellation Requested",
    cancelled: "Cancelled",
    refunded: "Refunded",
  };
  return labels[status] || status.replaceAll("_", " ");
}

function csvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

function downloadCsv(report: ReportsData, filters: ReportFilters): void {
  const rows: Array<Array<string | number | null | undefined>> = [
    ["Digital Heroes Business Report"],
    ["Date from", filters.dateFrom || "All time"],
    ["Date to", filters.dateTo || "Present"],
    ["Sales grouping", filters.groupBy],
    [],
    ["Summary"],
    ["Metric", "Value"],
    ["Gross revenue (including GST)", report.revenue.totals.revenue],
    ["Revenue orders", report.revenue.totals.orders],
    ["Average order value", report.revenue.totals.averageOrderValue],
    ["All customers", report.overview.customers.totalCustomers],
    ["New customers in selected period", report.overview.customers.newCustomers],
    ["Total orders in selected period", report.overview.orders.totalOrders],
    ["Production jobs completed", report.overview.production.completedJobs],
    ["Average production turnaround (days)", report.overview.production.averageTurnaroundDays],
    [],
    ["Sales by period"],
    ["Period", "Orders", "Gross revenue"],
    ...report.revenue.series.map((row) => [row.period, row.orders, row.revenue]),
    [],
    ["Orders by status"],
    ["Status", "Orders", "Order total"],
    ...report.orders.statusBreakdown.map((row) => [statusLabel(row.status), row.count, row.total]),
    [],
    ["Production jobs by stage and status"],
    ["Stage", "Job status", "Jobs"],
    ...report.overview.production.stageBreakdown.map((row) => [row.stage, row.status, row.count]),
    [],
    ["Product performance"],
    ["Product", "Category", "Quantity", "Orders", "Gross revenue"],
    ...report.products.products.map((row) => [
      row.productName,
      row.categoryName,
      row.quantity,
      row.orders,
      row.revenue,
    ]),
    [],
    ["Category performance"],
    ["Category", "Quantity", "Orders", "Gross revenue"],
    ...report.products.categories.map((row) => [
      row.categoryName,
      row.quantity,
      row.orders,
      row.revenue,
    ]),
  ];

  const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `digital-heroes-report-${filters.dateFrom || "all"}-${filters.dateTo || "present"}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ReportsPage() {
  const [draftFilters, setDraftFilters] = useState<ReportFilters>(defaultFilters);
  const [appliedFilters, setAppliedFilters] = useState<ReportFilters>(defaultFilters);
  const [reports, setReports] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const filterQuery = queryString(appliedFilters, false);
    const groupedQuery = queryString(appliedFilters, true);

    void Promise.all([
      apiRequest<OverviewReport>(`/admin/reports/overview?${filterQuery}`),
      apiRequest<RevenueReport>(`/admin/reports/revenue?${groupedQuery}`),
      apiRequest<OrdersReport>(`/admin/reports/orders?${groupedQuery}`),
      apiRequest<ProductsReport>(`/admin/reports/products?${filterQuery}&limit=100`),
    ])
      .then(([overview, revenue, orders, products]) => {
        if (active) setReports({ overview, revenue, orders, products });
      })
      .catch((loadError: unknown) => {
        if (active) {
          setReports(null);
          setError(loadError instanceof Error ? loadError.message : "Reports could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedFilters, retryKey]);

  const salesChart = useMemo(
    () =>
      reports?.revenue.series.map((point) => ({
        label: periodLabel(point.period, appliedFilters.groupBy),
        value: Number(point.revenue),
      })) || [],
    [reports, appliedFilters.groupBy]
  );
  const categoryBars = useMemo(() => {
    if (!reports) return [];
    const rows = reports.products.categories;
    const total = rows.reduce((sum, item) => sum + Number(item.revenue), 0);
    return rows.slice(0, 6).map((item, index) => ({
      label: item.categoryName,
      value: total > 0 ? Math.round((Number(item.revenue) / total) * 100) : 0,
      color: categoryColors[index % categoryColors.length],
    }));
  }, [reports]);

  const applyFilters = () => {
    if (draftFilters.dateFrom && draftFilters.dateTo && draftFilters.dateFrom > draftFilters.dateTo) {
      setError("The start date must be on or before the end date.");
      return;
    }
    setError(null);
    setAppliedFilters({ ...draftFilters });
  };

  const orderCountFor = (statuses: string[]) =>
    reports?.orders.statusBreakdown
      .filter((row) => statuses.includes(row.status))
      .reduce((sum, row) => sum + row.count, 0) || 0;

  const orderVolumeRows = reports?.orders.series.slice(-8).reverse() || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Files & reports"
        title="Business reports"
        description="Live revenue, order, customer, product, and production performance from PostgreSQL."
        action={
          <Button
            variant="outline"
            disabled={!reports || loading}
            onClick={() => reports && downloadCsv(reports, appliedFilters)}
          >
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-end">
        <label className="flex-1 text-xs font-semibold text-slate-600">
          From
          <input
            type="date"
            value={draftFilters.dateFrom}
            max={draftFilters.dateTo || undefined}
            onChange={(event) => setDraftFilters((current) => ({ ...current, dateFrom: event.target.value }))}
            className="mt-1 block h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800"
          />
        </label>
        <label className="flex-1 text-xs font-semibold text-slate-600">
          To
          <input
            type="date"
            value={draftFilters.dateTo}
            min={draftFilters.dateFrom || undefined}
            onChange={(event) => setDraftFilters((current) => ({ ...current, dateTo: event.target.value }))}
            className="mt-1 block h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800"
          />
        </label>
        <label className="flex-1 text-xs font-semibold text-slate-600">
          Sales interval
          <select
            value={draftFilters.groupBy}
            onChange={(event) => setDraftFilters((current) => ({ ...current, groupBy: event.target.value as GroupBy }))}
            className="mt-1 block h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800"
          >
            <option value="day">Daily</option>
            <option value="week">Weekly</option>
            <option value="month">Monthly</option>
          </select>
        </label>
        <Button onClick={applyFilters} disabled={loading}>
          Apply filters
        </Button>
      </section>

      {error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          {!reports ? (
            <button type="button" onClick={() => setRetryKey((current) => current + 1)} className="font-semibold underline">
              Retry
            </button>
          ) : null}
        </div>
      ) : null}

      {loading && !reports ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading live reports…
        </div>
      ) : null}

      {reports ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Gross revenue · incl. GST"
              value={formatCurrency(reports.revenue.totals.revenue)}
              caption={`${reports.revenue.totals.orders} paid orders`}
              icon={BarChart3}
              tone="emerald"
            />
            <StatCard
              label="Average order value"
              value={formatCurrency(reports.revenue.totals.averageOrderValue)}
              caption="Paid order total"
              icon={ShoppingBag}
              tone="brand"
            />
            <StatCard
              label="Total orders"
              value={String(reports.overview.orders.totalOrders)}
              caption={`${reports.overview.orders.paidOrders} paid or fulfilled`}
              icon={Package}
              tone="violet"
            />
            <StatCard
              label="New customers"
              value={String(reports.overview.customers.newCustomers)}
              caption={`${reports.overview.customers.totalCustomers} total customers`}
              icon={Users}
              tone="amber"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Pending payment" value={String(orderCountFor(["pending_payment"]))} icon={ShoppingBag} tone="amber" />
            <StatCard label="Completed orders" value={String(orderCountFor(["delivered"]))} icon={Package} tone="emerald" />
            <StatCard
              label="Cancelled / refunded"
              value={String(orderCountFor(["cancelled", "refunded"]))}
              icon={ShoppingBag}
              tone="rose"
            />
            <StatCard
              label="Jobs completed"
              value={String(reports.overview.production.completedJobs)}
              caption={`${reports.overview.production.averageTurnaroundDays.toFixed(1)} day average`}
              icon={Factory}
              tone="sky"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Sales by {appliedFilters.groupBy}</h2>
                  <p className="text-xs text-slate-500">
                    Gross order totals including GST · {appliedFilters.dateFrom ? formatDate(appliedFilters.dateFrom) : "All time"} – {appliedFilters.dateTo ? formatDate(appliedFilters.dateTo) : "Present"}
                  </p>
                </div>
                <span className="text-sm font-bold text-slate-900">
                  {formatCurrency(reports.revenue.totals.revenue)}
                </span>
              </div>
              <div className="mt-4">
                {salesChart.length ? (
                  <RevenueChart data={salesChart} id="reports-revenue-live" />
                ) : (
                  <p className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">
                    No paid sales in the selected date range.
                  </p>
                )}
              </div>
              {orderVolumeRows.length ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[380px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-500">
                        <th className="py-2 font-semibold">Period</th>
                        <th className="py-2 font-semibold">Orders</th>
                        <th className="py-2 text-right font-semibold">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reports.revenue.series.slice(-8).reverse().map((row) => (
                        <tr key={row.period}>
                          <td className="py-2 text-slate-600">{periodLabel(row.period, appliedFilters.groupBy)}</td>
                          <td className="py-2 text-slate-600">{row.orders}</td>
                          <td className="py-2 text-right font-semibold text-slate-800">{formatCurrency(row.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">Category sales mix</h2>
              <p className="text-xs text-slate-500">Share of paid product revenue</p>
              <div className="mt-5">
                {categoryBars.length ? (
                  <CategoryBars data={categoryBars} />
                ) : (
                  <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">No category sales in this period.</p>
                )}
              </div>
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-bold text-slate-900">Orders by status</h2>
                <p className="text-xs text-slate-500">Includes pending, completed, cancelled, and refunded orders.</p>
              </div>
              {reports.orders.statusBreakdown.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[420px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase text-slate-500">
                        <th className="px-5 py-2.5 font-semibold">Status</th>
                        <th className="px-5 py-2.5 font-semibold">Orders</th>
                        <th className="px-5 py-2.5 text-right font-semibold">Order total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reports.orders.statusBreakdown.map((row) => (
                        <tr key={row.status}>
                          <td className="px-5 py-3"><StatusBadge status={statusLabel(row.status)} /></td>
                          <td className="px-5 py-3 text-slate-600">{row.count}</td>
                          <td className="px-5 py-3 text-right font-semibold text-slate-800">{formatCurrency(row.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="p-5 text-sm text-slate-500">No orders in the selected date range.</p>
              )}
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-bold text-slate-900">Production performance</h2>
                <p className="text-xs text-slate-500">
                  {reports.overview.production.totalJobs} jobs · {reports.overview.production.onHoldJobs} on hold · {reports.overview.production.cancelledJobs} cancelled
                </p>
              </div>
              {reports.overview.production.stageBreakdown.length ? (
                <div className="divide-y divide-slate-100">
                  {reports.overview.production.stageBreakdown.map((row) => (
                    <div key={`${row.stage}:${row.status}`} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={row.stage.replaceAll("_", " ")} />
                        <span className="text-xs text-slate-500">{row.status.replaceAll("_", " ")}</span>
                      </div>
                      <span className="text-sm font-bold text-slate-900">{row.count}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="p-5 text-sm text-slate-500">No production jobs in the selected date range.</p>
              )}
            </section>
          </div>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-slate-900">Product sales performance</h2>
              <p className="text-xs text-slate-500">Ranked by revenue from paid and fulfilled orders.</p>
            </div>
            {reports.products.products.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                      <th className="px-5 py-3 font-semibold">Product</th>
                      <th className="px-5 py-3 font-semibold">Category</th>
                      <th className="px-5 py-3 font-semibold">Units</th>
                      <th className="px-5 py-3 font-semibold">Orders</th>
                      <th className="px-5 py-3 text-right font-semibold">Gross revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reports.products.products.map((product) => (
                      <tr key={product.productId || product.productName} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-medium text-slate-900">{product.productName}</td>
                        <td className="px-5 py-3 text-slate-600">{product.categoryName}</td>
                        <td className="px-5 py-3 text-slate-600">{product.quantity}</td>
                        <td className="px-5 py-3 text-slate-600">{product.orders}</td>
                        <td className="px-5 py-3 text-right font-semibold text-slate-900">{formatCurrency(product.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-5 text-sm text-slate-500">No product sales in the selected date range.</p>
            )}
          </section>

          {loading ? (
            <p role="status" className="text-center text-xs text-slate-500">Updating report data…</p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

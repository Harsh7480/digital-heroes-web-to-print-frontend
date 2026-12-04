"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  DollarSign,
  Factory,
  FileCheck2,
  LoaderCircle,
  Package,
  Palette,
  RefreshCw,
  ShoppingBag,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { AdminNotificationFeed } from "@/components/dashboard/admin-notification-feed";
import { RevenueChart, CategoryBars } from "@/components/dashboard/charts";
import { buttonClasses } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/store/auth-context";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";

interface DashboardResponse {
  customers: {
    total: number;
    active: number;
    newLast30Days: number;
  };
  orders: {
    totalOrders: number;
    pendingPayment: number;
    activeOrders: number;
    delivered: number;
    cancelled: number;
    revenue: number;
    revenueMtd: number;
    revenuePreviousMonth: number;
    averageOrderValue: number;
    ordersThisMonth: number;
    ordersPreviousMonth: number;
  };
  designs: { total: number };
  proofs: {
    awaitingApproval: number;
    changesRequested: number;
    approved: number;
  };
  production: {
    stageCounts: Record<string, number>;
    jobStatusCounts: Record<string, number>;
    activeJobsCount: number;
    onHoldJobs: number;
    completedJobs: number;
    cancelledJobs: number;
    activeJobs: {
      id: string;
      stage: string;
      progress: number;
      orderNumber: string;
      productName: string;
    }[];
  };
  proofQueue: {
    id: string;
    orderId: string;
    orderNumber: string;
    version: number;
    status: string;
    createdAt: string;
    customerName: string;
    itemName: string;
  }[];
  recentOrders: {
    id: string;
    orderNumber: string;
    status: string;
    productionStage: string;
    total: number | string;
    currency: string;
    createdAt: string;
    customerName: string;
    firstProductName: string;
    itemCount: number;
  }[];
  revenueTrend: { period: string; revenue: number; orders: number }[];
  categorySales: {
    categoryName: string;
    revenue: number;
    quantity: number;
  }[];
  currency: string;
}

const categoryColors = [
  "#f59e0b",
  "#ef4444",
  "#059669",
  "#7c3aed",
  "#b45309",
  "#06b6d4",
];

function titleCase(value: string) {
  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard data">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-32 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200 lg:col-span-2" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
      <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200 lg:col-span-2" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    </div>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
      {children}
    </p>
  );
}

export default function AdminOverviewPage() {
  const { user, ready } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setDashboard(await apiRequest<DashboardResponse>("/admin/dashboard"));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load the admin dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready || user?.role !== "admin") return;
    void loadDashboard();
  }, [ready, user?.role, loadDashboard]);

  const revenueChartData = useMemo(
    () =>
      dashboard?.revenueTrend.map((point) => {
        const [year, month] = point.period.split("-").map(Number);
        return {
          label: new Date(year, month - 1, 1).toLocaleDateString("en-US", {
            month: "short",
          }),
          value: point.revenue,
        };
      }) ?? [],
    [dashboard]
  );
  const hasRevenue = revenueChartData.some((point) => point.value > 0);

  const categoryTotal =
    dashboard?.categorySales.reduce((sum, item) => sum + item.revenue, 0) ?? 0;
  const categoryChartData =
    dashboard?.categorySales.map((item, index) => ({
      label: item.categoryName,
      value:
        categoryTotal > 0
          ? Math.round((item.revenue / categoryTotal) * 100)
          : 0,
      color: categoryColors[index % categoryColors.length],
    })) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Operations dashboard"
        description="Live view of revenue, production load and everything waiting on your team."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadDashboard()}
              disabled={loading || !ready || user?.role !== "admin"}
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              {loading ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Refresh
            </button>
            <Link
              href="/admin/production"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <Factory className="h-4 w-4" /> Production board
            </Link>
            <Link href="/admin/orders" className={buttonClasses({ size: "md" })}>
              <ShoppingBag className="h-4 w-4" /> All orders
            </Link>
          </div>
        }
      />

      <AdminNotificationFeed />

      {loading && !dashboard ? <DashboardSkeleton /> : null}

      {error ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={loading}
            className={buttonClasses({ variant: "outline", size: "sm" })}
          >
            Try again
          </button>
        </div>
      ) : null}

      {dashboard ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Revenue (MTD)"
              value={formatCurrency(dashboard.orders.revenueMtd)}
              icon={DollarSign}
              tone="emerald"
              caption="paid orders this month"
            />
            <StatCard
              label="Orders this month"
              value={formatNumber(dashboard.orders.ordersThisMonth)}
              icon={ShoppingBag}
              tone="brand"
              caption={`${formatNumber(dashboard.orders.pendingPayment)} pending payment`}
            />
            <StatCard
              label="Customers"
              value={formatNumber(dashboard.customers.active)}
              icon={Users}
              tone="violet"
              caption={`${formatNumber(dashboard.customers.total)} total accounts`}
            />
            <StatCard
              label="Saved designs"
              value={formatNumber(dashboard.designs.total)}
              icon={Palette}
              tone="amber"
              caption="not deleted"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Revenue trend</h2>
                <p className="text-xs text-slate-500">
                  Paid orders over the last six months
                </p>
              </div>
              <div className="mt-4">
                {hasRevenue ? (
                  <RevenueChart data={revenueChartData} id="admin-revenue" />
                ) : (
                  <EmptyState>
                    No paid revenue was recorded in the last six months.
                  </EmptyState>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">Sales by category</h2>
              <p className="text-xs text-slate-500">
                Paid revenue share this quarter
              </p>
              <div className="mt-5">
                {categoryChartData.length ? (
                  <CategoryBars data={categoryChartData} />
                ) : (
                  <EmptyState>
                    No paid product sales have been recorded this quarter.
                  </EmptyState>
                )}
              </div>
              <Link
                href="/admin/reports"
                className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
              >
                View full report <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Production pipeline</h2>
                <p className="text-xs text-slate-500">
                  {formatNumber(dashboard.production.activeJobsCount)} active ·{" "}
                  {formatNumber(dashboard.production.onHoldJobs)} on hold ·{" "}
                  {formatNumber(dashboard.production.completedJobs)} completed
                </p>
              </div>
              <Link
                href="/admin/production"
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Open board
              </Link>
            </div>
            {Object.keys(dashboard.production.stageCounts).length ? (
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {Object.entries(dashboard.production.stageCounts).map(
                  ([stage, count]) => (
                    <div
                      key={stage}
                      className="rounded-xl bg-slate-50 p-3 text-center ring-1 ring-inset ring-slate-100"
                    >
                      <p className="text-lg font-black text-slate-900">
                        {formatNumber(count)}
                      </p>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        {titleCase(stage)}
                      </p>
                    </div>
                  )
                )}
              </div>
            ) : (
              <div className="mt-4">
                <EmptyState>No production jobs are currently recorded.</EmptyState>
              </div>
            )}
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-bold text-slate-900">Recent orders</h2>
                <Link
                  href="/admin/orders"
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  View all
                </Link>
              </div>
              {dashboard.recentOrders.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                        <th className="px-5 py-2.5 font-semibold">Order</th>
                        <th className="px-5 py-2.5 font-semibold">Customer / product</th>
                        <th className="px-5 py-2.5 font-semibold">Date</th>
                        <th className="px-5 py-2.5 font-semibold">Total</th>
                        <th className="px-5 py-2.5 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dashboard.recentOrders.slice(0, 5).map((order) => (
                        <tr key={order.id} className="hover:bg-slate-50">
                          <td className="whitespace-nowrap px-5 py-3 font-mono text-xs font-semibold text-slate-800">
                            {order.orderNumber}
                          </td>
                          <td className="px-5 py-3">
                            <p className="font-medium text-slate-900">
                              {order.customerName}
                            </p>
                            <p className="max-w-[200px] truncate text-xs text-slate-400">
                              {order.firstProductName}
                              {order.itemCount > 1
                                ? ` + ${order.itemCount - 1} more`
                                : ""}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                            {formatDate(order.createdAt)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 font-semibold text-slate-900">
                            {formatCurrency(Number(order.total))}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3">
                            <StatusBadge status={titleCase(order.status)} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-5">
                  <EmptyState>No orders have been placed yet.</EmptyState>
                </div>
              )}
            </section>

            <div className="space-y-4">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <FileCheck2 className="h-4 w-4 text-brand-600" /> Proof queue
                  </h2>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                    {formatNumber(dashboard.proofs.awaitingApproval)}
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  {dashboard.proofQueue.map((proof) => (
                    <Link
                      key={proof.id}
                      href="/admin/proofs"
                      className="block rounded-xl border border-slate-100 p-3 transition hover:border-brand-200 hover:bg-brand-50/40"
                    >
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {proof.itemName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {proof.customerName} · {proof.orderNumber} · v{proof.version}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        Submitted {formatDate(proof.createdAt)}
                      </p>
                    </Link>
                  ))}
                  {!dashboard.proofQueue.length ? (
                    <EmptyState>No proofs are awaiting customer approval.</EmptyState>
                  ) : null}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Package className="h-4 w-4 text-brand-600" /> Active jobs
                  </h2>
                  <span className="text-xs text-slate-400">
                    {formatNumber(dashboard.production.activeJobsCount)}
                  </span>
                </div>
                {dashboard.production.activeJobs.length ? (
                  <div className="mt-3 space-y-3">
                    {dashboard.production.activeJobs.map((job) => (
                      <div key={job.id}>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-medium text-slate-700">
                            {job.productName} · {job.orderNumber}
                          </span>
                          <span className="shrink-0 font-bold text-slate-900">
                            {job.progress}%
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-500"
                            style={{
                              width: `${Math.min(100, Math.max(0, job.progress))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-3">
                    <EmptyState>No active production jobs.</EmptyState>
                  </div>
                )}
                <Link
                  href="/admin/production"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                >
                  Manage jobs <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </section>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

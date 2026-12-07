"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Factory,
  FileCheck2,
  LoaderCircle,
  Palette,
  Plus,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/store/auth-context";
import { formatCurrency, formatDate } from "@/lib/utils";

interface DashboardDesign {
  id: string;
  name: string;
  productName: string | null;
  updatedAt: string;
}

interface DashboardSummary {
  totalOrders: number;
  pendingPayment: number;
  inProduction: number;
  delivered: number;
  totalSpent: number;
  savedDesigns: number;
  activeProofs: number;
  activeProductionJobs: number;
  unreadNotifications: number;
}

interface RecentOrder {
  id: string;
  orderNumber: string;
  status: string;
  productionStage: string;
  total: number | string;
  currency: string;
  createdAt: string;
  firstProductName?: string;
  itemCount?: number;
}

interface CustomerDashboardResponse {
  summary: DashboardSummary;
  recentOrders: RecentOrder[];
}

function orderStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending_payment: "Payment Due",
    paid: "Paid",
    in_production: "In Production",
    shipped: "Shipped",
    delivered: "Delivered",
    cancellation_requested: "Cancellation Requested",
    cancelled: "Cancelled",
    refunded: "Refunded",
  };
  return labels[status] || status.replaceAll("_", " ");
}

export default function CustomerOverviewPage() {
  const { user, ready } = useAuth();
  const [dashboard, setDashboard] = useState<CustomerDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [myDesigns, setMyDesigns] = useState<DashboardDesign[]>([]);
  const [designsLoading, setDesignsLoading] = useState(true);
  const [designError, setDesignError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setDashboard(await apiRequest<CustomerDashboardResponse>("/customer/dashboard"));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load your dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!user || user.role !== "customer") {
      setDashboard(null);
      setLoading(false);
      return;
    }
    void loadDashboard();
  }, [ready, user, loadDashboard, reloadKey]);

  useEffect(() => {
    if (!ready) return;
    if (!user || user.role !== "customer") {
      setMyDesigns([]);
      setDesignError(null);
      setDesignsLoading(false);
      return;
    }

    let active = true;
    setDesignsLoading(true);
    setDesignError(null);
    void apiRequest<DashboardDesign[]>("/designs?limit=3")
      .then((result) => {
        if (active) setMyDesigns(result);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setDesignError(
          loadError instanceof Error ? loadError.message : "Could not load saved designs."
        );
      })
      .finally(() => {
        if (active) setDesignsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user, reloadKey]);

  const name = user?.name ?? "there";
  const summary = dashboard?.summary;
  const recentOrders = dashboard?.recentOrders ?? [];
  const latestOrder = recentOrders[0];

  const quickActions = [
    { href: "/products", label: "New order", icon: Plus, tone: "bg-brand-600 text-white" },
    { href: "/design-studio", label: "Design studio", icon: Palette, tone: "bg-violet-100 text-violet-700" },
    { href: "/dashboard/orders", label: "Reorder", icon: ShoppingBag, tone: "bg-sky-100 text-sky-700" },
    { href: "/dashboard/invoices", label: "Invoices", icon: Receipt, tone: "bg-amber-100 text-amber-700" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${name.split(" ")[0]}`}
        description="Here's what's happening with your print orders, proofs and saved artwork."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setReloadKey((current) => current + 1)}
              disabled={loading || !ready || user?.role !== "customer"}
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              {loading ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Refresh
            </button>
            <Link href="/products" className={buttonClasses({ size: "md" })}>
              <Plus className="h-4 w-4" /> Start a new order
            </Link>
          </div>
        }
      />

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

      {loading && !dashboard ? (
        <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard data">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-32 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
          <div className="grid gap-6 xl:grid-cols-3">
            <div className="h-72 animate-pulse rounded-2xl bg-slate-200 xl:col-span-2" />
            <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
          </div>
        </div>
      ) : null}

      {summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total orders"
              value={String(summary.totalOrders)}
              icon={ShoppingBag}
              caption={
                summary.pendingPayment
                  ? `${summary.pendingPayment} awaiting payment`
                  : `${summary.delivered} delivered`
              }
              tone="brand"
            />
            <StatCard
              label="In production"
              value={String(summary.inProduction)}
              icon={Factory}
              caption={`${summary.activeProductionJobs} active production job${summary.activeProductionJobs === 1 ? "" : "s"}`}
              tone="violet"
            />
            <StatCard
              label="Awaiting proofs"
              value={String(summary.activeProofs)}
              icon={FileCheck2}
              caption="Need your approval"
              tone="amber"
            />
            <StatCard
              label="Total spent"
              value={formatCurrency(summary.totalSpent)}
              icon={Wallet}
              caption="Lifetime paid orders"
              tone="emerald"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <div className="space-y-6 xl:col-span-2">
              <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <h2 className="text-sm font-bold text-slate-900">Recent orders</h2>
                  <Link href="/dashboard/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline">
                    View all <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                {recentOrders.length === 0 ? (
                  <div className="p-5">
                    <EmptyState
                      icon={ShoppingBag}
                      title="No orders yet"
                      description="Your print orders will appear here once you place your first order."
                      action={
                        <Link href="/products" className={buttonClasses({ size: "sm" })}>
                          Browse products
                        </Link>
                      }
                    />
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {recentOrders.slice(0, 4).map((order) => (
                      <Link
                        key={order.id}
                        href={`/dashboard/orders/${order.id}`}
                        className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                      >
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                          <ShoppingBag className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {order.firstProductName || "Print order"}
                            {order.itemCount && order.itemCount > 1
                              ? ` + ${order.itemCount - 1} more`
                              : ""}
                          </p>
                          <p className="text-xs text-slate-500">
                            <span className="font-mono">{order.orderNumber}</span> - {formatDate(order.createdAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-slate-900">
                            {formatCurrency(Number(order.total))}
                          </p>
                          <StatusBadge status={orderStatusLabel(order.status)} className="mt-1 text-[10px]" />
                        </div>
                        <ChevronRight className="hidden h-4 w-4 text-slate-300 sm:block" />
                      </Link>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">Saved designs</h2>
                  <Link href="/dashboard/designs" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline">
                    Manage <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                {designError ? (
                  <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
                    {designError}
                  </p>
                ) : designsLoading ? (
                  <p className="mt-4 py-6 text-center text-xs text-slate-500">Loading saved designs...</p>
                ) : myDesigns.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      icon={Palette}
                      title="No saved designs"
                      description="Create artwork in the design studio and save it here for quick reordering."
                      action={
                        <Link href="/design-studio" className={buttonClasses({ size: "sm" })}>
                          Open studio
                        </Link>
                      }
                    />
                  </div>
                ) : (
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {myDesigns.slice(0, 3).map((design) => (
                      <Link
                        key={design.id}
                        href={`/design-studio?designId=${encodeURIComponent(design.id)}`}
                        className="group overflow-hidden rounded-xl border border-slate-200"
                      >
                        <div className="relative grid aspect-[4/3] place-items-center bg-gradient-to-br from-brand-600 to-accent-500">
                          <Sparkles className="h-6 w-6 text-white/70" />
                        </div>
                        <div className="p-2.5">
                          <p className="truncate text-xs font-semibold text-slate-900">{design.name}</p>
                          <p className="truncate text-[10px] text-slate-500">{design.productName || "No product selected"}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-bold text-slate-900">Quick actions</h2>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {quickActions.map((action) => (
                    <Link
                      key={action.label}
                      href={action.href}
                      className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 transition hover:border-brand-200 hover:bg-slate-50"
                    >
                      <span className={`grid h-8 w-8 place-items-center rounded-lg ${action.tone}`}>
                        <action.icon className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-semibold text-slate-700">{action.label}</span>
                    </Link>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-100 text-amber-700">
                    <FileCheck2 className="h-4 w-4" />
                  </span>
                  <h2 className="text-sm font-bold text-slate-900">Action needed</h2>
                </div>
                {summary.activeProofs > 0 ? (
                  <div className="mt-3">
                    <p className="text-sm font-semibold text-slate-900">
                      {summary.activeProofs} proof{summary.activeProofs > 1 ? "s" : ""} awaiting approval
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Review your proof{summary.activeProofs > 1 ? "s" : ""} before production begins.
                    </p>
                    <Link href="/dashboard/proofs" className={buttonClasses({ variant: "dark", size: "sm", className: "mt-3 w-full" })}>
                      Review proof
                    </Link>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">You&apos;re all caught up. No proofs need attention.</p>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-bold text-slate-900">Your account</h2>
                <div className="mt-3 flex items-center gap-3">
                  <Avatar name={user?.name ?? "Customer"} color={user?.avatarColor ?? "#f97316"} size="lg" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{user?.name ?? "Customer"}</p>
                    <p className="truncate text-xs text-slate-500">
                      {user?.email ?? "No email available"}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                      {user?.company || "Customer account"}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                  <Clock className="h-4 w-4 text-brand-600" />
                  {latestOrder ? (
                    <>Last order {formatDate(latestOrder.createdAt)}</>
                  ) : (
                    <>No orders placed yet</>
                  )}
                </div>
                <Link href="/dashboard/profile" className={buttonClasses({ variant: "outline", size: "sm", className: "mt-3 w-full" })}>
                  Edit profile
                </Link>
              </section>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

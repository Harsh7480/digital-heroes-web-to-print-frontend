"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search, ShoppingBag } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { ReorderButton } from "@/components/dashboard/reorder-button";
import { buttonClasses } from "@/components/ui/button";
import { useAuth } from "@/lib/store/auth-context";
import { apiRequest } from "@/lib/api";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const tabs = ["All", "Payment Due", "Processing", "In Production", "Shipped", "Delivered", "Cancelled"] as const;
const pageSize = 20;

interface BackendOrderItem {
  productName?: string;
  quantity: number;
}

interface OrderPayment {
  provider: string;
  status: string;
}

interface BackendOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  productionStage: string;
  total: number | string;
  items: BackendOrderItem[];
  payment: OrderPayment | null;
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

function productionStageLabel(stage: string): string {
  const labels: Record<string, string> = {
    quote: "Awaiting Payment",
    order: "Awaiting Review",
    artwork: "Artwork Review",
    proof: "Proof Review",
    production: "In Production",
    awaiting_review: "Awaiting Review",
    awaiting_proof_approval: "Awaiting Proof Approval",
    ready_for_production: "Ready for Production",
    in_production: "In Production",
    quality_check: "Quality Check",
    ready_for_dispatch: "Ready for Dispatch",
    dispatched: "Dispatched",
    completed: "Completed",
  };
  return labels[stage] || stage.replaceAll("_", " ");
}

function matchesTab(order: BackendOrder, tab: (typeof tabs)[number]): boolean {
  if (tab === "All") return true;
  if (tab === "Payment Due") return order.status === "pending_payment";
  if (tab === "Processing") {
    return ["paid", "cancellation_requested"].includes(order.status);
  }
  if (tab === "Cancelled") return ["cancelled", "refunded"].includes(order.status);
  return orderStatusLabel(order.status) === tab;
}

export default function CustomerOrdersPage() {
  const { user, ready } = useAuth();
  const [orders, setOrders] = useState<BackendOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<(typeof tabs)[number]>("All");
  const [search, setSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!user || user.role !== "customer") {
      setOrders([]);
      setError("Sign in with a customer account to view your orders.");
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    void apiRequest<BackendOrder[]>(`/orders?page=1&limit=${pageSize}`)
      .then((result) => {
        if (active) {
          setOrders(result);
          setCurrentPage(1);
          setHasMore(result.length === pageSize);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Orders could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user, reloadKey]);

  const filteredOrders = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (!matchesTab(order, tab)) return false;
      if (!normalized) return true;
      return (
        order.orderNumber.toLowerCase().includes(normalized) ||
        order.items.some((item) => (item.productName || "").toLowerCase().includes(normalized))
      );
    });
  }, [orders, search, tab]);

  const loadMoreOrders = async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    setError(null);
    const nextPage = currentPage + 1;
    try {
      const result = await apiRequest<BackendOrder[]>(
        `/orders?page=${nextPage}&limit=${pageSize}`
      );
      setOrders((current) => {
        const existingIds = new Set(current.map((order) => order.id));
        return [...current, ...result.filter((order) => !existingIds.has(order.id))];
      });
      setCurrentPage(nextPage);
      setHasMore(result.length === pageSize);
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : "More orders could not be loaded.");
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My orders"
        title="Order history"
        description="Track payment and production progress, review proofs, and reorder at current prices."
        action={
          <Link href="/products" className={buttonClasses({ size: "md" })}>
            <ShoppingBag className="h-4 w-4" /> New order
          </Link>
        }
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center">
        <div className="flex flex-1 gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={cn(
                "shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                tab === item ? "bg-brand-600 text-white" : "text-slate-500 hover:bg-slate-100"
              )}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search orders…"
            className="h-9 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500 lg:w-60"
          />
        </div>
      </div>

      {error && orders.length > 0 ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
          {hasMore ? (
            <button type="button" onClick={() => void loadMoreOrders()} className="ml-2 font-semibold underline">
              Try loading again
            </button>
          ) : null}
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading your orders…
        </div>
      ) : error && orders.length === 0 ? (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
          <p>{error}</p>
          {user?.role === "customer" ? (
            <button
              type="button"
              onClick={() => setReloadKey((current) => current + 1)}
              className="mt-3 font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          ) : !user ? (
            <Link href="/login" className="mt-3 inline-block font-semibold underline underline-offset-2">
              Sign in
            </Link>
          ) : null}
        </div>
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={orders.length ? "No matching orders" : "No orders yet"}
          description={
            orders.length
              ? "Try a different search or status filter."
              : "Orders you place will appear here with payment and production updates."
          }
          action={
            !orders.length ? (
              <Link href="/products" className={buttonClasses({ size: "sm" })}>
                Browse products
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Products / quantity</th>
                  <th className="px-5 py-3 font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Payment</th>
                  <th className="px-5 py-3 font-semibold">Production</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="transition hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <Link
                        href={`/dashboard/orders/${order.id}`}
                        className="font-mono text-xs font-semibold text-brand-700 hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="max-w-[260px] px-5 py-3.5">
                      <p className="truncate font-medium text-slate-800">
                        {order.items.map((item) => item.productName || "Print product").join(", ")}
                      </p>
                      <p className="text-xs text-slate-400">
                        {order.items.reduce((sum, item) => sum + item.quantity, 0)} units
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-bold text-slate-900">
                      {formatCurrency(Number(order.total))}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <StatusBadge status={orderStatusLabel(order.payment?.status || "unavailable")} />
                      <p className="mt-1 text-xs text-slate-500">
                        {order.payment?.provider === "cod"
                          ? "Cash on delivery"
                          : order.payment?.provider || "Method unavailable"}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <StatusBadge status={productionStageLabel(order.productionStage)} />
                      <p className="mt-1 text-xs text-slate-500">{orderStatusLabel(order.status)}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <ReorderButton orderId={order.id} />
                        <Link
                          href={`/dashboard/orders/${order.id}`}
                          className={buttonClasses({ variant: "ghost", size: "sm" })}
                          aria-label={`View order ${order.orderNumber}`}
                        >
                          Details <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            <span>Showing {filteredOrders.length} matching orders · {orders.length} loaded</span>
            {hasMore ? (
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void loadMoreOrders()}
                className="font-semibold text-brand-700 hover:underline disabled:opacity-50"
              >
                {loadingMore ? "Loading older orders…" : "Load older orders"}
              </button>
            ) : null}
          </div>
        </div>
      )}
      {!loading && hasMore && filteredOrders.length === 0 ? (
        <div className="text-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void loadMoreOrders()}
            className="text-sm font-semibold text-brand-700 hover:underline disabled:opacity-50"
          >
            {loadingMore ? "Loading older orders…" : "Search older orders"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

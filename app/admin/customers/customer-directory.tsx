"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";

const PAGE_SIZE = 20;
const accountStatuses = ["active", "inactive", "suspended"] as const;
type CustomerStatus = (typeof accountStatuses)[number];
type StatusFilter = "all" | CustomerStatus;

interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  company: string | null;
  phone: string | null;
  status: CustomerStatus;
  avatarColor: string;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

interface CustomerOrder {
  id: string;
  orderNumber: string;
  status: string;
  productionStage: string;
  total: number;
  currency: string;
  createdAt: string;
}

interface CustomerDetails extends Omit<AdminCustomer, "orderCount" | "totalSpent"> {
  role: "customer";
  updatedAt: string;
  orderSummary: {
    totalOrders: number;
    totalSpent: number;
  };
  recentOrders: CustomerOrder[];
  savedDesigns: number;
  proofs: {
    total: number;
    awaiting_approval: number;
  };
}

const statusLabels: Record<StatusFilter, string> = {
  all: "All",
  active: "Active",
  inactive: "Inactive",
  suspended: "Suspended",
};

function titleStatus(status: string): string {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statusTone(status: CustomerStatus): string {
  if (status === "active") return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (status === "suspended") return "bg-rose-50 text-rose-700 ring-rose-200";
  return "bg-slate-100 text-slate-600 ring-slate-200";
}

export default function CustomerDirectory() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [details, setDetails] = useState<CustomerDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [detailsRefreshKey, setDetailsRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (query.trim()) params.set("search", query.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);

      try {
        const result = await apiRequest<AdminCustomer[]>(
          `/admin/customers?${params.toString()}`
        );
        if (active) {
          setCustomers(result);
          setHasMore(result.length === PAGE_SIZE);
          if (result.length === 0 && page > 1) setPage((current) => current - 1);
        }
      } catch (loadError: unknown) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Customers could not be loaded."
          );
          setCustomers([]);
          setHasMore(false);
        }
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, query, refreshKey, statusFilter]);

  useEffect(() => {
    if (!selectedId) {
      setDetails(null);
      setDetailsError(null);
      return;
    }

    let active = true;
    setDetailsLoading(true);
    setDetailsError(null);
    apiRequest<CustomerDetails>(`/admin/customers/${encodeURIComponent(selectedId)}`)
      .then((result) => {
        if (active) setDetails(result);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setDetailsError(
            loadError instanceof Error
              ? loadError.message
              : "Customer details could not be loaded."
          );
          setDetails(null);
        }
      })
      .finally(() => {
        if (active) setDetailsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedId, detailsRefreshKey]);

  const pageOrderCount = useMemo(
    () => customers.reduce((sum, customer) => sum + Number(customer.orderCount || 0), 0),
    [customers]
  );
  const pagePaidTotal = useMemo(
    () => customers.reduce((sum, customer) => sum + Number(customer.totalSpent || 0), 0),
    [customers]
  );
  const pageActiveCount = useMemo(
    () => customers.filter((customer) => customer.status === "active").length,
    [customers]
  );
  const selectedSummary = details?.orderSummary;

  const refresh = () => {
    setRefreshing(true);
    setRefreshKey((current) => current + 1);
  };

  const changeStatus = async (customer: AdminCustomer, nextStatus: CustomerStatus) => {
    if (customer.status === nextStatus) return;
    const consequence =
      nextStatus === "active"
        ? ""
        : " Existing refresh sessions for this account will be revoked.";
    if (
      !window.confirm(
        `Change ${customer.name}'s account status from ${statusLabels[customer.status]} to ${statusLabels[nextStatus]}?${consequence}`
      )
    ) {
      return;
    }

    setBusyId(customer.id);
    setMutationError(null);
    setNotice(null);
    try {
      await apiRequest(`/admin/customers/${encodeURIComponent(customer.id)}/status`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      setNotice(`${customer.name}'s account is now ${statusLabels[nextStatus]}.`);
      setPage(1);
      setRefreshKey((current) => current + 1);
      if (selectedId === customer.id) {
        setDetailsRefreshKey((current) => current + 1);
      }
    } catch (updateError: unknown) {
      setMutationError(
        updateError instanceof Error
          ? updateError.message
          : "Customer status could not be updated."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customers"
        title="Customer directory"
        description="Review registered customer accounts, their order summaries, and supported account statuses."
        action={
          <Button variant="outline" onClick={refresh} disabled={loading || refreshing}>
            {refreshing ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Refresh
          </Button>
        }
      />

      {error || mutationError ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{mutationError || error}</span>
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Customers on page"
          value={loading ? "—" : formatNumber(customers.length)}
          icon={Users}
          tone="brand"
        />
        <StatCard
          label="Active on page"
          value={loading ? "—" : formatNumber(pageActiveCount)}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Orders on page"
          value={loading ? "—" : formatNumber(pageOrderCount)}
          icon={ShoppingBag}
          tone="violet"
        />
        <StatCard
          label="Paid-order total"
          value={loading ? "—" : formatCurrency(pagePaidTotal)}
          icon={ShoppingBag}
          tone="amber"
          caption="for customers on this page"
        />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search customers by name, email, or phone</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, or phone…"
            className="h-10 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500"
          />
        </label>
        <div className="flex flex-wrap gap-1" aria-label="Filter customers by account status">
          {(Object.keys(statusLabels) as StatusFilter[]).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter(status);
                setPage(1);
              }}
              aria-pressed={statusFilter === status}
              className={
                statusFilter === status
                  ? "rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white"
                  : "rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100"
              }
            >
              {statusLabels[status]}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Loading customers">
          <div className="space-y-4">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        </div>
      ) : error && customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Customers could not be loaded"
          description={error}
          action={
            <Button onClick={refresh} disabled={refreshing}>
              Try again
            </Button>
          }
        />
      ) : customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title={query || statusFilter !== "all" ? "No customers match" : "No customers yet"}
          description={
            query || statusFilter !== "all"
              ? "Try another search term or account status."
              : "Registered customer accounts will appear here."
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Contact</th>
                  <th className="px-5 py-3 font-semibold">Orders</th>
                  <th className="px-5 py-3 font-semibold">Paid-order total</th>
                  <th className="px-5 py-3 font-semibold">Registered</th>
                  <th className="px-5 py-3 font-semibold">Account status</th>
                  <th className="px-5 py-3 text-right font-semibold">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((customer) => (
                  <tr key={customer.id} className="transition hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={customer.name} color={customer.avatarColor} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">{customer.name}</p>
                          <p className="truncate text-xs text-slate-400">
                            {customer.company || "Individual account"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <p className="truncate text-slate-700">{customer.email}</p>
                      <p className="text-xs text-slate-500">{customer.phone || "No phone recorded"}</p>
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-700">
                      {formatNumber(Number(customer.orderCount) || 0)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-bold text-slate-900">
                      {formatCurrency(Number(customer.totalSpent) || 0)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-500">
                      {formatDate(customer.createdAt)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          status={statusLabels[customer.status]}
                          className={statusTone(customer.status)}
                        />
                        <select
                          aria-label={`Change ${customer.name} account status`}
                          value={customer.status}
                          disabled={busyId === customer.id}
                          onChange={(event) =>
                            void changeStatus(customer, event.target.value as CustomerStatus)
                          }
                          className="max-w-28 rounded-lg border-0 bg-slate-50 px-2 py-1 text-xs text-slate-700 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
                        >
                          {accountStatuses.map((status) => (
                            <option key={status} value={status}>
                              {statusLabels[status]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(customer.id)}
                        className="text-xs font-semibold text-brand-600 hover:underline"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
            <p className="text-xs text-slate-500">
              Page {page} · {formatNumber(customers.length)} customers shown
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page === 1 || loading}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                onClick={() => setPage((current) => current + 1)}
                disabled={!hasMore || loading}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      {selectedId ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            className="absolute inset-0 h-full w-full bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setSelectedId(null)}
            aria-label="Close customer profile"
          />
          <aside
            className="absolute inset-y-0 right-0 w-full max-w-lg overflow-y-auto bg-white shadow-2xl"
            aria-label="Customer profile details"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-slate-900">Customer profile</h2>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {detailsLoading ? (
              <div className="space-y-4 p-5" aria-label="Loading customer details">
                <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
              </div>
            ) : detailsError ? (
              <div className="p-5">
                <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                  {detailsError}
                </div>
                <Button
                  className="mt-3"
                  variant="outline"
                  onClick={() => setDetailsRefreshKey((current) => current + 1)}
                >
                  Try again
                </Button>
              </div>
            ) : details ? (
              <div className="space-y-5 p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={details.name} color={details.avatarColor} size="lg" />
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-slate-900">{details.name}</p>
                    <p className="truncate text-sm text-slate-500">
                      {details.company || "Individual account"}
                    </p>
                  </div>
                  <StatusBadge
                    status={statusLabels[details.status]}
                    className={statusTone(details.status)}
                  />
                </div>

                <section className="space-y-2" aria-label="Customer contact details">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Contact
                  </h3>
                  <a
                    href={`mailto:${details.email}`}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Mail className="h-4 w-4 text-slate-400" />
                    <span className="truncate">{details.email}</span>
                  </a>
                  {details.phone ? (
                    <a
                      href={`tel:${details.phone}`}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Phone className="h-4 w-4 text-slate-400" />
                      {details.phone}
                    </a>
                  ) : (
                    <p className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-500">
                      No phone number recorded
                    </p>
                  )}
                </section>

                <section className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Account status
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {statusLabels[details.status]}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Email
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {details.emailVerified ? "Verified" : "Not verified"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Registered
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {formatDate(details.createdAt)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Last sign-in
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {details.lastLoginAt ? formatDate(details.lastLoginAt) : "Not recorded"}
                    </p>
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Order summary
                  </h3>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="text-xs text-slate-500">All orders</p>
                      <p className="mt-1 text-lg font-black text-slate-900">
                        {formatNumber(selectedSummary?.totalOrders ?? 0)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="text-xs text-slate-500">Paid-status order total</p>
                      <p className="mt-1 text-lg font-black text-slate-900">
                        {formatCurrency(selectedSummary?.totalSpent ?? 0)}
                      </p>
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Available activity
                  </h3>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[10px] text-slate-500">Saved designs</p>
                      <p className="mt-1 font-bold text-slate-900">
                        {formatNumber(details.savedDesigns)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[10px] text-slate-500">Proofs</p>
                      <p className="mt-1 font-bold text-slate-900">
                        {formatNumber(details.proofs.total)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[10px] text-slate-500">Awaiting approval</p>
                      <p className="mt-1 font-bold text-slate-900">
                        {formatNumber(details.proofs.awaiting_approval)}
                      </p>
                    </div>
                  </div>
                </section>

                <section>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">
                      Recent orders
                    </h3>
                    <span className="text-[10px] text-slate-400">Latest 10</span>
                  </div>
                  <div className="mt-2 space-y-2">
                    {details.recentOrders.length === 0 ? (
                      <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                        No orders are recorded for this customer.
                      </p>
                    ) : (
                      details.recentOrders.map((order) => (
                        <div
                          key={order.id}
                          className="rounded-xl border border-slate-200 px-3 py-2.5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-mono text-[11px] font-semibold text-slate-700">
                                {order.orderNumber}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {formatDate(order.createdAt)} · {formatCurrency(Number(order.total) || 0)}
                              </p>
                            </div>
                            <StatusBadge status={titleStatus(order.status)} />
                          </div>
                          <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-500">
                            <Clock3 className="h-3 w-3" />
                            Production: {titleStatus(order.productionStage)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            ) : null}
          </aside>
        </div>
      ) : null}
    </div>
  );
}

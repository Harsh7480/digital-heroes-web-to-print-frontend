"use client";

import { useMemo, useState } from "react";
import { Crown, DollarSign, Mail, Search, ShoppingBag, Users, X } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { customers as seedCustomers, orders } from "@/lib/data";
import type { Customer } from "@/lib/types";
import { cn, formatCurrency, formatDate, formatNumber } from "@/lib/utils";

const filters = ["All", "VIP", "Active", "Inactive"] as const;

export default function AdminCustomersPage() {
  const [list, setList] = useState<Customer[]>(seedCustomers);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [selected, setSelected] = useState<Customer | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return list.filter((customer) => {
      if (filter !== "All" && customer.status !== filter) return false;
      if (!term) return true;
      return (
        customer.name.toLowerCase().includes(term) ||
        customer.email.toLowerCase().includes(term) ||
        (customer.company ?? "").toLowerCase().includes(term)
      );
    });
  }, [list, query, filter]);

  const totalSpend = list.reduce((sum, customer) => sum + customer.spend, 0);
  const vipCount = list.filter((customer) => customer.status === "VIP").length;

  const setStatus = (id: string, status: Customer["status"]) => {
    setList((prev) =>
      prev.map((customer) => (customer.id === id ? { ...customer, status } : customer))
    );
    setSelected((prev) => (prev && prev.id === id ? { ...prev, status } : prev));
  };

  const customerOrders = selected
    ? orders.filter((order) => order.customer === selected.name)
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customers"
        title="Customer directory"
        description="Understand who buys, how much they spend and keep account tiers tidy."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Customers" value={formatNumber(list.length)} change="+3.8%" icon={Users} tone="brand" />
        <StatCard label="VIP accounts" value={String(vipCount)} icon={Crown} tone="amber" caption="top tier" />
        <StatCard label="Lifetime spend" value={formatCurrency(totalSpend)} icon={DollarSign} tone="emerald" />
        <StatCard
          label="Avg. spend"
          value={formatCurrency(totalSpend / Math.max(1, list.length))}
          icon={ShoppingBag}
          tone="violet"
        />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, company or email…"
            className="h-9 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {filters.map((item) => (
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

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customers match"
          description="Try a different search term or account tier."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Company</th>
                  <th className="px-5 py-3 font-semibold">Orders</th>
                  <th className="px-5 py-3 font-semibold">Spend</th>
                  <th className="px-5 py-3 font-semibold">Joined</th>
                  <th className="px-5 py-3 font-semibold">Tier</th>
                  <th className="px-5 py-3 text-right font-semibold">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((customer) => (
                  <tr key={customer.id} className="transition hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={customer.name} color={customer.from} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">{customer.name}</p>
                          <p className="truncate text-xs text-slate-400">{customer.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{customer.company ?? "—"}</td>
                    <td className="px-5 py-3 font-medium text-slate-700">{customer.orders}</td>
                    <td className="px-5 py-3 font-bold text-slate-900">{formatCurrency(customer.spend)}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-500">
                      {formatDate(customer.joined)}
                    </td>
                    <td className="px-5 py-3">
                      <select
                        value={customer.status}
                        onChange={(event) =>
                          setStatus(customer.id, event.target.value as Customer["status"])
                        }
                        className="rounded-lg border-0 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
                      >
                        <option value="Active">Active</option>
                        <option value="VIP">VIP</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(customer)}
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
        </div>
      )}

      {selected ? (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setSelected(null)}
            aria-hidden
          />
          <aside className="absolute inset-y-0 right-0 w-full max-w-md overflow-y-auto bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-slate-900">Customer profile</h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5">
              <div className="flex items-center gap-3">
                <Avatar name={selected.name} color={selected.from} size="lg" />
                <div className="min-w-0">
                  <p className="text-base font-bold text-slate-900">{selected.name}</p>
                  <p className="truncate text-sm text-slate-500">{selected.company}</p>
                </div>
                <span className="ml-auto">
                  <StatusBadge status={selected.status} />
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Lifetime spend
                  </p>
                  <p className="mt-0.5 text-lg font-black text-slate-900">
                    {formatCurrency(selected.spend)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Orders
                  </p>
                  <p className="mt-0.5 text-lg font-black text-slate-900">{selected.orders}</p>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-sm">
                <a
                  href={`mailto:${selected.email}`}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50"
                >
                  <Mail className="h-4 w-4 text-slate-400" /> {selected.email}
                </a>
                <p className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-slate-700">
                  <Users className="h-4 w-4 text-slate-400" /> Joined {formatDate(selected.joined)}
                </p>
              </div>

              <div className="mt-5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Recent orders
                </h3>
                <div className="mt-2 space-y-2">
                  {customerOrders.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                      No orders on record in this demo dataset.
                    </p>
                  ) : (
                    customerOrders.map((order) => (
                      <div
                        key={order.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2"
                      >
                        <div>
                          <p className="font-mono text-[11px] font-semibold text-slate-700">
                            {order.id}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatDate(order.date)} · {formatCurrency(order.total)}
                          </p>
                        </div>
                        <StatusBadge status={order.status} />
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-brand-50 p-3 text-xs text-slate-600">
                Updating a customer&apos;s tier affects their dashboard badge and eligible
                discounts at checkout.
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}

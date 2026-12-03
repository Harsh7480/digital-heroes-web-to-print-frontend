"use client";

import { Fragment, useMemo, useState } from "react";
import {
  ChevronDown,
  DollarSign,
  Download,
  Factory,
  Search,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { orders as seedOrders } from "@/lib/data";
import type { Order, OrderStatus } from "@/lib/types";
import { cn, formatCurrency, formatDate, formatNumber } from "@/lib/utils";

const statuses: OrderStatus[] = [
  "Processing",
  "In Production",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export default function AdminOrdersPage() {
  const [list, setList] = useState<Order[]>(seedOrders);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return list.filter((order) => {
      if (status !== "All" && order.status !== status) return false;
      if (!term) return true;
      return (
        order.id.toLowerCase().includes(term) ||
        order.customer.toLowerCase().includes(term) ||
        order.email.toLowerCase().includes(term) ||
        order.items.some((item) => item.name.toLowerCase().includes(term))
      );
    });
  }, [list, query, status]);

  const revenue = list
    .filter((order) => order.status !== "Cancelled")
    .reduce((sum, order) => sum + order.total, 0);

  const updateStatus = (id: string, next: OrderStatus) => {
    setList((prev) =>
      prev.map((order) => (order.id === id ? { ...order, status: next } : order))
    );
    setNotice(`${id} moved to ${next}`);
    window.setTimeout(() => setNotice(null), 2500);
  };

  const exportCsv = () => {
    const header = "Order,Customer,Email,Date,Items,Total,Payment,Status";
    const rows = filtered.map((order) =>
      [
        order.id,
        order.customer,
        order.email,
        order.date,
        `"${order.items.map((item) => `${item.name} x${item.quantity}`).join("; ")}"`,
        order.total,
        order.payment,
        order.status,
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "digital-heroes-orders.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Orders"
        title="Order management"
        description="Search, filter and move every order through the production pipeline."
        action={
          <Button variant="outline" onClick={exportCsv}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total orders"
          value={formatNumber(list.length)}
          change="+9.2%"
          icon={ShoppingBag}
          tone="brand"
        />
        <StatCard
          label="Processing"
          value={String(list.filter((order) => order.status === "Processing").length)}
          icon={Factory}
          tone="amber"
          caption="awaiting artwork"
        />
        <StatCard
          label="In production"
          value={String(list.filter((order) => order.status === "In Production").length)}
          icon={Factory}
          tone="violet"
          caption="on the press"
        />
        <StatCard
          label="Order value"
          value={formatCurrency(revenue)}
          icon={DollarSign}
          tone="emerald"
          caption="excl. cancelled"
        />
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
            placeholder="Search order, customer, email or product…"
            className="h-9 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {["All", ...statuses].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setStatus(item)}
              className={cn(
                "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition",
                status === item
                  ? "bg-brand-600 text-white"
                  : "text-slate-500 hover:bg-slate-100"
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3 font-semibold">Order</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Items</th>
                <th className="px-4 py-3 font-semibold">Placed</th>
                <th className="px-4 py-3 font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Payment</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((order) => {
                const open = expanded === order.id;
                return (
                  <Fragment key={order.id}>
                    <tr className="transition hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                        {order.id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{order.customer}</p>
                        <p className="text-xs text-slate-400">{order.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-[180px] truncate text-slate-700">
                          {order.items.map((item) => item.name).join(", ")}
                        </p>
                        <p className="text-xs text-slate-400">
                          {order.items.reduce((sum, item) => sum + item.quantity, 0)} units
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {formatDate(order.date)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {order.payment}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <select
                          value={order.status}
                          onChange={(event) =>
                            updateStatus(order.id, event.target.value as OrderStatus)
                          }
                          className="rounded-lg border-0 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
                        >
                          {statuses.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setExpanded(open ? null : order.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                        >
                          {open ? "Hide" : "View"}
                          <ChevronDown className={cn("h-3.5 w-3.5 transition", open && "rotate-180")} />
                        </button>
                      </td>
                    </tr>
                    {open ? (
                      <tr key={`${order.id}-detail`} className="bg-slate-50/60">
                        <td colSpan={8} className="px-4 py-4">
                          <div className="grid gap-4 lg:grid-cols-3">
                            <div className="lg:col-span-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                Line items
                              </p>
                              <div className="mt-2 space-y-1.5">
                                {order.items.map((item) => (
                                  <div
                                    key={`${order.id}-${item.name}`}
                                    className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-inset ring-slate-100"
                                  >
                                    <span className="text-slate-700">
                                      {item.name} <span className="text-slate-400">· {item.size}</span>
                                    </span>
                                    <span className="font-medium text-slate-900">
                                      {item.quantity} × {formatCurrency(item.price)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="space-y-2 text-sm">
                              <div className="rounded-lg bg-white p-3 ring-1 ring-inset ring-slate-100">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                  Delivery
                                </p>
                                <p className="mt-1 text-slate-700">{order.address}</p>
                              </div>
                              <div className="rounded-lg bg-white p-3 ring-1 ring-inset ring-slate-100">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                  Tracking
                                </p>
                                <p className="mt-1 flex items-center gap-1.5 text-slate-700">
                                  <Truck className="h-3.5 w-3.5" />
                                  {order.tracking ?? "Not dispatched yet"}
                                </p>
                              </div>
                              <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 ring-1 ring-inset ring-slate-100">
                                <span className="text-xs font-medium text-slate-500">Current status</span>
                                <StatusBadge status={order.status} />
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          <span>
            Showing {filtered.length} of {list.length} orders
          </span>
          <span>{formatCurrency(revenue)} total order value</span>
        </div>
      </div>
    </div>
  );
}

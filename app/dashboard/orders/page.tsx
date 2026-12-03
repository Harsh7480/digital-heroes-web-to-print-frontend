"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Download, Search, ShoppingBag } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { ReorderButton } from "@/components/dashboard/reorder-button";
import { buttonClasses } from "@/components/ui/button";
import { useAuth } from "@/lib/store/auth-context";
import { orders } from "@/lib/data";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const tabs = ["All", "Processing", "In Production", "Shipped", "Delivered", "Cancelled"] as const;

export default function CustomerOrdersPage() {
  const { user } = useAuth();
  const name = user?.name ?? "Amara Okafor";
  const [tab, setTab] = useState<(typeof tabs)[number]>("All");
  const [query, setQuery] = useState("");

  const list = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (order.customer !== name) return false;
      if (tab !== "All" && order.status !== tab) return false;
      if (!normalized) return true;
      return (
        order.id.toLowerCase().includes(normalized) ||
        order.items.some((item) => item.name.toLowerCase().includes(normalized))
      );
    });
  }, [name, tab, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My orders"
        title="Order history"
        description="Track every print job, download invoices and reorder your favourites."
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
                tab === item
                  ? "bg-brand-600 text-white"
                  : "text-slate-500 hover:bg-slate-100"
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
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search orders…"
            className="h-9 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500 lg:w-60"
          />
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No matching orders"
          description="When you place an order it will show up here with live production tracking."
          action={
            <Link href="/products" className={buttonClasses({ size: "sm" })}>
              Browse products
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Items</th>
                  <th className="px-5 py-3 font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((order) => (
                  <tr key={order.id} className="transition hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <Link
                        href={`/dashboard/orders/${order.id}`}
                        className="font-mono text-xs font-semibold text-brand-700 hover:underline"
                      >
                        {order.id}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {formatDate(order.date)}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="max-w-[220px] truncate font-medium text-slate-800">
                        {order.items.map((item) => item.name).join(", ")}
                      </p>
                      <p className="text-xs text-slate-400">
                        {order.items.reduce((sum, item) => sum + item.quantity, 0)} units
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-bold text-slate-900">
                      {formatCurrency(order.total)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <ReorderButton order={order} />
                        <Link
                          href={`/dashboard/orders/${order.id}`}
                          className={buttonClasses({ variant: "ghost", size: "sm" })}
                          aria-label="View order"
                        >
                          View <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            <span>{list.length} order{list.length === 1 ? "" : "s"}</span>
            <button type="button" className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900">
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Clock3, Download, Receipt, Wallet } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { useAuth } from "@/lib/store/auth-context";
import { invoices, orders } from "@/lib/data";
import type { InvoiceStatus } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const tabs = ["All", "Paid", "Due", "Refunded"] as const;

export default function InvoicesPage() {
  const { user } = useAuth();
  const name = user?.name ?? "Amara Okafor";
  const [tab, setTab] = useState<(typeof tabs)[number]>("All");

  const myInvoices = useMemo(() => {
    const orderIds = new Set(
      orders.filter((order) => order.customer === name).map((order) => order.id)
    );
    return invoices.filter((invoice) => orderIds.has(invoice.orderId));
  }, [name]);

  const list = myInvoices.filter((invoice) => (tab === "All" ? true : invoice.status === tab));
  const paid = myInvoices
    .filter((invoice) => invoice.status === "Paid")
    .reduce((sum, invoice) => sum + invoice.amount, 0);
  const due = myInvoices
    .filter((invoice) => invoice.status === "Due")
    .reduce((sum, invoice) => sum + invoice.amount, 0);

  const download = (id: string, orderId: string, amount: number, status: InvoiceStatus) => {
    const text = `DIGITAL HEROES — INVOICE ${id}\nOrder: ${orderId}\nAmount: ${formatCurrency(amount)}\nStatus: ${status}\n\nThank you for printing with Digital Heroes.`;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const stats = [
    { label: "Total paid", value: formatCurrency(paid), icon: CheckCircle2, tone: "text-emerald-600 bg-emerald-50" },
    { label: "Outstanding", value: formatCurrency(due), icon: Clock3, tone: "text-amber-600 bg-amber-50" },
    { label: "Invoices", value: String(myInvoices.length), icon: Wallet, tone: "text-brand-600 bg-brand-50" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Invoices"
        title="Billing & receipts"
        description="Download invoices for your records or settle outstanding balances."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className={cn("grid h-9 w-9 place-items-center rounded-lg", stat.tone)}>
              <stat.icon className="h-4 w-4" />
            </div>
            <p className="mt-3 text-xl font-black text-slate-900">{stat.value}</p>
            <p className="text-xs font-medium text-slate-500">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
              tab === item ? "bg-brand-600 text-white" : "text-slate-500 hover:bg-slate-100"
            )}
          >
            {item}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No invoices yet"
          description="Invoices are generated automatically once you place an order."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Invoice</th>
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Due date</th>
                  <th className="px-5 py-3 font-semibold">Amount</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((invoice) => (
                  <tr key={invoice.id} className="transition hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-slate-800">
                      {invoice.id}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{invoice.orderId}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {formatDate(invoice.date)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {formatDate(invoice.dueDate)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-bold text-slate-900">
                      {formatCurrency(invoice.amount)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <StatusBadge status={invoice.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          download(invoice.id, invoice.orderId, invoice.amount, invoice.status)
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" /> PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

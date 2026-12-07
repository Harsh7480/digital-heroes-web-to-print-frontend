"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock3, Download, Receipt, Wallet } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { useAuth } from "@/lib/store/auth-context";
import { apiRequestWithMeta } from "@/lib/api";
import { cn, formatDate } from "@/lib/utils";

type InvoiceStatus = "due" | "paid" | "refunded" | "cancelled";

interface CustomerInvoice {
  id: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  invoiceNumber: string;
  amount: number;
  gstAmount: number;
  gstRate: number;
  currency: string;
  status: InvoiceStatus;
  dueDate: string | null;
  issuedAt: string;
  paidAt: string | null;
  createdAt: string;
}

interface InvoiceSummary {
  total: number;
  paid: number;
  outstanding: number;
}

interface InvoiceMeta {
  summary?: InvoiceSummary;
}

const tabs = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "due", label: "Due" },
  { value: "refunded", label: "Refunded" },
  { value: "cancelled", label: "Cancelled" },
] as const;

const invoiceStatusLabels: Record<InvoiceStatus, string> = {
  due: "Due",
  paid: "Paid",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

function formatInvoiceCurrency(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
    }).format(value);
  } catch {
    return `${currency || "INR"} ${value.toFixed(2)}`;
  }
}

export default function InvoicesPage() {
  const { user, ready } = useAuth();
  const [invoices, setInvoices] = useState<CustomerInvoice[]>([]);
  const [summary, setSummary] = useState<InvoiceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<(typeof tabs)[number]["value"]>("all");
  const [reloadKey, setReloadKey] = useState(0);

  const loadInvoices = useCallback(async () => {
    if (!ready) return;
    if (!user) {
      setInvoices([]);
      setSummary(null);
      setError("Sign in with a customer account to view your invoices.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await apiRequestWithMeta<CustomerInvoice[]>(
        "/customer/invoices?limit=100"
      );
      const meta = (response.meta ?? {}) as InvoiceMeta;
      setInvoices(response.data);
      setSummary(meta.summary ?? null);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Invoices could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  }, [ready, user]);

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices, reloadKey]);

  const list = useMemo(
    () => (tab === "all" ? invoices : invoices.filter((invoice) => invoice.status === tab)),
    [invoices, tab]
  );

  const fallbackPaid = invoices
    .filter((invoice) => invoice.status === "paid")
    .reduce((sum, invoice) => sum + invoice.amount, 0);
  const fallbackDue = invoices
    .filter((invoice) => invoice.status === "due")
    .reduce((sum, invoice) => sum + invoice.amount, 0);
  const paid = summary?.paid ?? fallbackPaid;
  const due = summary?.outstanding ?? fallbackDue;
  const total = summary?.total ?? invoices.length;
  const currency = invoices[0]?.currency || "INR";

  const download = (invoice: CustomerInvoice) => {
    const text = [
      `DIGITAL HEROES - INVOICE ${invoice.invoiceNumber}`,
      `Order: ${invoice.orderNumber}`,
      `Issued: ${formatDate(invoice.issuedAt || invoice.createdAt)}`,
      `Due: ${invoice.dueDate ? formatDate(invoice.dueDate) : "Not set"}`,
      `Amount: ${formatInvoiceCurrency(invoice.amount, invoice.currency)}`,
      `GST: ${formatInvoiceCurrency(invoice.gstAmount, invoice.currency)}`,
      `Status: ${invoiceStatusLabels[invoice.status]}`,
      "",
      "Thank you for printing with Digital Heroes.",
    ].join("\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${invoice.invoiceNumber}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const stats = [
    {
      label: "Total paid",
      value: formatInvoiceCurrency(paid, currency),
      icon: CheckCircle2,
      tone: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Outstanding",
      value: formatInvoiceCurrency(due, currency),
      icon: Clock3,
      tone: "text-amber-600 bg-amber-50",
    },
    {
      label: "Invoices",
      value: String(total),
      icon: Wallet,
      tone: "text-brand-600 bg-brand-50",
    },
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
            key={item.value}
            type="button"
            onClick={() => setTab(item.value)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
              tab === item.value ? "bg-brand-600 text-white" : "text-slate-500 hover:bg-slate-100"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading your invoices...
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No invoices found"
          description="Invoices are generated automatically once you place an order."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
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
                      {invoice.invoiceNumber}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {invoice.orderNumber}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {formatDate(invoice.issuedAt || invoice.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {invoice.dueDate ? formatDate(invoice.dueDate) : "—"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-bold text-slate-900">
                      {formatInvoiceCurrency(invoice.amount, invoice.currency)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <StatusBadge status={invoiceStatusLabels[invoice.status]} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => download(invoice)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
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

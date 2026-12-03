"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CreditCard,
  Download,
  FileText,
  MapPin,
  MessageSquare,
  Truck,
  XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { ReorderButton } from "@/components/dashboard/reorder-button";
import { Button, buttonClasses } from "@/components/ui/button";
import { useAuth } from "@/lib/store/auth-context";
import { orders, proofs } from "@/lib/data";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const steps = ["Order placed", "In production", "Shipped", "Delivered"];
const stepIndex: Record<string, number> = {
  Processing: 0,
  "In Production": 1,
  Shipped: 2,
  Delivered: 3,
  Cancelled: -1,
};

export function OrderDetail({ id }: { id: string }) {
  const { user } = useAuth();
  const customerName = user?.name ?? "Amara Okafor";
  const order = orders.find((item) => item.id === id);

  if (!order) {
    return (
      <EmptyState
        icon={FileText}
        title="Order not found"
        description="We couldn't find that order. It may have been removed or the link is incorrect."
        action={
          <Link href="/dashboard/orders" className={buttonClasses({ size: "sm" })}>
            Back to orders
          </Link>
        }
      />
    );
  }

  if (user && order.customer !== customerName) {
    return (
      <EmptyState
        icon={XCircle}
        title="Access denied"
        description="For your security, you can only view orders that belong to your own account."
        action={
          <Link href="/dashboard/orders" className={buttonClasses({ size: "sm" })}>
            Back to my orders
          </Link>
        }
      />
    );
  }

  const active = stepIndex[order.status] ?? 0;
  const proof = proofs.find((item) => item.orderId === order.id);
  const subtotal = order.items.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const shipping = Math.max(0, Math.round((order.total - subtotal) * 100) / 100);

  const downloadInvoice = () => {
    const lines = order.items
      .map((item) => `${item.name} (${item.size}) × ${item.quantity} @ ${formatCurrency(item.price)}`)
      .join("\n");
    const text = `DIGITAL HEROES — INVOICE\n============================\nOrder: ${order.id}\nDate: ${order.date}\nCustomer: ${order.customer}\n\n${lines}\n\nSubtotal: ${formatCurrency(subtotal)}\nShipping: ${formatCurrency(shipping)}\nTotal: ${formatCurrency(order.total)}\nPayment: ${order.payment}\n\nThank you for printing with Digital Heroes.`;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `invoice-${order.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to orders
      </Link>

      <PageHeader
        eyebrow={`Order ${order.id}`}
        title={order.items.map((item) => item.name).join(", ")}
        description={`Placed on ${formatDate(order.date)} · ${order.payment} payment`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <ReorderButton order={order} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50" />
            <Button variant="outline" onClick={downloadInvoice}>
              <Download className="h-4 w-4" /> Invoice
            </Button>
            <Link href="/#contact" className={buttonClasses({ variant: "dark", size: "md" })}>
              <MessageSquare className="h-4 w-4" /> Get help
            </Link>
          </div>
        }
      />

      <div className="flex items-center gap-2">
        <StatusBadge status={order.status} />
        {order.tracking ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            <Truck className="h-3.5 w-3.5" /> {order.tracking}
          </span>
        ) : null}
      </div>

      {order.status === "Cancelled" ? (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <XCircle className="h-5 w-5 shrink-0" />
          This order was cancelled. Any payment taken has been refunded to your original method.
        </div>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Production timeline</h2>
          <div className="mt-5 grid grid-cols-4 gap-2">
            {steps.map((step, index) => {
              const done = index <= active;
              const current = index === active;
              return (
                <div key={step} className="relative flex flex-col items-center text-center">
                  {index < steps.length - 1 ? (
                    <span
                      className={cn(
                        "absolute left-1/2 top-4 h-0.5 w-full",
                        index < active ? "bg-emerald-500" : "bg-slate-200"
                      )}
                    />
                  ) : null}
                  <span
                    className={cn(
                      "relative z-10 grid h-8 w-8 place-items-center rounded-full text-xs font-bold ring-4 ring-white",
                      done
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-100 text-slate-400",
                      current && "ring-emerald-100"
                    )}
                  >
                    {done ? <Check className="h-4 w-4" /> : index + 1}
                  </span>
                  <span className={cn("mt-2 text-[11px] font-semibold", done ? "text-slate-900" : "text-slate-400")}>
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-slate-900">Order items</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-2.5 font-semibold">Product</th>
                    <th className="px-5 py-2.5 font-semibold">Configuration</th>
                    <th className="px-5 py-2.5 font-semibold">Qty</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Line total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.items.map((item, index) => (
                    <tr key={`${item.name}-${index}`}>
                      <td className="px-5 py-3.5 font-medium text-slate-900">{item.name}</td>
                      <td className="px-5 py-3.5 text-slate-600">{item.size}</td>
                      <td className="px-5 py-3.5 text-slate-600">{item.quantity}</td>
                      <td className="px-5 py-3.5 text-right font-semibold text-slate-900">
                        {formatCurrency(item.price * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-1.5 border-t border-slate-100 px-5 py-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-medium">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-medium">{shipping === 0 ? "Free" : formatCurrency(shipping)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-900">
                <span>Total paid</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </div>
          </section>

          {proof ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Proof &amp; artwork</h2>
                <StatusBadge status={proof.status} />
              </div>
              <div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-white text-brand-600 ring-1 ring-slate-200">
                  <FileText className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{proof.fileName}</p>
                  <p className="text-xs text-slate-500">
                    Version {proof.version} · submitted {formatDate(proof.submitted)}
                  </p>
                </div>
                <Link href="/dashboard/proofs" className={buttonClasses({ variant: "outline", size: "sm" })}>
                  Review
                </Link>
              </div>
            </section>
          ) : null}
        </div>

        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <MapPin className="h-4 w-4 text-brand-600" /> Delivery address
            </h2>
            <p className="mt-2 text-sm font-medium text-slate-800">{order.customer}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{order.address}</p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CreditCard className="h-4 w-4 text-brand-600" /> Payment
            </h2>
            <p className="mt-2 text-sm text-slate-600">{order.payment}</p>
            <p className="text-sm font-semibold text-slate-900">{formatCurrency(order.total)} paid</p>
            <button
              type="button"
              onClick={downloadInvoice}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
            >
              <Download className="h-3.5 w-3.5" /> Download receipt
            </button>
          </section>

          <section className="rounded-2xl border border-brand-200 bg-brand-50/60 p-5">
            <h2 className="text-sm font-bold text-slate-900">Need to make changes?</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Contact support and we&apos;ll pause production where possible. Changes are
              easiest before proof approval.
            </p>
            <Link href="/#contact" className={buttonClasses({ size: "sm", className: "mt-3 w-full" })}>
              Contact support
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}

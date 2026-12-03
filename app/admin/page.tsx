import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  DollarSign,
  Factory,
  FileCheck2,
  Package,
  Palette,
  ShoppingBag,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { RevenueChart, CategoryBars } from "@/components/dashboard/charts";
import { buttonClasses } from "@/components/ui/button";
import {
  adminStats,
  categorySplit,
  orders,
  pipelineStages,
  productionJobs,
  proofs,
  revenueSeries,
} from "@/lib/data";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";

export default function AdminOverviewPage() {
  const recentOrders = orders.slice(0, 5);
  const activeJobs = productionJobs.filter((job) => job.stage !== "Completed");
  const awaitingProofs = proofs.filter((proof) => proof.status === "Awaiting Approval");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Operations dashboard"
        description="Live view of revenue, production load and everything waiting on your team."
        action={
          <div className="flex gap-2">
            <Link href="/admin/production" className={buttonClasses({ variant: "outline", size: "md" })}>
              <Factory className="h-4 w-4" /> Production board
            </Link>
            <Link href="/admin/orders" className={buttonClasses({ size: "md" })}>
              <ShoppingBag className="h-4 w-4" /> All orders
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Revenue (MTD)"
          value={formatCurrency(adminStats.revenue)}
          change="+15.6%"
          icon={DollarSign}
          tone="emerald"
          caption="vs last month"
        />
        <StatCard
          label="Orders"
          value={formatNumber(adminStats.orders)}
          change="+9.2%"
          icon={ShoppingBag}
          tone="brand"
          caption="this month"
        />
        <StatCard
          label="Customers"
          value={formatNumber(adminStats.customers)}
          change="+3.8%"
          icon={Users}
          tone="violet"
          caption="active accounts"
        />
        <StatCard
          label="Saved designs"
          value={formatNumber(adminStats.designs)}
          change="+12.4%"
          icon={Palette}
          tone="amber"
          caption="in the library"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Revenue trend</h2>
              <p className="text-xs text-slate-500">Last six months of gross revenue</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              +15.6%
            </span>
          </div>
          <div className="mt-4">
            <RevenueChart data={revenueSeries} id="admin-revenue" />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Sales by category</h2>
          <p className="text-xs text-slate-500">Share of revenue this quarter</p>
          <div className="mt-5">
            <CategoryBars data={categorySplit} />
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
              {activeJobs.length} jobs in flight across {pipelineStages.length} stages
            </p>
          </div>
          <Link href="/admin/production" className="text-xs font-semibold text-brand-600 hover:underline">
            Open board
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {pipelineStages.map((stage) => {
            const count = productionJobs.filter((job) => job.stage === stage).length;
            return (
              <div key={stage} className="rounded-xl bg-slate-50 p-3 text-center ring-1 ring-inset ring-slate-100">
                <p className="text-lg font-black text-slate-900">{count}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  {stage}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">Recent orders</h2>
            <Link href="/admin/orders" className="text-xs font-semibold text-brand-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-2.5 font-semibold">Order</th>
                  <th className="px-5 py-2.5 font-semibold">Customer</th>
                  <th className="px-5 py-2.5 font-semibold">Date</th>
                  <th className="px-5 py-2.5 font-semibold">Total</th>
                  <th className="px-5 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs font-semibold text-slate-800">
                      {order.id}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{order.customer}</p>
                      <p className="max-w-[180px] truncate text-xs text-slate-400">
                        {order.items[0]?.name}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatDate(order.date)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-semibold text-slate-900">
                      {formatCurrency(order.total)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <FileCheck2 className="h-4 w-4 text-brand-600" /> Proof queue
              </h2>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                {awaitingProofs.length}
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {awaitingProofs.map((proof) => (
                <Link
                  key={proof.id}
                  href="/admin/proofs"
                  className="block rounded-xl border border-slate-100 p-3 transition hover:border-brand-200 hover:bg-brand-50/40"
                >
                  <p className="truncate text-xs font-semibold text-slate-900">{proof.design}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {proof.customer} · due {formatDate(proof.due)}
                  </p>
                </Link>
              ))}
              {awaitingProofs.length === 0 ? (
                <p className="rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
                  All proofs approved.
                </p>
              ) : null}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Package className="h-4 w-4 text-brand-600" /> Active jobs
            </h2>
            <div className="mt-3 space-y-3">
              {activeJobs.slice(0, 3).map((job) => (
                <div key={job.id}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-slate-700">{job.product}</span>
                    <span className="ml-2 shrink-0 font-bold text-slate-900">{job.progress}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{ width: `${job.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <Link
              href="/admin/production"
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
            >
              Manage jobs <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        </div>
      </div>

      <section className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
        <div className="flex-1 text-sm text-amber-800">
          <p className="font-semibold">3 jobs need attention before 5pm</p>
          <p className="text-xs text-amber-700">
            One flagged artwork file and two proofs are past their approval window.
          </p>
        </div>
        <Link
          href="/admin/files"
          className="shrink-0 rounded-lg bg-amber-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-900"
        >
          Review
        </Link>
      </section>
    </div>
  );
}

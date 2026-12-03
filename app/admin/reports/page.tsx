"use client";

import { useState } from "react";
import { BarChart3, Download, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { RevenueChart, CategoryBars, MiniBars } from "@/components/dashboard/charts";
import { Button } from "@/components/ui/button";
import {
  categorySplit,
  productionJobs,
  products,
  reportHighlights,
  revenueSeries,
} from "@/lib/data";
import { cn, formatCurrency } from "@/lib/utils";

const ranges = ["Last 3 months", "Last 6 months", "Year to date"] as const;

const weeklyOrders = [
  { label: "Mon", value: 42 },
  { label: "Tue", value: 58 },
  { label: "Wed", value: 47 },
  { label: "Thu", value: 66 },
  { label: "Fri", value: 81 },
  { label: "Sat", value: 29 },
  { label: "Sun", value: 18 },
];

export default function ReportsPage() {
  const [range, setRange] = useState<(typeof ranges)[number]>("Last 6 months");

  const data = range === "Last 3 months" ? revenueSeries.slice(-3) : revenueSeries;
  const topProducts = [...products]
    .sort((a, b) => b.reviews - a.reviews)
    .slice(0, 5);

  const completedJobs = productionJobs.filter((job) => job.stage === "Completed").length;
  const completionRate = Math.round((completedJobs / Math.max(1, productionJobs.length)) * 100);

  const exportReport = () => {
    const header = "Month,Revenue";
    const rows = data.map((point) => `${point.label},${point.value}`);
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "digital-heroes-revenue-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Files & reports"
        title="Business reports"
        description="Revenue, category mix, fulfilment performance and your best-selling products."
        action={
          <div className="flex flex-wrap gap-2">
            <select
              value={range}
              onChange={(event) => setRange(event.target.value as (typeof ranges)[number])}
              className="h-10 rounded-xl border-0 bg-white px-3 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-brand-500"
            >
              {ranges.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <Button variant="outline" onClick={exportReport}>
              <Download className="h-4 w-4" /> Export
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {reportHighlights.map((highlight) => (
          <StatCard
            key={highlight.label}
            label={highlight.label}
            value={highlight.value}
            change={highlight.change}
            positive={highlight.positive}
            icon={highlight.label.includes("revenue") ? TrendingUp : BarChart3}
            tone={highlight.label.includes("revenue") ? "emerald" : "brand"}
          />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Revenue</h2>
              <p className="text-xs text-slate-500">{range}</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <TrendingUp className="h-3 w-3" /> +15.6%
            </span>
          </div>
          <div className="mt-4">
            <RevenueChart data={data} id="reports-revenue" />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Category mix</h2>
          <p className="text-xs text-slate-500">Revenue share</p>
          <div className="mt-5">
            <CategoryBars data={categorySplit} />
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Orders this week</h2>
          <p className="text-xs text-slate-500">Daily order volume</p>
          <div className="mt-4">
            <MiniBars data={weeklyOrders} />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Friday is your busiest day — schedule extra press capacity.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Fulfilment</h2>
          <p className="text-xs text-slate-500">Jobs completed vs total</p>
          <p className="mt-4 text-3xl font-black text-slate-900">{completionRate}%</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${completionRate}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {completedJobs} of {productionJobs.length} tracked jobs completed. Average turnaround
            3.2 days.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Average order value</h2>
          <p className="text-xs text-slate-500">Across all channels</p>
          <p className="mt-4 text-3xl font-black text-slate-900">
            {formatCurrency(81.31)}
          </p>
          <p className="mt-2 text-xs font-semibold text-emerald-600">+4.4% vs previous period</p>
          <p className="mt-3 text-xs text-slate-500">
            Bundles and volume tier nudges are lifting basket size.
          </p>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">Top products</h2>
          <p className="text-xs text-slate-500">Ranked by customer reviews this period</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-2.5 font-semibold">#</th>
                <th className="px-5 py-2.5 font-semibold">Product</th>
                <th className="px-5 py-2.5 font-semibold">Category</th>
                <th className="px-5 py-2.5 font-semibold">Base price</th>
                <th className="px-5 py-2.5 font-semibold">Reviews</th>
                <th className="px-5 py-2.5 font-semibold">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topProducts.map((product, index) => (
                <tr key={product.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-bold text-slate-400">{index + 1}</td>
                  <td className="px-5 py-3 font-medium text-slate-900">{product.name}</td>
                  <td className="px-5 py-3 text-slate-600">{product.category}</td>
                  <td className="px-5 py-3 font-semibold text-slate-900">
                    {formatCurrency(product.basePrice)}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{product.reviews}</td>
                  <td className="px-5 py-3">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold",
                        product.rating >= 4.8
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      )}
                    >
                      {product.rating.toFixed(1)} ★
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

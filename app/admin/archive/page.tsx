"use client";

import { useMemo, useState } from "react";
import { Archive, FolderOpen, Package, RotateCcw, Search, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import {
  orders as seedOrders,
  productionFiles as seedFiles,
  proofs as seedProofs,
} from "@/lib/data";
import type { Order, ProductionFile, Proof } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const tabs = ["Orders", "Proofs", "Files"] as const;

export default function ArchivePage() {
  const [orders, setOrders] = useState<Order[]>(
    seedOrders.filter((order) => order.status === "Delivered" || order.status === "Cancelled")
  );
  const [proofs, setProofs] = useState<Proof[]>(
    seedProofs.filter((proof) => proof.status === "Approved")
  );
  const [files, setFiles] = useState<ProductionFile[]>(
    seedFiles.filter((file) => file.status === "Ready")
  );
  const [tab, setTab] = useState<(typeof tabs)[number]>("Orders");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2500);
  };

  const term = query.trim().toLowerCase();

  const filteredOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          !term ||
          order.id.toLowerCase().includes(term) ||
          order.customer.toLowerCase().includes(term)
      ),
    [orders, term]
  );
  const filteredProofs = useMemo(
    () =>
      proofs.filter(
        (proof) =>
          !term ||
          proof.id.toLowerCase().includes(term) ||
          proof.customer.toLowerCase().includes(term) ||
          proof.design.toLowerCase().includes(term)
      ),
    [proofs, term]
  );
  const filteredFiles = useMemo(
    () =>
      files.filter(
        (file) =>
          !term ||
          file.name.toLowerCase().includes(term) ||
          file.orderId.toLowerCase().includes(term)
      ),
    [files, term]
  );

  const archivedValue = orders
    .filter((order) => order.status === "Delivered")
    .reduce((sum, order) => sum + order.total, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Files & reports"
        title="Archive"
        description="Completed orders, approved proofs and press-ready files kept for your records."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Archived orders" value={String(orders.length)} icon={Archive} tone="brand" />
        <StatCard label="Archived value" value={formatCurrency(archivedValue)} icon={Package} tone="emerald" />
        <StatCard label="Approved proofs" value={String(proofs.length)} icon={Archive} tone="violet" />
        <StatCard label="Stored files" value={String(files.length)} icon={FolderOpen} tone="amber" />
      </div>

      {notice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <div className="flex gap-1">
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
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search archive…"
            className="h-9 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      {tab === "Orders" ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-800">
                      {order.id}
                    </td>
                    <td className="px-5 py-3 text-slate-700">{order.customer}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatDate(order.date)}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-900">
                      {formatCurrency(order.total)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setOrders((prev) => prev.filter((item) => item.id !== order.id));
                            flash(`${order.id} restored to active orders`);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOrders((prev) => prev.filter((item) => item.id !== order.id));
                            flash(`${order.id} permanently deleted`);
                          }}
                          className="grid h-7 w-7 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"
                          aria-label="Delete order"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredOrders.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No archived orders.</p>
          ) : null}
        </div>
      ) : null}

      {tab === "Proofs" ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Proof</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Version</th>
                  <th className="px-5 py-3 font-semibold">Submitted</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProofs.map((proof) => (
                  <tr key={proof.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{proof.design}</p>
                      <p className="font-mono text-[11px] text-slate-400">{proof.id}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{proof.customer}</td>
                    <td className="px-5 py-3 text-slate-600">v{proof.version}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatDate(proof.submitted)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={proof.status} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setProofs((prev) => prev.filter((item) => item.id !== proof.id));
                            flash(`${proof.id} restored to proof queue`);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProofs((prev) => prev.filter((item) => item.id !== proof.id));
                            flash(`${proof.id} deleted`);
                          }}
                          className="grid h-7 w-7 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"
                          aria-label="Delete proof"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredProofs.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No archived proofs.</p>
          ) : null}
        </div>
      ) : null}

      {tab === "Files" ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">File</th>
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Size</th>
                  <th className="px-5 py-3 font-semibold">Updated</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFiles.map((file) => (
                  <tr key={file.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="max-w-[240px] truncate font-medium text-slate-900">
                        {file.name}
                      </p>
                      <p className="text-xs font-semibold text-slate-400">{file.type}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-600">
                      {file.orderId}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{file.size}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatDate(file.updated)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={file.status} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFiles((prev) => prev.filter((item) => item.id !== file.id));
                            flash(`${file.name} restored to production files`);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFiles((prev) => prev.filter((item) => item.id !== file.id));
                            flash(`${file.name} deleted`);
                          }}
                          className="grid h-7 w-7 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"
                          aria-label="Delete file"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredFiles.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No archived files.</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

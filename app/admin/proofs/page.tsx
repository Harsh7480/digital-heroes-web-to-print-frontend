"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Download,
  Eye,
  FileCheck2,
  Search,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Button } from "@/components/ui/button";
import { proofs as seedProofs } from "@/lib/data";
import type { Proof, ProofStatus } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const filters = ["All", "Awaiting Approval", "Approved", "Changes Requested"] as const;

export default function AdminProofsPage() {
  const [list, setList] = useState<Proof[]>(seedProofs);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [preview, setPreview] = useState<Proof | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return list.filter((proof) => {
      if (filter !== "All" && proof.status !== filter) return false;
      if (!term) return true;
      return (
        proof.id.toLowerCase().includes(term) ||
        proof.customer.toLowerCase().includes(term) ||
        proof.design.toLowerCase().includes(term) ||
        proof.orderId.toLowerCase().includes(term)
      );
    });
  }, [list, query, filter]);

  const update = (id: string, status: ProofStatus, message: string) => {
    setList((prev) =>
      prev.map((proof) => (proof.id === id ? { ...proof, status } : proof))
    );
    setPreview((prev) => (prev && prev.id === id ? { ...prev, status } : prev));
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const download = (proof: Proof) => {
    const blob = new Blob([`Digital Heroes proof ${proof.id}: ${proof.fileName}`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = proof.fileName.replace(/\.pdf$/, ".txt");
    link.click();
    URL.revokeObjectURL(url);
  };

  const awaiting = list.filter((proof) => proof.status === "Awaiting Approval").length;
  const approved = list.filter((proof) => proof.status === "Approved").length;
  const changes = list.filter((proof) => proof.status === "Changes Requested").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Files & reports"
        title="Proof management"
        description="Review versions, chase approvals and release jobs to production with confidence."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Awaiting approval" value={String(awaiting)} icon={FileCheck2} tone="amber" />
        <StatCard label="Approved" value={String(approved)} icon={ShieldCheck} tone="emerald" />
        <StatCard label="Changes requested" value={String(changes)} icon={X} tone="rose" />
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
            placeholder="Search proof, order or customer…"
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
                "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition",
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
          icon={FileCheck2}
          title="No proofs match"
          description="Try a different status filter or search term."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Proof</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Version</th>
                  <th className="px-5 py-3 font-semibold">Submitted</th>
                  <th className="px-5 py-3 font-semibold">Due</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((proof) => (
                  <tr key={proof.id} className="transition hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{proof.design}</p>
                      <p className="text-xs text-slate-400">
                        {proof.id} · {proof.orderId}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-slate-800">{proof.customer}</p>
                      <p className="text-xs text-slate-400">{proof.product}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">v{proof.version}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatDate(proof.submitted)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatDate(proof.due)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <StatusBadge status={proof.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setPreview(proof)}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                          aria-label="Preview proof"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => download(proof)}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                          aria-label="Download proof"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            update(proof.id, "Approved", `${proof.design} approved`)
                          }
                          className="grid h-8 w-8 place-items-center rounded-lg text-emerald-600 hover:bg-emerald-50"
                          aria-label="Approve proof"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            update(proof.id, "Awaiting Approval", `Proof resent to ${proof.customer}`)
                          }
                          className="grid h-8 w-8 place-items-center rounded-lg text-brand-600 hover:bg-brand-50"
                          aria-label="Resend proof"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {preview ? (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setPreview(null)}
            aria-hidden
          />
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div
              className="relative grid h-48 place-items-center"
              style={{
                backgroundImage: `linear-gradient(135deg, ${preview.from}, ${preview.to})`,
              }}
            >
              <div className="absolute inset-0 bg-dots opacity-20" />
              <span className="rounded-lg bg-white/15 px-4 py-3 text-center backdrop-blur">
                <span className="block text-sm font-bold text-white">{preview.design}</span>
                <span className="text-[11px] text-white/80">Version {preview.version}</span>
              </span>
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">{preview.product}</p>
                  <p className="text-xs text-slate-500">{preview.customer}</p>
                </div>
                <StatusBadge status={preview.status} />
              </div>
              <div className="mt-3 space-y-1 text-xs text-slate-500">
                <p>Submitted {formatDate(preview.submitted)} · due {formatDate(preview.due)}</p>
                <button
                  type="button"
                  onClick={() => download(preview)}
                  className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                >
                  <Download className="h-3.5 w-3.5" /> {preview.fileName}
                </button>
              </div>
              <div className="mt-4 flex gap-2">
                <Button
                  className="flex-1"
                  onClick={() => update(preview.id, "Approved", `${preview.design} approved`)}
                >
                  <Check className="h-4 w-4" /> Approve
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() =>
                    update(preview.id, "Changes Requested", `Changes requested for ${preview.design}`)
                  }
                >
                  <X className="h-4 w-4" /> Request changes
                </Button>
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="mt-3 w-full text-center text-xs font-medium text-slate-400 hover:text-slate-600"
              >
                Close preview
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

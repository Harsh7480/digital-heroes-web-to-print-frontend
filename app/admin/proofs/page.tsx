"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Download,
  Eye,
  FileCheck2,
  LoaderCircle,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiRequest, downloadPrivateFile, fetchPrivateFile } from "@/lib/api";
import { formatDate } from "@/lib/utils";

type ProofStatus = "awaiting_approval" | "approved" | "changes_requested" | "superseded";

interface AdminProof {
  id: string;
  orderId: string;
  orderItemId: string | null;
  designId: string | null;
  orderNumber: string;
  customerName: string;
  productName: string | null;
  designName: string | null;
  version: number;
  status: ProofStatus;
  feedback: string | null;
  approvedAt: string | null;
  createdAt: string;
  file: {
    id: string;
    name: string;
    mimeType: string;
    sizeBytes: number;
  };
}

const filters: Array<{ value: "all" | ProofStatus; label: string }> = [
  { value: "all", label: "All" },
  { value: "awaiting_approval", label: "Awaiting approval" },
  { value: "approved", label: "Approved" },
  { value: "changes_requested", label: "Changes requested" },
  { value: "superseded", label: "Superseded" },
];

function displayStatus(status: ProofStatus) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function ProofReviewDialog({
  proof,
  onClose,
  onApprove,
  onRequestChanges,
  busy,
  actionError,
}: {
  proof: AdminProof;
  onClose: () => void;
  onApprove: (proof: AdminProof, note: string) => Promise<void>;
  onRequestChanges: (proof: AdminProof, note: string) => Promise<void>;
  busy: boolean;
  actionError: string | null;
}) {
  const [versions, setVersions] = useState<AdminProof[]>([]);
  const [activeProof, setActiveProof] = useState(proof);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setLoading(true);
    setError(null);
    setPreviewUrl(null);

    Promise.all([
      apiRequest<AdminProof[]>(`/proofs/${encodeURIComponent(activeProof.id)}/versions`),
      fetchPrivateFile(`/uploads/${encodeURIComponent(activeProof.file.id)}/download`),
    ])
      .then(([history, file]) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(file);
        setVersions(history);
        setPreviewUrl(objectUrl);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Proof preview could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [activeProof.id, activeProof.file.id]);

  const requestChanges = () => {
    const reviewNote = note.trim();
    if (!reviewNote) {
      setError("A review note is required before requesting changes.");
      return;
    }
    void onRequestChanges(activeProof, reviewNote);
  };

  const download = async () => {
    setError(null);
    try {
      await downloadPrivateFile(
        `/uploads/${encodeURIComponent(activeProof.file.id)}/download`,
        activeProof.file.name
      );
    } catch (downloadError: unknown) {
      setError(downloadError instanceof Error ? downloadError.message : "Proof download failed.");
    }
  };

  const canApprove = activeProof.status === "awaiting_approval";
  const canRequestChanges = ["awaiting_approval", "approved"].includes(activeProof.status);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-3 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 cursor-default bg-slate-950/60 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close proof review"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="proof-review-title"
        className="relative my-auto flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <h2 id="proof-review-title" className="truncate text-base font-bold text-slate-900">
              Order {proof.orderNumber} · {proof.designName || proof.productName || "Proof"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {proof.customerName} · {proof.productName || "Product"} · Design {proof.designId ? proof.designId.slice(0, 8) : "not linked"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-h-[320px] bg-slate-100 p-3 sm:p-5">
            <div className="flex h-full min-h-[360px] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
              {loading ? (
                <p className="flex items-center gap-2 text-sm text-slate-500">
                  <LoaderCircle className="h-4 w-4 animate-spin" /> Loading proof file…
                </p>
              ) : previewUrl && activeProof.file.mimeType === "application/pdf" ? (
                <iframe title={`Proof version ${activeProof.version}`} src={previewUrl} className="h-[65vh] min-h-[360px] w-full" />
              ) : previewUrl && activeProof.file.mimeType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt={`Proof version ${activeProof.version}`} className="max-h-[65vh] max-w-full object-contain" />
              ) : (
                <p className="px-5 text-center text-sm text-slate-500">
                  This file type cannot be previewed in the browser. Download the private proof file to review it.
                </p>
              )}
            </div>
          </div>

          <aside className="space-y-5 border-t border-slate-100 p-4 lg:border-l lg:border-t-0">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Version history</p>
              <div className="mt-2 space-y-2">
                {versions.map((version) => (
                  <button
                    key={version.id}
                    type="button"
                    onClick={() => setActiveProof(version)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      activeProof.id === version.id
                        ? "border-brand-300 bg-brand-50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-800">Version {version.version}</span>
                      <StatusBadge status={displayStatus(version.status)} />
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">{formatDate(version.createdAt)}</span>
                    {version.feedback ? (
                      <span className="mt-2 block text-xs leading-5 text-slate-600">{version.feedback}</span>
                    ) : null}
                  </button>
                ))}
                {!loading && versions.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">No version history found.</p>
                ) : null}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs font-semibold text-slate-700">Current review</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <StatusBadge status={displayStatus(activeProof.status)} />
                <button
                  type="button"
                  onClick={() => void download()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
              </div>
              {activeProof.feedback ? (
                <p className="mt-2 text-xs leading-5 text-slate-600">Previous note: {activeProof.feedback}</p>
              ) : null}
            </div>

            <label className="block text-xs font-semibold text-slate-700">
              Review note {canRequestChanges ? "(required for change request)" : "(optional)"}
              <textarea
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  setError(null);
                }}
                rows={4}
                maxLength={2000}
                placeholder="Describe the changes needed, or add an approval note"
                className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </label>

            {error || actionError ? (
              <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">
                {error || actionError}
              </p>
            ) : null}

            <div className="flex flex-col gap-2">
              <Button
                disabled={busy || !canApprove}
                onClick={() => void onApprove(activeProof, note.trim())}
              >
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Approve version {activeProof.version}
              </Button>
              <Button
                variant="outline"
                disabled={busy || !canRequestChanges}
                onClick={requestChanges}
              >
                <X className="h-4 w-4" /> Request changes
              </Button>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}

export default function AdminProofsPage() {
  const [proofs, setProofs] = useState<AdminProof[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]["value"]>("all");
  const [selectedProof, setSelectedProof] = useState<AdminProof | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadProofs = useCallback(async (pageNumber = 1, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError(null);
    try {
      const results = await apiRequest<AdminProof[]>(`/proofs/admin?page=${pageNumber}&limit=100`);
      setProofs((current) => (append ? [...current, ...results] : results));
      setPage(pageNumber);
      setHasMore(results.length === 100);
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : "Proofs could not be loaded.");
    } finally {
      if (append) setLoadingMore(false);
      else setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProofs();
  }, [loadProofs]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return proofs.filter((proof) => {
      if (filter !== "all" && proof.status !== filter) return false;
      if (!term) return true;
      return [
        proof.id,
        proof.orderNumber,
        proof.customerName,
        proof.designName || "",
        proof.productName || "",
        proof.file.name,
      ].some((value) => value.toLowerCase().includes(term));
    });
  }, [proofs, query, filter]);

  const updateProof = async (
    proof: AdminProof,
    action: "approve" | "request-changes",
    note: string
  ) => {
    if (action === "request-changes" && !note.trim()) {
      setActionError("A review note is required before requesting changes.");
      return;
    }
    setBusyId(proof.id);
    setError(null);
    setActionError(null);
    setNotice(null);
    try {
      await apiRequest(`/proofs/${encodeURIComponent(proof.id)}/${action}`, {
        method: "POST",
        body: action === "approve" ? (note ? { feedback: note } : {}) : { feedback: note.trim() },
      });
      setNotice(
        action === "approve"
          ? `Proof v${proof.version} for ${proof.orderNumber} approved.`
          : `Changes requested on proof v${proof.version} for ${proof.orderNumber}.`
      );
      setSelectedProof(null);
      await loadProofs();
    } catch (updateError: unknown) {
      setActionError(updateError instanceof Error ? updateError.message : "Proof status could not be updated.");
    } finally {
      setBusyId(null);
    }
  };

  const download = async (proof: AdminProof) => {
    setError(null);
    try {
      await downloadPrivateFile(`/uploads/${encodeURIComponent(proof.file.id)}/download`, proof.file.name);
    } catch (downloadError: unknown) {
      setError(downloadError instanceof Error ? downloadError.message : "Proof download failed.");
    }
  };

  const awaiting = proofs.filter((proof) => proof.status === "awaiting_approval").length;
  const approved = proofs.filter((proof) => proof.status === "approved").length;
  const changes = proofs.filter((proof) => proof.status === "changes_requested").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Files & reports"
        title="Proof management"
        description="Review order-linked proof files and their version history. Decisions and review notes are saved to the platform."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Awaiting approval" value={String(awaiting)} icon={FileCheck2} tone="amber" />
        <StatCard label="Approved" value={String(approved)} icon={ShieldCheck} tone="emerald" />
        <StatCard label="Changes requested" value={String(changes)} icon={X} tone="rose" />
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search order, customer, design or file…"
            className="h-9 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                filter === item.value ? "bg-brand-600 text-white" : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
          <LoaderCircle className="h-4 w-4 animate-spin" /> Loading proofs…
        </p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title={proofs.length ? "No proofs match" : "No customer proofs yet"}
          description={proofs.length ? "Try a different status filter or search term." : "Submitted customer proofs will appear here for review."}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">Order & design</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Version</th>
                  <th className="px-5 py-3 font-semibold">Created</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((proof) => (
                  <tr key={proof.id} className="transition hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">Order {proof.orderNumber}</p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {proof.designName || "Design not linked"} · {proof.productName || "Product"}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-400">{proof.id}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{proof.customerName}</td>
                    <td className="px-5 py-3 font-medium text-slate-600">v{proof.version}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">{formatDate(proof.createdAt)}</td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <StatusBadge status={displayStatus(proof.status)} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null);
                            setSelectedProof(proof);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> Review
                        </button>
                        <button
                          type="button"
                          onClick={() => void download(proof)}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                          aria-label={`Download proof for order ${proof.orderNumber}`}
                        >
                          <Download className="h-3.5 w-3.5" />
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

      {!loading && hasMore ? (
        <div className="flex justify-center">
          <Button
            variant="outline"
            disabled={loadingMore}
            onClick={() => void loadProofs(page + 1, true)}
          >
            {loadingMore ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
            {loadingMore ? "Loading…" : "Load more proofs"}
          </Button>
        </div>
      ) : null}

      {selectedProof ? (
        <ProofReviewDialog
          proof={selectedProof}
          onClose={() => setSelectedProof(null)}
          onApprove={(proof, note) => updateProof(proof, "approve", note)}
          onRequestChanges={(proof, note) => updateProof(proof, "request-changes", note)}
          busy={busyId !== null}
          actionError={actionError}
        />
      ) : null}
    </div>
  );
}

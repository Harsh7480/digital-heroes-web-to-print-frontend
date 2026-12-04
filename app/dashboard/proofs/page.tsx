"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Download, FileCheck2, MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiRequest, downloadPrivateFile } from "@/lib/api";

interface CustomerProof {
  id: string;
  orderId: string;
  orderNumber: string;
  version: number;
  status: "awaiting_approval" | "changes_requested";
  feedback: string | null;
  createdAt: string;
  file: { id: string; name: string; mimeType: string; sizeBytes: number };
}

function statusLabel(status: CustomerProof["status"]): string {
  return status === "awaiting_approval" ? "Awaiting Approval" : "Changes Requested";
}

export default function ActiveProofsPage() {
  const [proofs, setProofs] = useState<CustomerProof[]>([]);
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadProofs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProofs(await apiRequest<CustomerProof[]>("/customer/proofs?limit=100"));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load your proofs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProofs();
  }, [loadProofs]);

  const updateProof = async (proof: CustomerProof, action: "approve" | "request-changes") => {
    const note = feedback[proof.id]?.trim() || "";
    if (action === "request-changes" && note.length < 3) {
      setError("Please describe the changes you need.");
      return;
    }
    setBusyId(proof.id);
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/proofs/${proof.id}/${action === "approve" ? "approve" : "request-changes"}`, {
        method: "POST",
        body: action === "approve" ? {} : { feedback: note },
      });
      setNotice(action === "approve" ? `Proof v${proof.version} approved. Production is now unlocked.` : "Your change request was sent to the production team.");
      await loadProofs();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update this proof.");
    } finally {
      setBusyId(null);
    }
  };

  const downloadProof = async (proof: CustomerProof) => {
    setError(null);
    try {
      await downloadPrivateFile(`/uploads/${proof.file.id}/download`, proof.file.name);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Could not download proof.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Active proofs"
        title="Approve before we print"
        description="Review the actual proof files for your orders. Your approval and feedback are saved to the platform."
      />
      {error ? <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {notice ? <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}

      {loading ? (
        <p className="py-8 text-center text-sm text-slate-500">Loading proofs…</p>
      ) : proofs.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No proofs awaiting your review"
          description="When the production team submits a proof, it will appear here for approval."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {proofs.map((proof) => (
            <article key={proof.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">Order {proof.orderNumber}</p>
                  <p className="text-xs text-slate-500">Version {proof.version} · {new Date(proof.createdAt).toLocaleDateString()}</p>
                </div>
                <StatusBadge status={statusLabel(proof.status)} />
              </div>
              <div className="space-y-3 p-5">
                <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
                  <p className="truncate text-sm font-medium text-slate-800">{proof.file.name}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void downloadProof(proof)}
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </Button>
                </div>
                {proof.feedback ? <p className="text-xs text-amber-700">Previous feedback: {proof.feedback}</p> : null}
                {proof.status === "changes_requested" ? (
                  <p className="text-xs text-slate-500">The production team is preparing a revised proof.</p>
                ) : null}
                <textarea
                  value={feedback[proof.id] || ""}
                  onChange={(event) => setFeedback((current) => ({ ...current, [proof.id]: event.target.value }))}
                  rows={2}
                  maxLength={1000}
                  placeholder="Describe any changes you need"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
                <div className="flex flex-wrap gap-2">
                  <Button disabled={busyId === proof.id || proof.status !== "awaiting_approval"} onClick={() => void updateProof(proof, "approve")}>
                    <Check className="h-4 w-4" /> Approve proof
                  </Button>
                  <Button variant="outline" disabled={busyId === proof.id || proof.status !== "awaiting_approval"} onClick={() => void updateProof(proof, "request-changes")}>
                    <MessageSquare className="h-4 w-4" /> Request changes
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

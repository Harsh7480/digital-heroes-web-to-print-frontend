"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Clock,
  Download,
  FileCheck2,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { useAuth } from "@/lib/store/auth-context";
import { proofs } from "@/lib/data";
import type { ProofStatus } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const tabs = ["All", "Awaiting Approval", "Approved", "Changes Requested"] as const;

export default function ActiveProofsPage() {
  const { user } = useAuth();
  const name = user?.name ?? "Amara Okafor";
  const mine = proofs.filter((proof) => proof.customer === name);
  const [tab, setTab] = useState<(typeof tabs)[number]>("All");
  const [overrides, setOverrides] = useState<Record<string, ProofStatus>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const statusOf = (id: string, fallback: ProofStatus) => overrides[id] ?? fallback;

  const list = useMemo(
    () =>
      mine.filter((proof) =>
        tab === "All" ? true : statusOf(proof.id, proof.status) === tab
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mine, tab, overrides]
  );

  const setStatus = (id: string, status: ProofStatus, message: string) => {
    setOverrides((prev) => ({ ...prev, [id]: status }));
    setFeedback(message);
    window.setTimeout(() => setFeedback(null), 3000);
  };

  const download = (fileName: string) => {
    const blob = new Blob([`Digital Heroes proof file: ${fileName}\nThis is a demo placeholder for a print-ready proof.`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName.replace(/\.pdf$/, ".txt");
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Active proofs"
        title="Approve before we print"
        description="Review your digital proofs, approve them or request changes. Production only begins after your sign-off."
      />

      <div className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {tabs.map((item) => {
          const count =
            item === "All"
              ? mine.length
              : mine.filter((proof) => statusOf(proof.id, proof.status) === item).length;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                tab === item ? "bg-brand-600 text-white" : "text-slate-500 hover:bg-slate-100"
              )}
            >
              {item} <span className="opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      {feedback ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          <Check className="h-4 w-4" /> {feedback}
        </div>
      ) : null}

      {list.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No proofs here"
          description="When an order reaches the proofing stage, your digital proof will appear here for approval."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((proof) => {
            const status = statusOf(proof.id, proof.status);
            const awaiting = status === "Awaiting Approval";
            return (
              <div key={proof.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{proof.design}</p>
                    <p className="text-xs text-slate-500">
                      {proof.orderId} · Version {proof.version}
                    </p>
                  </div>
                  <StatusBadge status={status} />
                </div>

                <div className="flex gap-4 p-5">
                  <div
                    className="relative grid h-24 w-24 shrink-0 place-items-center rounded-xl"
                    style={{ backgroundImage: `linear-gradient(135deg, ${proof.from}, ${proof.to})` }}
                  >
                    <Sparkles className="h-7 w-7 text-white/80" />
                    <span className="absolute bottom-1 right-1 rounded bg-black/30 px-1 text-[9px] font-semibold text-white">
                      PROOF
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{proof.product}</p>
                    <div className="mt-1 space-y-0.5 text-xs text-slate-500">
                      <p className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" /> Submitted {formatDate(proof.submitted)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5" /> Approval due {formatDate(proof.due)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => download(proof.fileName)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" /> {proof.fileName}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">
                  <button
                    type="button"
                    disabled={!awaiting}
                    onClick={() =>
                      setStatus(proof.id, "Approved", `${proof.design} approved — moved to production.`)
                    }
                    className={buttonClasses({
                      size: "sm",
                      className: cn(!awaiting && "cursor-not-allowed opacity-50"),
                    })}
                  >
                    <Check className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    disabled={!awaiting}
                    onClick={() =>
                      setStatus(
                        proof.id,
                        "Changes Requested",
                        `Change request sent for ${proof.design}.`
                      )
                    }
                    className={buttonClasses({
                      variant: "outline",
                      size: "sm",
                      className: cn(!awaiting && "cursor-not-allowed opacity-50"),
                    })}
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Request changes
                  </button>
                  {!awaiting ? (
                    <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                      {status === "Approved" ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" /> In production
                        </>
                      ) : (
                        <>
                          <X className="h-3.5 w-3.5 text-rose-500" /> Awaiting new version
                        </>
                      )}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

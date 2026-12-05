"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  Eye,
  Factory,
  FileCheck2,
  FileText,
  LoaderCircle,
  PackageCheck,
  PauseCircle,
  PlayCircle,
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
import { useAuth } from "@/lib/store/auth-context";
import { formatCurrency, formatDate } from "@/lib/utils";

type PipelineStage =
  | "awaiting_review"
  | "awaiting_proof_approval"
  | "ready_for_production"
  | "in_production"
  | "quality_check"
  | "ready_for_dispatch"
  | "dispatched"
  | "completed";

type JobStatus = "active" | "on_hold" | "completed" | "cancelled";

interface ProductionItem {
  orderItemId: string;
  productName: string;
  quantity: number;
  designId: string | null;
  designName: string | null;
  designAvailable: boolean;
  artworkUploadId: string | null;
  artworkFileName: string | null;
  artworkMimeType: string | null;
  artworkStatus: string;
  proofId: string | null;
  proofUploadId: string | null;
  proofFileName: string | null;
  proofMimeType: string | null;
  proofVersion: number | null;
  proofStatus: string | null;
  proofCreatedAt: string | null;
  proofRequired: boolean;
  printSpecificationConfirmed: boolean;
}

interface ProductionJob {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  orderStatus: string;
  paymentStatus: string | null;
  paymentProvider: string | null;
  total: number;
  currency: string;
  stage: string;
  status: JobStatus;
  progress: number;
  priority: string;
  assignee: string | null;
  dueAt: string | null;
  createdAt: string;
  updatedAt: string;
  orderItems: ProductionItem[];
  totalQuantity: number;
}

interface ProductionFile {
  id: string;
  fileName: string;
  fileType: "pdf" | "png";
  sizeBytes: number;
  status: string;
  createdAt: string;
  downloadUrl: string;
  metadata: Record<string, unknown> | null;
}

interface JobHistoryEntry {
  id: string;
  fromStage: string | null;
  toStage: string | null;
  status: string | null;
  note: string | null;
  changedByName: string | null;
  createdAt: string;
}

interface JobReadiness {
  eligible: boolean;
  reasons: string[];
  items: Array<{
    orderItemId: string;
    productName: string;
    eligible: boolean;
    reasons: string[];
  }>;
}

interface JobDetails extends ProductionJob {
  files: ProductionFile[];
  history: JobHistoryEntry[];
  readiness: JobReadiness;
}

interface PreviewFile {
  path: string;
  name: string;
  mimeType: string;
}

const stages: Array<{ value: PipelineStage; label: string }> = [
  { value: "awaiting_review", label: "Awaiting Review" },
  { value: "awaiting_proof_approval", label: "Awaiting Proof Approval" },
  { value: "ready_for_production", label: "Ready for Production" },
  { value: "in_production", label: "In Production" },
  { value: "quality_check", label: "Quality Check" },
  { value: "ready_for_dispatch", label: "Ready for Dispatch" },
  { value: "dispatched", label: "Dispatched" },
  { value: "completed", label: "Completed" },
];

const stageLabel: Record<string, string> = {
  quote: "Awaiting Review",
  order: "Awaiting Review",
  artwork: "Awaiting Review",
  proof: "Awaiting Proof Approval",
  production: "Ready for Production",
  awaiting_review: "Awaiting Review",
  awaiting_proof_approval: "Awaiting Proof Approval",
  ready_for_production: "Ready for Production",
  in_production: "In Production",
  quality_check: "Quality Check",
  ready_for_dispatch: "Ready for Dispatch",
  dispatched: "Dispatched",
  completed: "Completed",
};

const nextStages: Record<string, PipelineStage[]> = {
  ready_for_production: ["in_production"],
  production: ["in_production"],
  in_production: ["quality_check"],
  quality_check: ["in_production", "ready_for_dispatch"],
  ready_for_dispatch: ["quality_check", "dispatched"],
  dispatched: ["completed"],
};

const stageFilters: Array<{ value: string; label: string }> = [
  { value: "", label: "All stages" },
  ...stages.map((stage) => stage),
];

const statusFilters = [
  { value: "", label: "All job statuses" },
  { value: "active", label: "Active" },
  { value: "on_hold", label: "On Hold" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function getStageLabel(stage: string) {
  return stageLabel[stage] || stage.replaceAll("_", " ");
}

function displayJobStage(job: ProductionJob) {
  if (job.status === "on_hold") return "On Hold";
  if (job.status === "cancelled") return "Cancelled";
  return getStageLabel(job.stage);
}

function itemArtworkReady(item: ProductionItem) {
  return item.artworkUploadId
    ? item.artworkStatus === "approved"
    : item.artworkStatus === "design_saved" && item.designAvailable;
}

function checklistReadyFromSummary(job: ProductionJob) {
  const paymentOkay = ["paid", "in_production", "shipped", "delivered"].includes(job.orderStatus);
  return (
    paymentOkay &&
    job.orderItems.length > 0 &&
    job.orderItems.every(
      (item) =>
        item.designAvailable &&
        item.printSpecificationConfirmed &&
        (!item.proofRequired || item.proofStatus === "approved") &&
        itemArtworkReady(item)
    )
  );
}

function formatBytes(size: number) {
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function displayStatus(value: string | null | undefined) {
  if (!value) return "Not submitted";
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function PreviewDialog({ file, onClose }: { file: PreviewFile; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    fetchPrivateFile(file.path)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "The private file could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.path]);

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto p-3 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-slate-950/70"
        onClick={onClose}
        aria-label="Close preview"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Preview ${file.name}`}
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <p className="truncate text-sm font-semibold text-slate-900">{file.name}</p>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="flex min-h-[360px] flex-1 items-center justify-center bg-slate-100 p-3">
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Loading private file…
            </p>
          ) : error ? (
            <p role="alert" className="text-sm text-rose-700">{error}</p>
          ) : url && file.mimeType === "application/pdf" ? (
            <iframe title={file.name} src={url} className="h-[75vh] w-full rounded-lg bg-white" />
          ) : url && file.mimeType.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={file.name} className="max-h-[75vh] max-w-full object-contain" />
          ) : (
            <p className="text-sm text-slate-500">This file type is available as a secure download.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function ProductionDetailDialog({
  job,
  busy,
  canManage,
  error,
  onClose,
  onStageChange,
  onJobStatusChange,
  onPreview,
  onDownload,
}: {
  job: JobDetails;
  busy: boolean;
  canManage: boolean;
  error: string | null;
  onClose: () => void;
  onStageChange: (stage: PipelineStage, note: string) => Promise<void>;
  onJobStatusChange: (status: "active" | "on_hold", note: string) => Promise<void>;
  onPreview: (file: PreviewFile) => void;
  onDownload: (path: string, name: string) => Promise<void>;
}) {
  const [note, setNote] = useState("");
  const [targetStage, setTargetStage] = useState("");
  const options = nextStages[job.stage] || [];
  const canMarkReadyWithoutProof =
    ["order", "artwork"].includes(job.stage) &&
    job.orderItems.length > 0 &&
    job.orderItems.every((item) => !item.proofRequired);
  const canStartWithoutProof = canMarkReadyWithoutProof && checklistReadyFromSummary(job);
  const availableStageOptions = canMarkReadyWithoutProof
    ? [...options, "ready_for_production" as const]
    : options;
  const selectedStage = availableStageOptions.includes(targetStage as PipelineStage)
    ? (targetStage as PipelineStage)
    : availableStageOptions[0] || "";
  const readiness = job.readiness;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-3 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close production details"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="production-detail-title"
        className="relative my-auto flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{job.orderNumber}</p>
            <h2 id="production-detail-title" className="mt-1 truncate text-lg font-bold text-slate-900">
              {job.customerName}
            </h2>
            <p className="mt-1 text-xs text-slate-500">{job.customerEmail}</p>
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

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {error ? (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <Summary label="Production stage" value={displayJobStage(job)} />
            <Summary label="Order status" value={displayStatus(job.orderStatus)} />
            <Summary label="Payment status" value={displayStatus(job.paymentStatus)} />
            <Summary label="Payment method" value={job.paymentProvider || "Not recorded"} />
            <Summary label="Order value" value={formatCurrency(Number(job.total))} />
          </div>

          <section className="rounded-xl border border-slate-200">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Order items and approvals</h3>
                <p className="mt-0.5 text-xs text-slate-500">{job.totalQuantity} total units</p>
              </div>
              <StatusBadge status={readiness.eligible ? "Production eligible" : "Needs review"} />
            </div>
            <div className="divide-y divide-slate-100">
              {job.orderItems.map((item) => (
                <div key={item.orderItemId} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{item.productName}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Qty {item.quantity} · {item.designName || (item.designAvailable ? "Saved design" : "Design missing")}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Artwork</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <StatusBadge status={displayStatus(item.artworkStatus)} />
                      {item.artworkUploadId ? (
                        <>
                          <button
                            type="button"
                            className="text-xs font-semibold text-brand-700 hover:underline"
                            onClick={() =>
                              onPreview({
                                path: `/uploads/${encodeURIComponent(item.artworkUploadId!)}/download`,
                                name: item.artworkFileName || "Order artwork",
                                mimeType: item.artworkMimeType || "application/octet-stream",
                              })
                            }
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            className="text-xs font-semibold text-slate-600 hover:underline"
                            onClick={() =>
                              void onDownload(
                                `/uploads/${encodeURIComponent(item.artworkUploadId!)}/download`,
                                item.artworkFileName || "order-artwork"
                              )
                            }
                          >
                            Download
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      {item.proofRequired ? "Proof approval" : "Proof"}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <StatusBadge status={item.proofRequired ? displayStatus(item.proofStatus) : "Not required"} />
                      {item.proofUploadId ? (
                        <>
                          <button
                            type="button"
                            className="text-xs font-semibold text-brand-700 hover:underline"
                            onClick={() =>
                              onPreview({
                                path: `/uploads/${encodeURIComponent(item.proofUploadId!)}/download`,
                                name: item.proofFileName || `Proof v${item.proofVersion || ""}`,
                                mimeType: item.proofMimeType || "application/pdf",
                              })
                            }
                          >
                            Preview v{item.proofVersion}
                          </button>
                          <button
                            type="button"
                            className="text-xs font-semibold text-slate-600 hover:underline"
                            onClick={() =>
                              void onDownload(
                                `/uploads/${encodeURIComponent(item.proofUploadId!)}/download`,
                                item.proofFileName || `proof-v${item.proofVersion || ""}`
                              )
                            }
                          >
                            Download
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Print specification</p>
                    <div className="mt-1">
                      <StatusBadge
                        status={item.printSpecificationConfirmed ? "Confirmed" : "Needs confirmation"}
                      />
                    </div>
                  </div>
                </div>
              ))}
              {job.orderItems.length === 0 ? (
                <p className="p-4 text-sm text-slate-500">This job has no associated order items.</p>
              ) : null}
            </div>
          </section>

          {!readiness.eligible ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                <AlertTriangle className="h-4 w-4" /> Production is blocked until these requirements are met
              </p>
              <ul className="mt-2 list-inside list-disc space-y-1 text-xs leading-5 text-amber-900">
                {readiness.reasons.map((reason, index) => <li key={`${index}-${reason}`}>{reason}</li>)}
              </ul>
            </div>
          ) : (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> Payment, artwork, proof, and confirmed print requirements are ready.
            </p>
          )}

          <section className="rounded-xl border border-slate-200">
            <div className="border-b border-slate-100 px-4 py-3">
              <h3 className="text-sm font-bold text-slate-900">Available production files</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {job.files.map((file) => (
                <div key={file.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-brand-600" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{file.fileName}</p>
                      <p className="text-xs text-slate-500">
                        {file.fileType.toUpperCase()} · {formatBytes(file.sizeBytes)} · {displayStatus(file.status)}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void onDownload(file.downloadUrl, file.fileName)}
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </Button>
                </div>
              ))}
              {job.files.length === 0 ? (
                <p className="px-4 py-5 text-sm text-slate-500">No production files have been generated for this order.</p>
              ) : null}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200">
            <div className="border-b border-slate-100 px-4 py-3">
              <h3 className="text-sm font-bold text-slate-900">Production history</h3>
            </div>
            <ol className="divide-y divide-slate-100">
              {job.history.map((entry) => (
                <li key={entry.id} className="flex gap-3 px-4 py-3">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-800">
                      {entry.fromStage ? getStageLabel(entry.fromStage) : "Job created"}
                      {entry.toStage && entry.toStage !== entry.fromStage
                        ? ` → ${getStageLabel(entry.toStage)}`
                        : ""}
                      {entry.status === "on_hold" ? " · On Hold" : ""}
                    </p>
                    {entry.note ? <p className="mt-0.5 text-xs text-slate-600">{entry.note}</p> : null}
                    <p className="mt-1 text-[11px] text-slate-400">
                      {entry.changedByName || "System"} · {formatDate(entry.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
              {job.history.length === 0 ? (
                <li className="px-4 py-5 text-sm text-slate-500">No production history has been recorded.</li>
              ) : null}
            </ol>
          </section>

          {canManage ? <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-bold text-slate-900">Update production</h3>
            <label className="mt-3 block text-xs font-semibold text-slate-600">
              Admin note
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={2}
                maxLength={1000}
                placeholder="Add context for the customer and production history"
                className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              {job.status === "on_hold" ? (
                <Button
                  disabled={busy}
                  onClick={() => void onJobStatusChange("active", note.trim())}
                >
                  {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
                  Resume job
                </Button>
              ) : job.status === "active" && job.stage !== "completed" ? (
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => void onJobStatusChange("on_hold", note.trim())}
                >
                  <PauseCircle className="h-4 w-4" /> Put on hold
                </Button>
              ) : null}

              {selectedStage ? (
                <>
                  <label className="flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700">
                    <span className="sr-only">Next production stage</span>
                    <select
                      value={selectedStage}
                      onChange={(event) => setTargetStage(event.target.value)}
                      className="max-w-[200px] bg-transparent outline-none"
                      disabled={busy || job.status !== "active"}
                    >
                      {availableStageOptions.map((stage) => (
                        <option key={stage} value={stage}>{getStageLabel(stage)}</option>
                      ))}
                    </select>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </label>
                  <Button
                    disabled={
                      busy ||
                      job.status !== "active" ||
                      (selectedStage === "in_production" && !readiness.eligible) ||
                      (selectedStage === "ready_for_production" &&
                        canMarkReadyWithoutProof &&
                        !canStartWithoutProof)
                    }
                    onClick={() => void onStageChange(selectedStage as PipelineStage, note.trim())}
                  >
                    {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />}
                    Move to {getStageLabel(selectedStage)}
                  </Button>
                </>
              ) : null}
            </div>
          </section> : (
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              Production changes are restricted to administrators. You can review this job and its files.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-slate-800">{value}</p>
    </div>
  );
}

export default function ProductionBoardPage() {
  const { user, ready } = useAuth();
  const [jobs, setJobs] = useState<ProductionJob[]>([]);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobDetails | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previewFile, setPreviewFile] = useState<PreviewFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const loadRequestId = useRef(0);

  const loadJobs = useCallback(async (pageNumber = 1, append = false) => {
    const requestId = ++loadRequestId.current;
    if (!ready) return;
    if (!user || !["admin", "staff"].includes(user.role)) {
      setJobs([]);
      setLoading(false);
      setLoadingMore(false);
      return;
    }

    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setLoadingMore(false);
    }
    setError(null);
    const params = new URLSearchParams({ page: String(pageNumber), limit: "20" });
    if (search.trim()) params.set("search", search.trim());
    if (stageFilter) params.set("stage", stageFilter);
    if (statusFilter) params.set("status", statusFilter);
    try {
      const results = await apiRequest<ProductionJob[]>(`/admin/production/jobs?${params.toString()}`);
      if (requestId !== loadRequestId.current) return;
      setJobs((current) => (append ? [...current, ...results] : results));
      setPage(pageNumber);
      setHasMore(results.length === 20);
    } catch (loadError: unknown) {
      if (requestId === loadRequestId.current) {
        setError(loadError instanceof Error ? loadError.message : "Production jobs could not be loaded.");
      }
    } finally {
      if (requestId === loadRequestId.current) {
        if (append) setLoadingMore(false);
        else setLoading(false);
      }
    }
  }, [ready, user, search, stageFilter, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      void loadJobs(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [loadJobs]);

  const openJob = async (jobId: string) => {
    setDetailLoading(true);
    setError(null);
    try {
      setSelectedJob(await apiRequest<JobDetails>(`/admin/production/jobs/${encodeURIComponent(jobId)}`));
    } catch (detailError: unknown) {
      setError(detailError instanceof Error ? detailError.message : "Production job could not be opened.");
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshSelectedJob = async (jobId: string) => {
    const refreshed = await apiRequest<JobDetails>(`/admin/production/jobs/${encodeURIComponent(jobId)}`);
    setSelectedJob(refreshed);
  };

  const updateProduction = async (
    body: { stage: PipelineStage; note?: string } | { status: "active" | "on_hold"; note?: string }
  ) => {
    if (!selectedJob) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/admin/production/jobs/${encodeURIComponent(selectedJob.id)}/status`, {
        method: "PATCH",
        body,
      });
      setNotice(`Production job for ${selectedJob.orderNumber} updated.`);
      await loadJobs(page);
      try {
        await refreshSelectedJob(selectedJob.id);
      } catch (refreshError: unknown) {
        setError(
          refreshError instanceof Error
            ? `Update saved, but job details could not be refreshed: ${refreshError.message}`
            : "Update saved, but job details could not be refreshed."
        );
      }
    } catch (updateError: unknown) {
      setError(updateError instanceof Error ? updateError.message : "Production update failed.");
    } finally {
      setBusy(false);
    }
  };

  const download = async (path: string, name: string) => {
    setError(null);
    try {
      await downloadPrivateFile(path, name);
    } catch (downloadError: unknown) {
      setError(downloadError instanceof Error ? downloadError.message : "Private file download failed.");
    }
  };

  const activeCount = jobs.filter((job) => job.status === "active" && job.stage !== "completed").length;
  const onHoldCount = jobs.filter((job) => job.status === "on_hold").length;
  const checklistReadyCount = jobs.filter(checklistReadyFromSummary).length;
  const completedCount = jobs.filter((job) => job.stage === "completed" || job.status === "completed").length;

  const filteredJobs = jobs;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Production"
        title="Production pipeline"
        description="Track payment, artwork, proof approval and print readiness before advancing work through production and dispatch."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active jobs" value={String(activeCount)} icon={Factory} tone="brand" />
        <StatCard label="Checklist ready" value={String(checklistReadyCount)} icon={ShieldCheck} tone="emerald" />
        <StatCard label="On hold" value={String(onHoldCount)} icon={PauseCircle} tone="amber" />
        <StatCard label="Completed" value={String(completedCount)} icon={CheckCircle2} tone="sky" />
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

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order, customer, product or assignee…"
              className="h-10 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <select
            value={stageFilter}
            onChange={(event) => setStageFilter(event.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700"
            aria-label="Filter by production stage"
          >
            {stageFilters.map((filter) => (
              <option key={filter.value} value={filter.value}>{filter.label}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700"
            aria-label="Filter by job status"
          >
            {statusFilters.map((filter) => (
              <option key={filter.value} value={filter.value}>{filter.label}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Loading production jobs…
          </p>
        ) : filteredJobs.length === 0 ? (
          <EmptyState
            icon={Factory}
            title="No production jobs found"
            description="New orders appear here as production jobs are created. Adjust your filters or search."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredJobs.map((job) => {
              const checklistReady = checklistReadyFromSummary(job);
              const artworkReady = job.orderItems.every(itemArtworkReady) && job.orderItems.length > 0;
              const proofReady = job.orderItems.every(
                (item) => !item.proofRequired || item.proofStatus === "approved"
              ) && job.orderItems.length > 0;
              return (
                <article key={job.id} className="grid gap-4 p-4 transition hover:bg-slate-50/70 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-sm font-bold text-slate-900">{job.orderNumber}</p>
                      <StatusBadge status={displayJobStage(job)} />
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-slate-800">{job.customerName}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {job.totalQuantity} units · {job.orderItems.length} product{job.orderItems.length === 1 ? "" : "s"}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Products</p>
                    <p className="mt-1 truncate text-sm text-slate-700">
                      {job.orderItems.map((item) => `${item.productName} × ${item.quantity}`).join(", ") || "No items"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Order: {displayStatus(job.orderStatus)} · Payment: {displayStatus(job.paymentStatus)} · {job.paymentProvider || "method unavailable"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Readiness</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <StatusBadge
                        status={artworkReady ? "Artwork ready" : "Artwork needed"}
                      />
                      <StatusBadge
                        status={proofReady ? "Proof ready" : "Proof pending"}
                      />
                      <StatusBadge status={checklistReady ? "Checklist clear" : "Review needed"} />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 lg:justify-end">
                    {job.dueAt ? (
                      <span className="hidden items-center gap-1 text-xs text-slate-500 xl:inline-flex">
                        <Clock3 className="h-3.5 w-3.5" /> {formatDate(job.dueAt)}
                      </span>
                    ) : null}
                    <Button variant="outline" size="sm" onClick={() => void openJob(job.id)}>
                      {detailLoading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
                      Details
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && hasMore ? (
          <div className="border-t border-slate-100 px-4 py-4 text-center">
            <Button
              variant="outline"
              disabled={loadingMore}
              onClick={() => void loadJobs(page + 1, true)}
            >
              {loadingMore ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
              {loadingMore ? "Loading…" : "Load more jobs"}
            </Button>
          </div>
        ) : null}
      </section>

      <p className="flex items-start gap-2 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-xs leading-5 text-slate-600">
        <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        Entering production is blocked unless the order is payment-eligible and its saved design, required approved proof, uploaded artwork review, and administrator-confirmed print specifications pass backend checks. Production-file generation keeps its own validation.
      </p>

      {selectedJob ? (
        <ProductionDetailDialog
          job={selectedJob}
          busy={busy}
          canManage={user?.role === "admin" || user?.role === "staff"}
          error={error}
          onClose={() => setSelectedJob(null)}
          onStageChange={(stage, note) => updateProduction({ stage, note })}
          onJobStatusChange={(status, note) => updateProduction({ status, note })}
          onPreview={setPreviewFile}
          onDownload={download}
        />
      ) : null}
      {previewFile ? <PreviewDialog file={previewFile} onClose={() => setPreviewFile(null)} /> : null}
    </div>
  );
}

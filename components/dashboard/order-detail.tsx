"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CreditCard,
  Download,
  FileImage,
  FileText,
  LoaderCircle,
  MapPin,
  MessageSquare,
  PackageCheck,
  Truck,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { ReorderButton } from "@/components/dashboard/reorder-button";
import { Button, buttonClasses } from "@/components/ui/button";
import { useAuth } from "@/lib/store/auth-context";
import { apiRequest, downloadPrivateFile } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";

type JsonRecord = Record<string, unknown>;

interface OrderItem {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number | string;
  total: number | string;
  configuration: JsonRecord;
  uploadId: string | null;
}

interface Payment {
  status: string;
  provider: string;
  amount: number | string;
}

interface CustomerOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  productionStage: string;
  subtotal: number | string;
  discount: number | string;
  gst: number | string;
  gstRate: number | string;
  taxType: string;
  total: number | string;
  currency: string;
  shippingAddress: JsonRecord | string | null;
  items: OrderItem[];
  payment: Payment | null;
  productionJob: { status: string; progress: number } | null;
}

interface OrderHistoryEntry {
  id: string;
  status: string;
  productionStage: string | null;
  note: string | null;
  createdAt: string;
}

interface ProductionHistoryEntry {
  id: string;
  fromStage: string | null;
  toStage: string;
  status: string;
  note: string | null;
  createdAt: string;
}

interface OrderStatus {
  status: string;
  productionStage: string;
  progress: number;
  history: OrderHistoryEntry[];
  productionHistory: ProductionHistoryEntry[];
}

interface Proof {
  id: string;
  orderItemId: string | null;
  version: number;
  status: "awaiting_approval" | "approved" | "changes_requested" | "superseded";
  feedback: string | null;
  createdAt: string;
  approvedAt: string | null;
  file: { id: string; name: string; mimeType: string; sizeBytes: number };
}

interface ArtworkReview {
  id: string;
  reviewStatus: string | null;
  reviewNotes: string | null;
  reviewedAt: string;
  reviewerName: string;
}

interface ArtworkHistoryResponse {
  artwork: {
    id: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    createdAt: string;
    reviewStatus: string;
    reviewNotes: string | null;
    reviewedAt: string | null;
  };
  history: ArtworkReview[];
}

interface ProductionFile {
  id: string;
  fileName: string;
  fileType: "pdf" | "png";
  status: "processing" | "ready" | "failed" | "flagged";
  downloadUrl: string;
}

interface OrderPageData {
  order: CustomerOrder;
  orderStatus: OrderStatus;
  proofs: Proof[];
  artwork: ArtworkHistoryResponse[];
  productionFiles: ProductionFile[];
  artworkError: boolean;
}

interface TimelineItem {
  id: string;
  createdAt: string;
  label: string;
  note: string | null;
}

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: "Pending",
    pending_payment: "Payment Due",
    paid: "Paid",
    in_production: "In Production",
    shipped: "Shipped",
    delivered: "Delivered",
    cancellation_requested: "Cancellation Requested",
    cancelled: "Cancelled",
    failed: "Failed",
    refunded: "Refunded",
    awaiting_approval: "Awaiting Approval",
    changes_requested: "Changes Requested",
    superseded: "Superseded",
    active: "Active",
    on_hold: "On Hold",
    completed: "Completed",
    flagged: "Under Review",
    processing: "Processing",
    ready: "Ready",
  };
  return labels[status] || status.replaceAll("_", " ");
}

function stageLabel(stage: string | null | undefined): string {
  if (!stage) return "Status update";
  const labels: Record<string, string> = {
    quote: "Awaiting Payment",
    order: "Awaiting Review",
    artwork: "Artwork Review",
    proof: "Proof Review",
    production: "In Production",
    awaiting_review: "Awaiting Review",
    awaiting_proof_approval: "Awaiting Proof Approval",
    ready_for_production: "Ready for Production",
    in_production: "In Production",
    quality_check: "Quality Check",
    ready_for_dispatch: "Ready for Dispatch",
    dispatched: "Dispatched",
    completed: "Completed",
  };
  return labels[stage] || statusLabel(stage);
}

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

function stringValue(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function itemConfiguration(configuration: JsonRecord): string[] {
  const resolved = asRecord(configuration.resolved);
  const fields: Array<[string, unknown]> = [
    ["Size", resolved.size ?? configuration.size],
    ["Material", resolved.material ?? resolved.stock ?? configuration.material ?? configuration.stock],
    ["Finish", resolved.finish ?? configuration.finish],
    ["Turnaround", resolved.turnaround ?? configuration.turnaround],
    ["Orientation", resolved.orientation ?? configuration.orientation],
    ["Shape", resolved.shape ?? configuration.shape],
  ];
  const width = stringValue(configuration.width);
  const height = stringValue(configuration.height);
  if (width && height) {
    fields.push(["Dimensions", `${width} × ${height} ${stringValue(configuration.unit) || "mm"}`]);
  }
  return fields
    .map(([label, value]) => {
      const text = stringValue(value);
      return text ? `${label}: ${text}` : null;
    })
    .filter((value): value is string => value !== null);
}

function addressLines(address: CustomerOrder["shippingAddress"]): string[] {
  if (typeof address === "string") return address.trim() ? [address] : [];
  const value = asRecord(address);
  const fields = [
    value.name,
    value.company,
    value.line1,
    value.line2,
    value.addressLine1,
    value.addressLine2,
    [value.city, value.state, value.zip || value.postalCode].filter(Boolean).join(", "),
    value.country,
    value.phone,
  ];
  return fields.map(stringValue).filter((line): line is string => line !== null);
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

async function loadOrderPage(id: string): Promise<OrderPageData> {
  const [order, orderStatus, proofs, productionFiles] = await Promise.all([
    apiRequest<CustomerOrder>(`/orders/${encodeURIComponent(id)}`),
    apiRequest<OrderStatus>(`/orders/${encodeURIComponent(id)}/status`),
    apiRequest<Proof[]>(`/proofs/order/${encodeURIComponent(id)}`),
    apiRequest<ProductionFile[]>(`/production-files/order/${encodeURIComponent(id)}`),
  ]);
  const uploadIds = [...new Set(order.items.map((item) => item.uploadId).filter((value): value is string => Boolean(value)))];
  const artworkResults = await Promise.allSettled(
    uploadIds.map((uploadId) =>
      apiRequest<ArtworkHistoryResponse>(`/uploads/${encodeURIComponent(uploadId)}/review-history`)
    )
  );
  const artwork = artworkResults.flatMap((result) =>
    result.status === "fulfilled" ? [result.value] : []
  );
  return {
    order,
    orderStatus,
    proofs,
    artwork,
    productionFiles,
    artworkError: artworkResults.some((result) => result.status === "rejected"),
  };
}

export function OrderDetail({ id }: { id: string }) {
  const { user, ready } = useAuth();
  const [data, setData] = useState<OrderPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [proofNotes, setProofNotes] = useState<Record<string, string>>({});
  const [busyProofId, setBusyProofId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!user || user.role !== "customer") {
      setData(null);
      setError("Sign in with a customer account to view this order.");
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    void loadOrderPage(id)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "The order could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, ready, user]);

  const timeline = useMemo<TimelineItem[]>(() => {
    if (!data) return [];
    return [
      ...data.orderStatus.history.map((entry) => ({
        id: `order-${entry.id}`,
        createdAt: entry.createdAt,
        label: `Order: ${statusLabel(entry.status)}${entry.productionStage ? ` · ${stageLabel(entry.productionStage)}` : ""}`,
        note: entry.note,
      })),
      ...data.orderStatus.productionHistory.map((entry) => ({
        id: `production-${entry.id}`,
        createdAt: entry.createdAt,
        label: `Production: ${entry.fromStage ? `${stageLabel(entry.fromStage)} → ` : ""}${stageLabel(entry.toStage)} · ${statusLabel(entry.status)}`,
        note: entry.note,
      })),
    ].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [data]);

  const refresh = useCallback(async () => {
    const updated = await loadOrderPage(id);
    setData(updated);
    return updated;
  }, [id]);

  const reviewProof = async (proof: Proof, action: "approve" | "request-changes") => {
    const feedback = proofNotes[proof.id]?.trim() || "";
    if (action === "request-changes" && !feedback) {
      setError("Add a note describing the changes you want.");
      return;
    }

    setBusyProofId(proof.id);
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/proofs/${encodeURIComponent(proof.id)}/${action === "approve" ? "approve" : "request-changes"}`, {
        method: "POST",
        body: action === "approve" ? { feedback: feedback || undefined } : { feedback },
      });
      setNotice(action === "approve" ? `Proof version ${proof.version} approved.` : `Change request sent for proof version ${proof.version}.`);
      try {
        await refresh();
      } catch (refreshError: unknown) {
        setError(
          refreshError instanceof Error
            ? `Your proof decision was saved, but the order could not be refreshed: ${refreshError.message}`
            : "Your proof decision was saved, but the order could not be refreshed."
        );
      }
    } catch (reviewError: unknown) {
      setError(reviewError instanceof Error ? reviewError.message : "The proof decision could not be saved.");
    } finally {
      setBusyProofId(null);
    }
  };

  const download = async (fileId: string, fileName: string, path: string) => {
    setDownloadingId(fileId);
    setError(null);
    try {
      await downloadPrivateFile(path, fileName);
    } catch (downloadError: unknown) {
      setError(downloadError instanceof Error ? downloadError.message : "The file could not be downloaded.");
    } finally {
      setDownloadingId(null);
    }
  };

  if (!ready || loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-500">
        <LoaderCircle className="h-4 w-4 animate-spin" /> Loading your order…
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <Link href="/dashboard/orders" className={buttonClasses({ variant: "ghost", size: "sm" })}>
          <ArrowLeft className="h-4 w-4" /> Back to orders
        </Link>
        <EmptyState
          icon={FileText}
          title="Order unavailable"
          description={error || "This order could not be found or is not available to your account."}
          action={
            !user ? (
              <Link href="/login" className={buttonClasses({ size: "sm" })}>Sign in</Link>
            ) : (
              <Link href="/dashboard/orders" className={buttonClasses({ size: "sm" })}>My orders</Link>
            )
          }
        />
      </div>
    );
  }

  const { order, orderStatus } = data;
  const address = addressLines(order.shippingAddress);
  const artworkById = new Map(data.artwork.map((entry) => [entry.artwork.id, entry]));

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to orders
      </Link>

      <PageHeader
        eyebrow={`Order ${order.orderNumber}`}
        title={order.items.map((item) => item.productName).join(", ") || "Order details"}
        description={`Placed ${formatDate(order.createdAt)} · ${order.payment?.provider === "cod" ? "Cash on delivery" : order.payment?.provider || "Payment details unavailable"}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <ReorderButton
              orderId={order.id}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            />
            <Link href="/#contact" className={buttonClasses({ variant: "dark", size: "md" })}>
              <MessageSquare className="h-4 w-4" /> Get help
            </Link>
          </div>
        }
      />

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
      {data.artworkError ? (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Some linked artwork review history could not be loaded.
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Order status" value={statusLabel(order.status)} />
        <SummaryCard label="Production status" value={stageLabel(order.productionStage)} />
        <SummaryCard label="Payment status" value={statusLabel(order.payment?.status || "unavailable")} />
        <SummaryCard
          label="Payment method"
          value={order.payment?.provider === "cod" ? "Cash on delivery" : order.payment?.provider || "Unavailable"}
        />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Order &amp; production timeline</h2>
            <p className="mt-1 text-xs text-slate-500">Chronological updates from order and production history.</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <PackageCheck className="h-4 w-4 text-brand-600" />
            {orderStatus.progress}% complete
          </div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-brand-600 transition-all"
            style={{ width: `${Math.min(100, Math.max(0, orderStatus.progress))}%` }}
          />
        </div>
        {timeline.length ? (
          <ol className="mt-5 space-y-0">
            {timeline.map((entry, index) => (
              <li key={entry.id} className="relative flex gap-3 pb-5 last:pb-0">
                {index < timeline.length - 1 ? (
                  <span className="absolute left-[7px] top-4 h-full w-px bg-slate-200" aria-hidden="true" />
                ) : null}
                <span className="relative mt-1 h-4 w-4 shrink-0 rounded-full border-2 border-brand-500 bg-white" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                    <p className="text-sm font-semibold text-slate-800">{entry.label}</p>
                    <time className="text-xs text-slate-500">{formatDateTime(entry.createdAt)}</time>
                  </div>
                  {entry.note ? <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">{entry.note}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-5 text-sm text-slate-500">No status history has been recorded yet.</p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-slate-900">Products and configurations</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {order.items.map((item) => {
                const config = itemConfiguration(asRecord(item.configuration));
                return (
                  <article key={item.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{item.productName}</p>
                      <p className="mt-1 text-xs text-slate-500">Quantity: {item.quantity}</p>
                      {config.length ? (
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">{config.join(" · ")}</p>
                      ) : null}
                    </div>
                    <div className="shrink-0 text-left sm:text-right">
                      <p className="text-sm font-bold text-slate-900">{formatCurrency(Number(item.total))}</p>
                      <p className="text-xs text-slate-500">{formatCurrency(Number(item.unitPrice))} each</p>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="space-y-2 border-t border-slate-100 px-5 py-4 text-sm">
              <AmountRow label="Subtotal" value={Number(order.subtotal)} />
              {Number(order.discount) > 0 ? <AmountRow label="Discount" value={-Number(order.discount)} /> : null}
              <AmountRow label={`${order.taxType || "GST"} (${Number(order.gstRate) * 100}%)`} value={Number(order.gst)} />
              <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-900">
                <span>Order total</span>
                <span>{formatCurrency(Number(order.total))}</span>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Artwork and review history</h2>
                <p className="mt-1 text-xs text-slate-500">Artwork is private to your account and linked order.</p>
              </div>
              <FileImage className="h-5 w-5 text-brand-600" />
            </div>
            {order.items.some((item) => item.uploadId) ? (
              <div className="mt-4 space-y-4">
                {order.items.filter((item) => item.uploadId).map((item) => {
                  const record = artworkById.get(item.uploadId as string);
                  const artwork = record?.artwork;
                  const history = record?.history.length
                    ? record.history
                    : artwork?.reviewedAt
                      ? [{
                          id: `current-${artwork.id}`,
                          reviewStatus: artwork.reviewStatus,
                          reviewNotes: artwork.reviewNotes,
                          reviewedAt: artwork.reviewedAt,
                          reviewerName: "Review team",
                        }]
                      : [];
                  return (
                    <article key={`${item.id}-${item.uploadId}`} className="rounded-xl border border-slate-200 p-4">
                      {artwork ? (
                        <>
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-slate-900">{artwork.originalName}</p>
                              <p className="mt-1 text-xs text-slate-500">
                                For {item.productName} · uploaded {formatDate(artwork.createdAt)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={statusLabel(artwork.reviewStatus)} />
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={downloadingId === artwork.id}
                                onClick={() => void download(
                                  artwork.id,
                                  artwork.originalName,
                                  `/uploads/${encodeURIComponent(artwork.id)}/download`
                                )}
                              >
                                {downloadingId === artwork.id ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                                Download
                              </Button>
                            </div>
                          </div>
                          {history.length ? (
                            <ol className="mt-4 space-y-3 border-l border-slate-200 pl-4">
                              {history.map((entry) => (
                                <li key={entry.id} className="relative">
                                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-brand-500 ring-2 ring-white" />
                                  <p className="text-xs font-semibold text-slate-800">
                                    {statusLabel(entry.reviewStatus || "uploaded")}
                                    <span className="ml-1 font-normal text-slate-500">· {entry.reviewerName}</span>
                                  </p>
                                  <time className="text-[11px] text-slate-500">{formatDateTime(entry.reviewedAt)}</time>
                                  {entry.reviewNotes ? <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">{entry.reviewNotes}</p> : null}
                                </li>
                              ))}
                            </ol>
                          ) : (
                            <p className="mt-3 text-xs text-slate-500">No artwork review has been recorded yet.</p>
                          )}
                        </>
                      ) : (
                        <p className="text-sm text-slate-600">Linked artwork details are unavailable.</p>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                No separate artwork upload is attached to these order items.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Proof versions</h2>
                <p className="mt-1 text-xs text-slate-500">Review the submitted proof before production proceeds.</p>
              </div>
              <FileText className="h-5 w-5 text-brand-600" />
            </div>
            {data.proofs.length ? (
              <div className="mt-4 space-y-4">
                {data.proofs.map((proof) => {
                  const canApprove = proof.status === "awaiting_approval";
                  const canRequestChanges = ["awaiting_approval", "approved"].includes(proof.status);
                  return (
                    <article key={proof.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900">Version {proof.version}</p>
                            <StatusBadge status={statusLabel(proof.status)} />
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {proof.file.name} · submitted {formatDate(proof.createdAt)}
                            {proof.approvedAt ? ` · approved ${formatDate(proof.approvedAt)}` : ""}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={downloadingId === proof.id}
                          onClick={() => void download(
                            proof.id,
                            proof.file.name,
                            `/uploads/${encodeURIComponent(proof.file.id)}/download`
                          )}
                        >
                          {downloadingId === proof.id ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                          View / download
                        </Button>
                      </div>
                      {proof.feedback ? (
                        <p className="mt-3 whitespace-pre-wrap rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                          Review note: {proof.feedback}
                        </p>
                      ) : null}
                      {canRequestChanges ? (
                        <div className="mt-4 space-y-2">
                          <label htmlFor={`proof-feedback-${proof.id}`} className="text-xs font-semibold text-slate-700">
                            {canApprove ? "Optional approval note or requested changes" : "Request a revision"}
                          </label>
                          <textarea
                            id={`proof-feedback-${proof.id}`}
                            value={proofNotes[proof.id] || ""}
                            onChange={(event) => setProofNotes((current) => ({ ...current, [proof.id]: event.target.value }))}
                            rows={2}
                            maxLength={2000}
                            placeholder="Add a note for the production team"
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                          />
                          <div className="flex flex-wrap gap-2">
                            {canApprove ? (
                              <Button
                                disabled={busyProofId === proof.id}
                                onClick={() => void reviewProof(proof, "approve")}
                              >
                                {busyProofId === proof.id ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                                Approve proof
                              </Button>
                            ) : null}
                            <Button
                              variant="outline"
                              disabled={busyProofId === proof.id || !proofNotes[proof.id]?.trim()}
                              onClick={() => void reviewProof(proof, "request-changes")}
                            >
                              <MessageSquare className="h-4 w-4" /> Request changes
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                No proof versions have been submitted for this order yet.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Production files</h2>
                <p className="mt-1 text-xs text-slate-500">Only ready files are available for private download.</p>
              </div>
              <Truck className="h-5 w-5 text-brand-600" />
            </div>
            {data.productionFiles.length ? (
              <div className="mt-4 divide-y divide-slate-100">
                {data.productionFiles.map((file) => (
                  <div key={file.id} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">{file.fileName}</p>
                      <p className="mt-1 text-xs text-slate-500">{file.fileType.toUpperCase()} · {statusLabel(file.status)}</p>
                    </div>
                    {file.status === "ready" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={downloadingId === file.id}
                        onClick={() => void download(file.id, file.fileName, file.downloadUrl)}
                      >
                        {downloadingId === file.id ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                        Download
                      </Button>
                    ) : (
                      <StatusBadge status={statusLabel(file.status)} />
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                Production files will appear here when generated and ready.
              </p>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <MapPin className="h-4 w-4 text-brand-600" /> Delivery address
            </h2>
            {address.length ? (
              <address className="mt-3 space-y-0.5 text-sm not-italic leading-relaxed text-slate-600">
                {address.map((line, index) => <p key={`${index}-${line}`}>{line}</p>)}
              </address>
            ) : (
              <p className="mt-3 text-sm text-slate-500">No delivery address recorded.</p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CreditCard className="h-4 w-4 text-brand-600" /> Payment
            </h2>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-sm text-slate-600">Payment status</span>
              <StatusBadge status={statusLabel(order.payment?.status || "unavailable")} />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {order.payment?.provider === "cod" ? "Cash on delivery" : order.payment?.provider || "Payment method unavailable"}
            </p>
            <p className="mt-4 border-t border-slate-100 pt-3 text-sm font-semibold text-slate-900">
              Order total: {formatCurrency(Number(order.total))}
            </p>
          </section>

          <section className="rounded-2xl border border-brand-200 bg-brand-50/60 p-5">
            <h2 className="text-sm font-bold text-slate-900">Need help?</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Contact the team if you have a question about this order or its artwork.
            </p>
            <Link href="/#contact" className={buttonClasses({ size: "sm", className: "mt-3 w-full" })}>
              Contact support
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-bold text-slate-900">{value}</p>
    </div>
  );
}

function AmountRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-slate-600">
      <span>{label}</span>
      <span className="font-medium">{formatCurrency(value)}</span>
    </div>
  );
}

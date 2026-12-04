"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Download, Eye, FileImage, FilePlus2, Trash2, Upload, X } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { apiRequest, downloadPrivateFile, fetchPrivateFile, uploadFile } from "@/lib/api";

interface ArtworkUpload {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  reviewStatus: "uploaded" | "under_review" | "approved" | "changes_required";
  reviewNotes: string | null;
  downloadUrl: string;
}

interface OrderItem {
  id: string;
  productName: string;
  uploadId: string | null;
}

interface CustomerOrder {
  id: string;
  orderNumber: string;
  status: string;
  items: OrderItem[];
}

const ACCEPTED_EXTENSIONS = ["pdf", "ai", "png", "jpg", "jpeg", "svg"];

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function CustomerArtworkPage() {
  const [uploads, setUploads] = useState<ArtworkUpload[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedItems, setSelectedItems] = useState<Record<string, string>>({});
  const [busyUploadId, setBusyUploadId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ upload: ArtworkUpload; url: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [artwork, customerOrders] = await Promise.all([
        apiRequest<ArtworkUpload[]>("/uploads?kind=artwork&limit=100"),
        apiRequest<CustomerOrder[]>("/customer/orders?limit=100"),
      ]);
      setUploads(artwork);
      setOrders(customerOrders);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load artwork.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

  const orderItems = useMemo(
    () =>
      orders
        .filter((order) => ["pending_payment", "paid"].includes(order.status))
        .flatMap((order) =>
          order.items.map((item) => ({
            ...item,
            orderId: order.id,
            orderNumber: order.orderNumber,
          }))
        ),
    [orders]
  );

  const uploadArtwork = async (file?: File) => {
    if (!file || progress !== null) return;
    setError(null);
    setNotice(null);
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!ACCEPTED_EXTENSIONS.includes(extension || "")) {
      setError("Choose a PDF, AI, PNG, JPG, or SVG file.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError("Artwork files must be 50 MB or smaller.");
      return;
    }

    setProgress(0);
    try {
      await uploadFile<ArtworkUpload[]>("/uploads/artwork", file, setProgress);
      setNotice("Artwork uploaded successfully.");
      await loadData();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Artwork upload failed.");
    } finally {
      setProgress(null);
    }
  };

  const attachArtwork = async (upload: ArtworkUpload) => {
    const [orderId, itemId] = (selectedItems[upload.id] || "").split(":");
    if (!orderId || !itemId) {
      setError("Choose an order item before attaching this artwork.");
      return;
    }
    setBusyUploadId(upload.id);
    setError(null);
    try {
      await apiRequest(`/orders/${orderId}/items/${itemId}/artwork`, {
        method: "PATCH",
        body: { uploadId: upload.id },
      });
      setNotice(`${upload.originalName} attached to the order item.`);
      await loadData();
    } catch (attachError) {
      setError(attachError instanceof Error ? attachError.message : "Could not attach the artwork.");
    } finally {
      setBusyUploadId(null);
    }
  };

  const detachArtwork = async (upload: ArtworkUpload, orderId: string, itemId: string) => {
    setBusyUploadId(upload.id);
    setError(null);
    try {
      await apiRequest(`/orders/${orderId}/items/${itemId}/artwork`, {
        method: "PATCH",
        body: { uploadId: null },
      });
      setNotice(`${upload.originalName} removed from the order item.`);
      await loadData();
    } catch (detachError) {
      setError(detachError instanceof Error ? detachError.message : "Could not remove artwork from the order.");
    } finally {
      setBusyUploadId(null);
    }
  };

  const removeArtwork = async (upload: ArtworkUpload) => {
    setBusyUploadId(upload.id);
    setError(null);
    try {
      await apiRequest(`/uploads/${upload.id}`, { method: "DELETE" });
      setNotice("Artwork removed.");
      await loadData();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Could not remove the artwork.");
    } finally {
      setBusyUploadId(null);
    }
  };

  const openPreview = async (upload: ArtworkUpload) => {
    setError(null);
    try {
      const blob = await fetchPrivateFile(upload.downloadUrl);
      setPreview({ upload, url: URL.createObjectURL(blob) });
    } catch (previewError) {
      setError(previewError instanceof Error ? previewError.message : "Could not preview artwork.");
    }
  };

  const downloadArtwork = async (upload: ArtworkUpload) => {
    setError(null);
    try {
      await downloadPrivateFile(upload.downloadUrl, upload.originalName);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Could not download artwork.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Artwork library"
        title="Your artwork"
        description="Upload print files, attach them to eligible orders, and track review feedback."
      />

      <label
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void uploadArtwork(event.dataTransfer.files[0]);
        }}
        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center shadow-sm transition hover:border-brand-400 hover:bg-brand-50/30"
      >
        <FilePlus2 className="h-7 w-7 text-brand-600" />
        <span className="mt-2 text-sm font-bold text-slate-900">Drop artwork here or browse</span>
        <span className="mt-1 text-xs text-slate-500">PDF, AI, PNG, JPG, or SVG · 50 MB maximum</span>
        <input
          type="file"
          className="sr-only"
          accept=".pdf,.ai,.png,.jpg,.jpeg,.svg"
          disabled={progress !== null}
          onChange={(event) => {
            void uploadArtwork(event.target.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
      </label>

      {progress !== null ? (
        <div className="rounded-xl border border-slate-200 bg-white p-3" aria-live="polite">
          <div className="flex justify-between text-xs text-slate-600">
            <span>Uploading artwork…</span><span>{progress}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      ) : null}
      {error ? <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {notice ? <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}

      {loading ? (
        <p className="py-8 text-center text-sm text-slate-500">Loading your artwork…</p>
      ) : uploads.length === 0 ? (
        <EmptyState
          icon={FileImage}
          title="No artwork uploaded yet"
          description="Your private artwork library will appear here after you upload a print file."
        />
      ) : (
        <div className="space-y-3">
          {uploads.map((upload) => {
            const attachedItems = orders.flatMap((order) =>
              order.items
                .filter((item) => item.uploadId === upload.id)
                .map((item) => ({ ...item, orderId: order.id, orderNumber: order.orderNumber }))
            );
            return (
              <article key={upload.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">{upload.originalName}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatBytes(upload.sizeBytes)} · {new Date(upload.createdAt).toLocaleDateString()} · {upload.reviewStatus.replaceAll("_", " ")}
                    </p>
                    {upload.reviewNotes ? <p className="mt-1 text-xs text-amber-700">{upload.reviewNotes}</p> : null}
                    {attachedItems.length ? (
                      <div className="mt-1 space-y-1">
                        {attachedItems.map((item) => (
                          <div key={`${item.orderId}:${item.id}`} className="flex flex-wrap items-center gap-2 text-xs text-emerald-700">
                            <span>Attached: {item.orderNumber} · {item.productName}</span>
                            {["pending_payment", "paid"].includes(orders.find((order) => order.id === item.orderId)?.status || "") ? (
                              <button
                                type="button"
                                disabled={busyUploadId === upload.id}
                                onClick={() => void detachArtwork(upload, item.orderId, item.id)}
                                className="font-semibold underline underline-offset-2"
                              >
                                Remove
                              </button>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {["image/png", "image/jpeg"].includes(upload.mimeType) ? (
                      <Button variant="outline" size="sm" onClick={() => void openPreview(upload)}>
                        <Eye className="h-3.5 w-3.5" /> Preview
                      </Button>
                    ) : null}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void downloadArtwork(upload)}
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyUploadId === upload.id}
                      onClick={() => void removeArtwork(upload)}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </Button>
                  </div>
                </div>
                {orderItems.length > 0 ? (
                  <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row">
                    <select
                      value={selectedItems[upload.id] || ""}
                      onChange={(event) => setSelectedItems((current) => ({ ...current, [upload.id]: event.target.value }))}
                      className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
                      aria-label={`Choose order item for ${upload.originalName}`}
                    >
                      <option value="">Attach to an eligible order item…</option>
                      {orderItems.map((item) => (
                        <option key={`${item.orderId}:${item.id}`} value={`${item.orderId}:${item.id}`}>
                          {item.orderNumber} · {item.productName}
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      disabled={busyUploadId === upload.id}
                      onClick={() => void attachArtwork(upload)}
                    >
                      Attach to order
                    </Button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {preview ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4" role="dialog" aria-modal="true" aria-label={`Preview ${preview.upload.originalName}`}>
          <div className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="truncate text-sm font-bold text-slate-900">{preview.upload.originalName}</p>
              <button type="button" onClick={() => setPreview(null)} aria-label="Close preview" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative h-[70vh] bg-slate-100">
              <Image src={preview.url} alt={`Preview of ${preview.upload.originalName}`} fill unoptimized className="object-contain" />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

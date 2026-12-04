"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Download, Eye, FileImage, Search, X } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiRequest, downloadPrivateFile, fetchPrivateFile } from "@/lib/api";

type ReviewStatus = "uploaded" | "under_review" | "approved" | "changes_required";

interface ArtworkUpload {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  reviewStatus: ReviewStatus;
  reviewNotes: string | null;
  downloadUrl: string;
  customerName: string;
  customerEmail: string;
  orderNumbers: string[];
}

const reviewOptions: { value: ReviewStatus; label: string }[] = [
  { value: "uploaded", label: "Uploaded" },
  { value: "under_review", label: "Under review" },
  { value: "approved", label: "Approved" },
  { value: "changes_required", label: "Changes required" },
];

export default function AdminArtworkPage() {
  const [uploads, setUploads] = useState<ArtworkUpload[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ upload: ArtworkUpload; url: string } | null>(null);

  const loadUploads = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ limit: "100" });
    if (filter) params.set("reviewStatus", filter);
    if (search.trim()) params.set("search", search.trim());
    try {
      const result = await apiRequest<ArtworkUpload[]>(`/admin/artwork?${params.toString()}`);
      setUploads(result);
      setNotes((current) => ({
        ...current,
        ...Object.fromEntries(result.map((upload) => [upload.id, upload.reviewNotes || ""])),
      }));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load artwork.");
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void loadUploads(), search ? 250 : 0);
    return () => window.clearTimeout(timeout);
  }, [loadUploads, search]);

  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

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

  const updateReview = async (upload: ArtworkUpload, reviewStatus: ReviewStatus) => {
    setBusyId(upload.id);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiRequest<ArtworkUpload>(`/admin/artwork/${upload.id}/review`, {
        method: "PATCH",
        body: { reviewStatus, reviewNotes: notes[upload.id]?.trim() || null },
      });
      setUploads((current) => current.map((item) => item.id === upload.id ? { ...item, ...updated } : item));
      setNotice(`Review updated for ${upload.originalName}.`);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update artwork review.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Files & reports"
        title="Artwork review"
        description="Review customer artwork, download originals privately, and provide actionable feedback."
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search customer or filename…"
            className="h-10 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700"
          aria-label="Filter by review status"
        >
          <option value="">All review statuses</option>
          {reviewOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>

      {error ? <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {notice ? <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}

      {loading ? (
        <p className="py-8 text-center text-sm text-slate-500">Loading artwork…</p>
      ) : uploads.length === 0 ? (
        <EmptyState icon={FileImage} title="No artwork to review" description="Customer uploads will appear here." />
      ) : (
        <div className="space-y-4">
          {uploads.map((upload) => (
            <article key={upload.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="break-all text-sm font-bold text-slate-900">{upload.originalName}</h2>
                    <StatusBadge status={upload.reviewStatus.replaceAll("_", " ")} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {upload.customerName} · {upload.customerEmail} · {new Date(upload.createdAt).toLocaleString()}
                  </p>
                  {upload.orderNumbers.length ? (
                    <p className="mt-1 text-xs text-slate-600">Orders: {upload.orderNumbers.join(", ")}</p>
                  ) : null}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void downloadArtwork(upload)}
                >
                  <Download className="h-3.5 w-3.5" /> Download original
                </Button>
                {["image/png", "image/jpeg"].includes(upload.mimeType) ? (
                  <Button variant="outline" size="sm" onClick={() => void openPreview(upload)}>
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </Button>
                ) : null}
              </div>

              <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 lg:grid-cols-[1fr_auto]">
                <textarea
                  value={notes[upload.id] || ""}
                  onChange={(event) => setNotes((current) => ({ ...current, [upload.id]: event.target.value }))}
                  rows={2}
                  maxLength={1000}
                  placeholder="Add review feedback (optional)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={upload.reviewStatus}
                    onChange={(event) => {
                      const option = reviewOptions.find((item) => item.value === event.target.value);
                      if (option) void updateReview(upload, option.value);
                    }}
                    disabled={busyId === upload.id}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
                    aria-label={`Set review status for ${upload.originalName}`}
                  >
                    {reviewOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                  <Button
                    size="sm"
                    disabled={busyId === upload.id}
                    onClick={() => void updateReview(upload, upload.reviewStatus)}
                  >
                    Save feedback
                  </Button>
                </div>
              </div>
            </article>
          ))}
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

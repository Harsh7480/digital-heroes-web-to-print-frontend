"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Download,
  FileText,
  FolderOpen,
  LoaderCircle,
  RefreshCw,
  Search,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiRequest, downloadPrivateFile } from "@/lib/api";
import { useAuth } from "@/lib/store/auth-context";
import { cn, formatDate } from "@/lib/utils";

const filters = ["All", "Ready", "Processing", "Flagged", "Failed"] as const;
type FileStatus = "processing" | "ready" | "failed" | "flagged";

interface BackendOrder {
  id: string;
  orderNumber: string;
  status: string;
  createdAt: string;
  items: Array<{ productName?: string; quantity: number }>;
}

interface ProductionFile {
  id: string;
  orderId: string;
  fileName: string;
  fileType: "pdf" | "png";
  sizeBytes: number;
  status: FileStatus;
  createdAt: string;
  downloadUrl: string;
}

interface OrderFiles {
  order: BackendOrder;
  files: ProductionFile[];
}

function isGeneratable(status: string) {
  return ["paid", "in_production", "shipped", "delivered"].includes(status);
}

function displayFileStatus(status: FileStatus) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function formatBytes(size: number) {
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ProductionFilesPage() {
  const { user, ready } = useAuth();
  const [orders, setOrders] = useState<OrderFiles[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingOrderId, setGeneratingOrderId] = useState<string | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");

  const loadData = useCallback(async () => {
    if (!ready) return;
    if (!user || user.role !== "admin") {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const backendOrders = await apiRequest<BackendOrder[]>("/admin/orders?limit=100");
      const fileErrors: string[] = [];
      const results = await Promise.all(
        backendOrders.map(async (order): Promise<OrderFiles> => {
          try {
            const files = await apiRequest<ProductionFile[]>(
              `/production-files/order/${order.id}`
            );
            return { order, files };
          } catch (fileError) {
            fileErrors.push(fileError instanceof Error ? fileError.message : "Unknown file-list error");
            return { order, files: [] };
          }
        })
      );
      setOrders(results);
      if (fileErrors.length) {
        setError(`Some file records could not be loaded: ${fileErrors[0]}`);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Production files could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [ready, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const files = useMemo(
    () =>
      orders.flatMap(({ order, files: orderFiles }) =>
        orderFiles.map((file) => ({ ...file, orderNumber: order.orderNumber }))
      ),
    [orders]
  );
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return files.filter((file) => {
      if (filter !== "All" && displayFileStatus(file.status) !== filter) return false;
      return (
        !term ||
        file.fileName.toLowerCase().includes(term) ||
        file.orderNumber.toLowerCase().includes(term)
      );
    });
  }, [files, query, filter]);

  const generate = async (record: OrderFiles) => {
    const hasFiles = record.files.length > 0;
    if (
      hasFiles &&
      !window.confirm(
        `Generate a new version for ${record.order.orderNumber}? Existing production files will be retained.`
      )
    ) {
      return;
    }

    setGeneratingOrderId(record.order.id);
    setError(null);
    setNotice(null);
    try {
      const result = await apiRequest<{ generated: number; status: string }>(
        `/production-files/generate/${record.order.id}`,
        { method: "POST", body: { force: hasFiles } }
      );
      setNotice(
        `${result.generated} production files generated for ${record.order.orderNumber} (${result.status}).`
      );
      await loadData();
    } catch (generationError) {
      setError(
        generationError instanceof Error
          ? generationError.message
          : "Production file generation failed."
      );
    } finally {
      setGeneratingOrderId(null);
    }
  };

  const download = async (file: ProductionFile) => {
    setDownloadingFileId(file.id);
    setError(null);
    try {
      await downloadPrivateFile(file.downloadUrl, file.fileName);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "File download failed.");
    } finally {
      setDownloadingFileId(null);
    }
  };

  const readyCount = files.filter((file) => file.status === "ready").length;
  const processingCount = files.filter((file) => file.status === "processing").length;
  const flaggedCount = files.filter((file) => file.status === "flagged").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Files & reports"
        title="Production files"
        description="Generate server-rendered print files from approved designs and manage private downloads."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total files" value={String(files.length)} icon={FolderOpen} tone="brand" />
        <StatCard label="Ready" value={String(readyCount)} icon={FolderOpen} tone="emerald" />
        <StatCard label="Processing" value={String(processingCount)} icon={RefreshCw} tone="amber" />
        <StatCard label="Flagged" value={String(flaggedCount)} icon={FolderOpen} tone="rose" />
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      ) : null}

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-semibold text-slate-900">Production queue</h2>
          <p className="mt-1 text-xs text-slate-500">
            Exact product dimensions, bleed and safe margins must be confirmed by an administrator before generation.
          </p>
        </div>
        {orders.map((record) => (
          <div
            key={record.order.id}
            className="flex flex-col gap-3 rounded-xl border border-slate-100 p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold text-slate-700">
                {record.order.orderNumber}
              </p>
              <p className="mt-1 truncate text-sm text-slate-600">
                {record.order.items.map((item) => item.productName || "Print product").join(", ")}
              </p>
              <p className="text-xs capitalize text-slate-400">{record.order.status.replaceAll("_", " ")}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={
                !isGeneratable(record.order.status) ||
                generatingOrderId === record.order.id
              }
              onClick={() => void generate(record)}
              title={
                isGeneratable(record.order.status)
                  ? undefined
                  : "Production files are available after the order is paid."
              }
            >
              {generatingOrderId === record.order.id ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              {record.files.length ? "Regenerate" : "Generate files"}
            </Button>
          </div>
        ))}
        {!loading && orders.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500">No orders are available.</p>
        ) : null}
      </section>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search files or order…"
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

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-semibold">File</th>
                <th className="px-5 py-3 font-semibold">Order</th>
                <th className="px-5 py-3 font-semibold">Size</th>
                <th className="px-5 py-3 font-semibold">Updated</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((file) => (
                <tr key={file.id} className="transition hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                        <FileText className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="max-w-[240px] truncate font-medium text-slate-900">{file.fileName}</p>
                        <p className="text-xs font-semibold uppercase text-slate-400">{file.fileType}</p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-600">
                    {file.orderNumber}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-slate-600">{formatBytes(file.sizeBytes)}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-slate-600">{formatDate(file.createdAt)}</td>
                  <td className="whitespace-nowrap px-5 py-3">
                    <StatusBadge status={displayFileStatus(file.status)} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <button
                      type="button"
                      disabled={downloadingFileId === file.id}
                      onClick={() => void download(file)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50"
                    >
                      {downloadingFileId === file.id ? (
                        <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {loading ? (
          <p className="flex items-center justify-center gap-2 px-5 py-8 text-sm text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Loading production files…
          </p>
        ) : filtered.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No files match your filters.</p>
        ) : null}
      </div>
    </div>
  );
}

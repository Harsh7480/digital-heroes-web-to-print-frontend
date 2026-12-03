"use client";

import { useMemo, useState } from "react";
import {
  Download,
  FileText,
  FolderOpen,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  UploadCloud,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { productionFiles as seedFiles } from "@/lib/data";
import type { ProductionFile } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const typeStyles: Record<ProductionFile["type"], string> = {
  PDF: "bg-rose-50 text-rose-600",
  PNG: "bg-sky-50 text-sky-600",
  AI: "bg-violet-50 text-violet-600",
  CSV: "bg-emerald-50 text-emerald-600",
};

const filters = ["All", "Ready", "Processing", "Flagged"] as const;

export default function ProductionFilesPage() {
  const [list, setList] = useState<ProductionFile[]>(seedFiles);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return list.filter((file) => {
      if (filter !== "All" && file.status !== filter) return false;
      if (!term) return true;
      return (
        file.name.toLowerCase().includes(term) ||
        file.orderId.toLowerCase().includes(term)
      );
    });
  }, [list, query, filter]);

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2500);
  };

  const upload = () => {
    const created: ProductionFile = {
      id: `F-${Date.now()}`,
      orderId: "DH-10490",
      name: `new-artwork-${list.length + 1}.pdf`,
      type: "PDF",
      size: "8.2 MB",
      pages: 2,
      status: "Processing",
      updated: new Date().toISOString().slice(0, 10),
    };
    setList((prev) => [created, ...prev]);
    flash("File uploaded — running pre-flight checks");
    window.setTimeout(() => {
      setList((prev) =>
        prev.map((file) => (file.id === created.id ? { ...file, status: "Ready" } : file))
      );
    }, 1800);
  };

  const retry = (file: ProductionFile) => {
    setList((prev) =>
      prev.map((item) => (item.id === file.id ? { ...item, status: "Processing" } : item))
    );
    flash(`Re-processing ${file.name}`);
    window.setTimeout(() => {
      setList((prev) =>
        prev.map((item) => (item.id === file.id ? { ...item, status: "Ready" } : item))
      );
    }, 1600);
  };

  const toggleFlag = (file: ProductionFile) => {
    setList((prev) =>
      prev.map((item) =>
        item.id === file.id
          ? { ...item, status: item.status === "Flagged" ? "Ready" : "Flagged" }
          : item
      )
    );
  };

  const remove = (file: ProductionFile) => {
    setList((prev) => prev.filter((item) => item.id !== file.id));
    flash(`${file.name} deleted`);
  };

  const download = (file: ProductionFile) => {
    const blob = new Blob([`Digital Heroes production file ${file.id}: ${file.name}`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${file.id}-${file.name}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const ready = list.filter((file) => file.status === "Ready").length;
  const processing = list.filter((file) => file.status === "Processing").length;
  const flagged = list.filter((file) => file.status === "Flagged").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Files & reports"
        title="Production files"
        description="Pre-flight checks, artwork versions and press-ready downloads in one place."
        action={
          <Button onClick={upload}>
            <Upload className="h-4 w-4" /> Upload file
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total files" value={String(list.length)} icon={FolderOpen} tone="brand" />
        <StatCard label="Ready" value={String(ready)} icon={FolderOpen} tone="emerald" />
        <StatCard label="Processing" value={String(processing)} icon={RefreshCw} tone="amber" />
        <StatCard label="Flagged" value={String(flagged)} icon={FolderOpen} tone="rose" />
      </div>

      {notice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}

      <button
        type="button"
        onClick={upload}
        className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-white p-8 text-center transition hover:border-brand-400 hover:bg-brand-50/30"
      >
        <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand-600">
          <UploadCloud className="h-5 w-5" />
        </span>
        <span className="text-sm font-semibold text-slate-800">Drop artwork here or click to upload</span>
        <span className="text-xs text-slate-400">PDF, PNG, AI or CSV up to 200 MB</span>
      </button>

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
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-semibold">File</th>
                <th className="px-5 py-3 font-semibold">Order</th>
                <th className="px-5 py-3 font-semibold">Size</th>
                <th className="px-5 py-3 font-semibold">Pages</th>
                <th className="px-5 py-3 font-semibold">Updated</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((file) => (
                <tr key={file.id} className="transition hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                          typeStyles[file.type]
                        )}
                      >
                        <FileText className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="max-w-[240px] truncate font-medium text-slate-900">
                          {file.name}
                        </p>
                        <p className="text-xs font-semibold text-slate-400">{file.type}</p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-600">
                    {file.orderId}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-slate-600">{file.size}</td>
                  <td className="px-5 py-3 text-slate-600">{file.pages}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                    {formatDate(file.updated)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">
                    <StatusBadge status={file.status} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => download(file)}
                        className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                        aria-label="Download file"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => retry(file)}
                        className="grid h-8 w-8 place-items-center rounded-lg text-brand-600 hover:bg-brand-50"
                        aria-label="Re-process file"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFlag(file)}
                        className={cn(
                          "grid h-8 w-8 place-items-center rounded-lg hover:bg-amber-50",
                          file.status === "Flagged" ? "text-amber-600" : "text-slate-500"
                        )}
                        aria-label="Flag file"
                      >
                        <FileText className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(file)}
                        className="grid h-8 w-8 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"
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
        {filtered.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No files match your filters.</p>
        ) : null}
      </div>
    </div>
  );
}

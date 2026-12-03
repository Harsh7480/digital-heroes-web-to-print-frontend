"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Play,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { csvJobs as seedJobs } from "@/lib/data";
import type { CsvJob } from "@/lib/types";
import { formatDate, formatNumber } from "@/lib/utils";

export default function CsvProcessingPage() {
  const [jobs, setJobs] = useState<CsvJob[]>(seedJobs);
  const [notice, setNotice] = useState<string | null>(null);

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const upload = () => {
    const created: CsvJob = {
      id: `CSV-${Math.floor(Math.random() * 900 + 100)}`,
      name: `variable-data-${jobs.length + 1}.csv`,
      rows: 750,
      processed: 0,
      errors: 0,
      status: "Queued",
      created: new Date().toISOString().slice(0, 10),
    };
    setJobs((prev) => [created, ...prev]);
    flash(`${created.name} queued for processing`);
  };

  const run = (job: CsvJob) => {
    setJobs((prev) =>
      prev.map((item) => (item.id === job.id ? { ...item, status: "Running" } : item))
    );
    const tick = window.setInterval(() => {
      setJobs((prev) =>
        prev.map((item) => {
          if (item.id !== job.id || item.status !== "Running") return item;
          const processed = Math.min(
            item.rows,
            item.processed + Math.max(1, Math.ceil(item.rows / 12))
          );
          return {
            ...item,
            processed,
            status: processed >= item.rows ? "Complete" : "Running",
          };
        })
      );
    }, 650);
    window.setTimeout(() => window.clearInterval(tick), 9000);
    flash(`Processing ${job.name}`);
  };

  const retry = (job: CsvJob) => {
    setJobs((prev) =>
      prev.map((item) =>
        item.id === job.id
          ? { ...item, processed: 0, errors: 0, status: "Queued" }
          : item
      )
    );
    flash(`${job.name} reset and queued`);
  };

  const remove = (job: CsvJob) => {
    setJobs((prev) => prev.filter((item) => item.id !== job.id));
    flash(`${job.name} deleted`);
  };

  const downloadErrors = (job: CsvJob) => {
    const blob = new Blob(
      [`CSV job ${job.id}: ${job.name}\nRows: ${job.rows}\nErrors: ${job.errors}\nDemo error report.`],
      { type: "text/plain;charset=utf-8" }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${job.id}-errors.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const totalRows = jobs.reduce((sum, job) => sum + job.rows, 0);
  const totalErrors = jobs.reduce((sum, job) => sum + job.errors, 0);
  const running = jobs.filter((job) => job.status === "Running").length;
  const complete = jobs.filter((job) => job.status === "Complete").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Files & reports"
        title="CSV processing"
        description="Variable-data jobs for mail merge, loyalty cards, badges and personalised labels."
        action={
          <Button onClick={upload}>
            <Upload className="h-4 w-4" /> Upload CSV
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total rows" value={formatNumber(totalRows)} icon={FileSpreadsheet} tone="brand" />
        <StatCard label="Running" value={String(running)} icon={Play} tone="amber" />
        <StatCard label="Complete" value={String(complete)} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Errors" value={formatNumber(totalErrors)} icon={AlertTriangle} tone="rose" />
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
          <FileSpreadsheet className="h-5 w-5" />
        </span>
        <span className="text-sm font-semibold text-slate-800">
          Drop a CSV to start variable-data processing
        </span>
        <span className="text-xs text-slate-400">First row should contain column headers</span>
      </button>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-semibold">Job</th>
                <th className="px-5 py-3 font-semibold">Rows</th>
                <th className="px-5 py-3 font-semibold">Progress</th>
                <th className="px-5 py-3 font-semibold">Errors</th>
                <th className="px-5 py-3 font-semibold">Created</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.map((job) => {
                const percent = Math.round((job.processed / Math.max(1, job.rows)) * 100);
                return (
                  <tr key={job.id} className="transition hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                          <FileSpreadsheet className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate font-medium text-slate-900">
                            {job.name}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400">{job.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatNumber(job.rows)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="w-32">
                        <div className="flex justify-between text-[10px] font-medium text-slate-400">
                          <span>{formatNumber(job.processed)}</span>
                          <span>{percent}%</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={
                              job.status === "Failed"
                                ? "h-full rounded-full bg-rose-500"
                                : "h-full rounded-full bg-emerald-500"
                            }
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={
                          job.errors > 0
                            ? "font-semibold text-rose-600"
                            : "text-slate-400"
                        }
                      >
                        {job.errors}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {formatDate(job.created)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <StatusBadge status={job.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {job.status === "Queued" || job.status === "Failed" ? (
                          <button
                            type="button"
                            onClick={() => (job.status === "Failed" ? retry(job) : run(job))}
                            className="grid h-8 w-8 place-items-center rounded-lg text-brand-600 hover:bg-brand-50"
                            aria-label={job.status === "Failed" ? "Retry job" : "Run job"}
                          >
                            {job.status === "Failed" ? (
                              <RefreshCw className="h-3.5 w-3.5" />
                            ) : (
                              <Play className="h-3.5 w-3.5" />
                            )}
                          </button>
                        ) : null}
                        {job.errors > 0 ? (
                          <button
                            type="button"
                            onClick={() => downloadErrors(job)}
                            className="grid h-8 w-8 place-items-center rounded-lg text-amber-600 hover:bg-amber-50"
                            aria-label="Download errors"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => remove(job)}
                          className="grid h-8 w-8 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"
                          aria-label="Delete job"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

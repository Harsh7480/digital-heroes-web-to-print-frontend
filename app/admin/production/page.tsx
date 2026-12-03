"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Factory,
  Search,
  Zap,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { pipelineStages, productionJobs as seedJobs } from "@/lib/data";
import type { ProductionJob, ProductionStage } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const stageProgress: Record<ProductionStage, number> = {
  Quote: 3,
  Order: 8,
  Artwork: 18,
  Proof: 32,
  Production: 62,
  Completed: 100,
};

const priorityStyles: Record<ProductionJob["priority"], string> = {
  Low: "bg-slate-100 text-slate-600 ring-slate-200",
  Normal: "bg-sky-50 text-sky-700 ring-sky-200",
  High: "bg-amber-50 text-amber-700 ring-amber-200",
  Urgent: "bg-rose-50 text-rose-700 ring-rose-200",
};

export default function ProductionBoardPage() {
  const [jobs, setJobs] = useState<ProductionJob[]>(seedJobs);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return jobs;
    return jobs.filter(
      (job) =>
        job.orderId.toLowerCase().includes(term) ||
        job.customer.toLowerCase().includes(term) ||
        job.product.toLowerCase().includes(term) ||
        job.assignee.toLowerCase().includes(term)
    );
  }, [jobs, query]);

  const move = (id: string, direction: -1 | 1) => {
    setJobs((prev) =>
      prev.map((job) => {
        if (job.id !== id) return job;
        const index = pipelineStages.indexOf(job.stage);
        const nextIndex = Math.min(
          pipelineStages.length - 1,
          Math.max(0, index + direction)
        );
        const stage = pipelineStages[nextIndex];
        return {
          ...job,
          stage,
          progress: stage === "Completed" ? 100 : Math.min(95, stageProgress[stage]),
        };
      })
    );
  };

  const active = jobs.filter((job) => job.stage !== "Completed");
  const urgent = jobs.filter((job) => job.priority === "Urgent" && job.stage !== "Completed");
  const avgProgress = Math.round(
    active.reduce((sum, job) => sum + job.progress, 0) / Math.max(1, active.length)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Production"
        title="Pipeline board"
        description="Drag jobs through Quote, Order, Artwork, Proof and Production. Move cards with the arrows."
        action={
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search jobs…"
              className="h-10 w-60 rounded-xl border-0 bg-white pl-9 pr-3 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-brand-500"
            />
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active jobs" value={String(active.length)} icon={Factory} tone="brand" />
        <StatCard label="Avg. progress" value={`${avgProgress}%`} icon={Clock} tone="sky" />
        <StatCard
          label="Completed"
          value={String(jobs.filter((job) => job.stage === "Completed").length)}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Urgent"
          value={String(urgent.length)}
          icon={AlertTriangle}
          tone="rose"
          caption="needs attention"
        />
      </div>

      <div className="grid grid-flow-col auto-cols-[280px] gap-4 overflow-x-auto pb-2">
        {pipelineStages.map((stage) => {
          const stageJobs = filtered.filter((job) => job.stage === stage);
          const isDone = stage === "Completed";
          return (
            <div key={stage} className="rounded-2xl bg-slate-100/70 p-2.5">
              <div className="flex items-center justify-between px-1.5 pb-2 pt-1">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      isDone ? "bg-emerald-500" : "bg-brand-500"
                    )}
                  />
                  <h2 className="text-sm font-bold text-slate-800">{stage}</h2>
                </div>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-600 ring-1 ring-inset ring-slate-200">
                  {stageJobs.length}
                </span>
              </div>

              <div className="space-y-2">
                {stageJobs.map((job) => {
                  const index = pipelineStages.indexOf(job.stage);
                  const canBack = index > 0;
                  const canForward = index < pipelineStages.length - 1;
                  return (
                    <article
                      key={job.id}
                      className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] font-semibold text-slate-400">
                            {job.id} · {job.orderId}
                          </p>
                          <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                            {job.product}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {job.customer} · {job.quantity} units
                          </p>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ring-1 ring-inset",
                            priorityStyles[job.priority]
                          )}
                        >
                          {job.priority}
                        </span>
                      </div>

                      <div className="mt-2.5">
                        <div className="flex justify-between text-[10px] font-medium text-slate-400">
                          <span>{job.assignee}</span>
                          <span>{job.progress}%</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              isDone ? "bg-emerald-500" : "bg-brand-500"
                            )}
                            style={{ width: `${job.progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
                          <Clock className="h-3 w-3" /> {formatDate(job.due)}
                        </span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={!canBack}
                            onClick={() => move(job.id, -1)}
                            className="grid h-6 w-6 place-items-center rounded-md text-slate-500 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
                            aria-label="Move back"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={!canForward}
                            onClick={() => move(job.id, 1)}
                            className="grid h-6 w-6 place-items-center rounded-md text-brand-600 ring-1 ring-inset ring-brand-200 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-30"
                            aria-label="Move forward"
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}

                {stageJobs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white/50 p-4 text-center text-[11px] text-slate-400">
                    No jobs in {stage.toLowerCase()}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-xs text-slate-600">
        <Zap className="h-4 w-4 shrink-0 text-brand-600" />
        Moving a job to <span className="font-semibold">Completed</span> marks the balance invoice as
        payable and notifies the customer automatically.
      </div>
    </div>
  );
}

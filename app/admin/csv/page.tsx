"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  LoaderCircle,
  Play,
  Upload,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiRequest, uploadFile } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/utils";

interface ValidationError {
  rowNumber: number;
  column: string | null;
  message: string;
  stage?: string;
}

interface FieldMapping {
  column: string;
  label: string;
  size: number;
  required: boolean;
  unique: boolean;
}

interface VariableDataJob {
  id: string;
  name: string;
  originalFileName: string;
  status: "uploaded" | "validated" | "processing" | "complete" | "failed";
  totalRows: number;
  processedRows: number;
  errorRows: number;
  columns: string[];
  mapping?: {
    fields?: FieldMapping[];
    template?: { fields?: FieldMapping[] };
  };
  errors: ValidationError[];
  createdAt: string;
  updatedAt: string;
}

interface PreviewRow {
  rowNumber: number;
  data: Record<string, string>;
  status: string;
}

interface PreviewResponse {
  job: VariableDataJob;
  columns: string[];
  rows: PreviewRow[];
  totalRows: number;
}

interface UploadResponse {
  job: VariableDataJob;
  preview: Record<string, string>[];
  columns: string[];
  errors: ValidationError[];
}

interface ValidationResponse {
  job: VariableDataJob;
  valid: boolean;
  errors: ValidationError[];
  rowCount: number;
}

function makeDefaultMappings(columns: string[], saved?: FieldMapping[]): FieldMapping[] {
  const savedFields = new Map((saved ?? []).map((field) => [field.column, field]));
  return columns.map((column) => {
    const existing = savedFields.get(column);
    return existing
      ? { ...existing }
      : {
          column,
          label: column.replaceAll("_", " "),
          size: 20,
          required: false,
          unique: false,
        };
  });
}

function statusLabel(status: VariableDataJob["status"]) {
  return status.replaceAll("_", " ");
}

export default function CsvProcessingPage() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [jobs, setJobs] = useState<VariableDataJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [selectedJob, setSelectedJob] = useState<VariableDataJob | null>(null);
  const [previewRows, setPreviewRows] = useState<PreviewRow[]>([]);
  const [mappings, setMappings] = useState<FieldMapping[]>([]);
  const [selectedPreviewIndex, setSelectedPreviewIndex] = useState(0);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [validating, setValidating] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<VariableDataJob[]>("/variable-data")
      .then((result) => {
        if (!active) return;
        setJobs(result);
        setSelectedJobId(result[0]?.id ?? "");
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "CSV jobs could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoadingJobs(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedJobId) {
      setSelectedJob(null);
      setPreviewRows([]);
      setMappings([]);
      return;
    }

    let active = true;
    setLoadingPreview(true);
    setError(null);
    apiRequest<PreviewResponse>(`/variable-data/${encodeURIComponent(selectedJobId)}/preview?limit=50`)
      .then((result) => {
        if (!active) return;
        setSelectedJob(result.job);
        setPreviewRows(result.rows);
        setMappings(
          makeDefaultMappings(
            result.columns,
            result.job.mapping?.fields ?? result.job.mapping?.template?.fields
          )
        );
        setSelectedPreviewIndex(0);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setSelectedJob(null);
          setError(loadError instanceof Error ? loadError.message : "CSV preview could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoadingPreview(false);
      });

    return () => {
      active = false;
    };
  }, [selectedJobId]);

  const totalRows = jobs.reduce((sum, job) => sum + job.totalRows, 0);
  const totalErrors = jobs.reduce((sum, job) => sum + job.errorRows, 0);
  const validatedCount = jobs.filter((job) => job.status === "validated").length;
  const validationErrors = selectedJob?.errors ?? [];
  const selectedRow = previewRows[selectedPreviewIndex];
  const mappedPreview = useMemo(
    () =>
      mappings.map((field) => ({
        ...field,
        value: selectedRow?.data[field.column] ?? "",
      })),
    [mappings, selectedRow]
  );

  const updateMapping = (index: number, patch: Partial<FieldMapping>) => {
    setMappings((current) =>
      current.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, ...patch } : field
      )
    );
    setNotice(null);
  };

  const handleUpload = async (file?: File) => {
    if (!file) return;
    if (!/\.csv$/i.test(file.name)) {
      setError("Choose a .csv file.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError("CSV files must be 20 MB or smaller.");
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setError(null);
    setNotice(null);
    try {
      const result = await uploadFile<UploadResponse>(
        "/variable-data/upload",
        file,
        setUploadProgress,
        { name: file.name.slice(0, 160) }
      );
      const updatedJobs = await apiRequest<VariableDataJob[]>("/variable-data");
      setJobs(updatedJobs);
      setSelectedJobId(result.job.id);
      setSelectedJob(result.job);
      setMappings(makeDefaultMappings(result.columns));
      setNotice(`${result.job.name} uploaded with ${formatNumber(result.job.totalRows)} rows.`);
    } catch (uploadError: unknown) {
      setError(uploadError instanceof Error ? uploadError.message : "CSV upload failed.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const onFileSelected = (event: ChangeEvent<HTMLInputElement>) => {
    void handleUpload(event.target.files?.[0]);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void handleUpload(event.dataTransfer.files[0]);
  };

  const validate = async () => {
    if (!selectedJob) return;
    setValidating(true);
    setError(null);
    setNotice(null);
    try {
      const requiredColumns = mappings.filter((field) => field.required).map((field) => field.column);
      const uniqueColumns = mappings.filter((field) => field.unique).map((field) => field.column);
      const result = await apiRequest<ValidationResponse>(
        `/variable-data/${encodeURIComponent(selectedJob.id)}/validate`,
        {
          method: "POST",
          body: {
            requiredColumns,
            uniqueColumns,
            mapping: { fields: mappings },
          },
        }
      );
      setSelectedJob(result.job);
      setJobs((current) => current.map((job) => (job.id === result.job.id ? result.job : job)));
      setNotice(
        result.valid
          ? `${formatNumber(result.rowCount)} rows validated successfully.`
          : `Found ${formatNumber(result.errors.length)} validation issue(s).`
      );
    } catch (validationError: unknown) {
      setError(validationError instanceof Error ? validationError.message : "CSV validation failed.");
    } finally {
      setValidating(false);
    }
  };

  const onMappingEdit = (index: number, patch: Partial<FieldMapping>) => {
    updateMapping(index, patch);
    if (selectedJob && !["processing", "complete"].includes(selectedJob.status)) {
      const parseErrors = selectedJob.errors.filter((item) => item.stage === "csv_parse");
      const updatedJob = {
        ...selectedJob,
        status: parseErrors.length ? "failed" as const : "uploaded" as const,
        errors: parseErrors,
        errorRows: parseErrors.length,
      };
      setSelectedJob(updatedJob);
      setJobs((current) =>
        current.map((job) => (job.id === updatedJob.id ? updatedJob : job))
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Files & reports"
        title="CSV variable data"
        description="Upload recipient or product data, map columns to design fields, validate values and preview personalized layouts."
        action={
          <Button onClick={() => fileInput.current?.click()} disabled={uploading}>
            {uploading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading ? `Uploading ${uploadProgress}%` : "Upload CSV"}
          </Button>
        }
      />

      <input
        ref={fileInput}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        onChange={onFileSelected}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total rows" value={formatNumber(totalRows)} icon={FileSpreadsheet} tone="brand" />
        <StatCard label="Validated jobs" value={String(validatedCount)} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Validation issues" value={formatNumber(totalErrors)} icon={AlertTriangle} tone="rose" />
        <StatCard label="Jobs" value={String(jobs.length)} icon={Play} tone="amber" />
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

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-7 text-center transition ${
          dragging ? "border-brand-500 bg-brand-50" : "border-slate-300 bg-white"
        }`}
      >
        <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand-600">
          <FileSpreadsheet className="h-5 w-5" />
        </span>
        <p className="text-sm font-semibold text-slate-800">Drop a CSV file to start</p>
        <p className="text-xs text-slate-500">UTF-8 CSV · first row must contain unique column headers · up to 20 MB</p>
        <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()} disabled={uploading}>
          Select file
        </Button>
        {uploading ? (
          <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${uploadProgress}%` }} />
          </div>
        ) : null}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(240px,0.75fr)_minmax(0,2fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">CSV jobs</h2>
              <p className="mt-1 text-xs text-slate-500">Recent uploaded datasets</p>
            </div>
            {loadingJobs ? <LoaderCircle className="h-4 w-4 animate-spin text-slate-400" /> : null}
          </div>
          <div className="mt-4 space-y-2">
            {jobs.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => {
                  setSelectedJobId(job.id);
                  setNotice(null);
                }}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  selectedJobId === job.id
                    ? "border-brand-300 bg-brand-50"
                    : "border-slate-100 hover:border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-800">{job.name}</span>
                    <span className="mt-1 block text-xs text-slate-500">
                      {formatNumber(job.totalRows)} rows · {formatDate(job.createdAt)}
                    </span>
                  </span>
                  <StatusBadge status={statusLabel(job.status)} />
                </span>
              </button>
            ))}
            {!loadingJobs && jobs.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">No CSV jobs yet.</p>
            ) : null}
          </div>
        </section>

        <div className="min-w-0 space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="font-semibold text-slate-900">Column mapping & validation</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Map each CSV column to a text field. Mark required or unique values before validating.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => void validate()}
                disabled={
                  !selectedJob ||
                  !mappings.length ||
                  validating ||
                  loadingPreview ||
                  ["processing", "complete"].includes(selectedJob.status)
                }
              >
                {validating ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {validating ? "Validating…" : "Validate data"}
              </Button>
            </div>

            {loadingPreview ? (
              <p className="mt-5 flex items-center gap-2 text-sm text-slate-500">
                <LoaderCircle className="h-4 w-4 animate-spin" /> Loading CSV preview…
              </p>
            ) : !selectedJob ? (
              <p className="mt-5 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
                Upload or select a CSV job to map its columns.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                      <th className="px-2 py-2 font-semibold">CSV column</th>
                      <th className="px-2 py-2 font-semibold">Design field label</th>
                      <th className="px-2 py-2 font-semibold">Text size</th>
                      <th className="px-2 py-2 text-center font-semibold">Required</th>
                      <th className="px-2 py-2 text-center font-semibold">Unique</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {mappings.map((field, index) => (
                      <tr key={field.column}>
                        <td className="px-2 py-2.5 font-mono text-xs text-slate-700">{field.column}</td>
                        <td className="px-2 py-2.5">
                          <input
                            aria-label={`Design field for ${field.column}`}
                            value={field.label}
                            maxLength={120}
                            onChange={(event) => onMappingEdit(index, { label: event.target.value })}
                            className="h-9 w-full min-w-32 rounded-lg border border-slate-200 px-2 text-sm outline-none focus:border-brand-500"
                          />
                        </td>
                        <td className="px-2 py-2.5">
                          <input
                            aria-label={`Text size for ${field.column}`}
                            type="number"
                            min="6"
                            max="72"
                            value={field.size}
                            onChange={(event) => onMappingEdit(index, { size: Number(event.target.value) })}
                            className="h-9 w-20 rounded-lg border border-slate-200 px-2 text-sm outline-none focus:border-brand-500"
                          />
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          <input
                            aria-label={`Required value for ${field.column}`}
                            type="checkbox"
                            checked={field.required}
                            onChange={(event) => onMappingEdit(index, { required: event.target.checked })}
                          />
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          <input
                            aria-label={`Unique value for ${field.column}`}
                            type="checkbox"
                            checked={field.unique}
                            onChange={(event) => onMappingEdit(index, { unique: event.target.checked })}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {validationErrors.length ? (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-sm font-semibold text-amber-900">
                  {formatNumber(validationErrors.length)} validation issue(s)
                </p>
                <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-xs text-amber-800">
                  {validationErrors.slice(0, 50).map((item, index) => (
                    <li key={`${item.rowNumber}-${item.column}-${index}`}>
                      {item.rowNumber ? `Row ${item.rowNumber}` : "Header"}
                      {item.column ? ` · ${item.column}` : ""}: {item.message}
                    </li>
                  ))}
                </ul>
              </div>
            ) : selectedJob?.status === "validated" ? (
              <p className="mt-4 flex items-center gap-2 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> All mapped values are valid.
              </p>
            ) : null}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">Personalized preview</h2>
                <p className="mt-1 text-xs text-slate-500">A browser layout preview only—not a proof or production file.</p>
              </div>
              {previewRows.length ? (
                <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  Sample row
                  <select
                    value={selectedPreviewIndex}
                    onChange={(event) => setSelectedPreviewIndex(Number(event.target.value))}
                    className="h-9 max-w-48 rounded-lg border border-slate-200 bg-white px-2 text-sm"
                  >
                    {previewRows.map((row, index) => (
                      <option key={row.rowNumber} value={index}>
                        Row {row.rowNumber}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.8fr)]">
              <div className="overflow-x-auto rounded-xl border border-slate-100">
                {previewRows.length ? (
                  <table className="w-full min-w-[440px] text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500">
                        <th className="px-3 py-2 font-semibold">Row</th>
                        {selectedJob?.columns.slice(0, 5).map((column) => (
                          <th key={column} className="max-w-32 truncate px-3 py-2 font-semibold">{column}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewRows.slice(0, 8).map((row, index) => (
                        <tr
                          key={row.rowNumber}
                          onClick={() => setSelectedPreviewIndex(index)}
                          className={`cursor-pointer ${index === selectedPreviewIndex ? "bg-brand-50" : "hover:bg-slate-50"}`}
                        >
                          <td className="px-3 py-2 font-mono text-slate-500">{row.rowNumber}</td>
                          {selectedJob?.columns.slice(0, 5).map((column) => (
                            <td key={column} className="max-w-32 truncate px-3 py-2 text-slate-700">
                              {row.data[column] || "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="p-5 text-center text-sm text-slate-500">Upload a CSV to preview rows.</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {selectedJob?.name ?? "Sample design"}
                </p>
                <div className="mt-3 space-y-3 rounded-lg border border-dashed border-slate-300 bg-white p-4 shadow-sm">
                  {mappedPreview.filter((field) => field.label.trim()).map((field) => (
                    <div key={field.column} className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wide text-slate-400">{field.label}</p>
                      <p
                        className="break-words font-semibold leading-tight text-slate-900"
                        style={{ fontSize: `${Math.min(field.size, 32)}px` }}
                      >
                        {field.value || <span className="font-normal text-amber-600">Missing value</span>}
                      </p>
                    </div>
                  ))}
                  {!mappedPreview.some((field) => field.label.trim()) ? (
                    <p className="text-sm text-slate-400">Add a design field label to preview mapped values.</p>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Bulk production generation is paused. Print-ready PDF/PNG output requires a confirmed print
          specification, an eligible order, and an approved proof; this page currently supports upload,
          mapping, validation, and browser previews only.
        </p>
      </div>
    </div>
  );
}

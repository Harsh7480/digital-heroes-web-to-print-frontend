"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { LoaderCircle, Search, UserPlus, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { apiRequest } from "@/lib/api";
import { formatDate } from "@/lib/utils";

type AccountStatus = "active" | "inactive" | "suspended";
type StaffRole = "staff" | "admin";

interface StaffMember {
  id: string;
  name: string;
  email: string;
  company: string | null;
  phone: string | null;
  role: StaffRole;
  status: AccountStatus;
  avatarColor: string;
  lastLoginAt: string | null;
  createdAt: string;
}

interface CreateStaffForm {
  name: string;
  email: string;
  password: string;
  company: string;
  phone: string;
}

const pageSize = 20;
const accountStatuses: AccountStatus[] = ["active", "inactive", "suspended"];
const statusLabels: Record<AccountStatus, string> = {
  active: "Active",
  inactive: "Inactive",
  suspended: "Suspended",
};

function statusTone(status: AccountStatus): string {
  if (status === "active") return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (status === "suspended") return "bg-rose-50 text-rose-700 ring-rose-200";
  return "bg-slate-100 text-slate-600 ring-slate-200";
}

export default function StaffManagementPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | AccountStatus>("all");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState<CreateStaffForm>({
    name: "",
    email: "",
    password: "",
    company: "",
    phone: "",
  });

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      page: String(page),
      limit: String(pageSize),
    });
    if (search.trim()) params.set("search", search.trim());
    if (statusFilter !== "all") params.set("status", statusFilter);
    try {
      const members = await apiRequest<StaffMember[]>(`/admin/staff?${params}`);
      setStaff(members);
      setHasMore(members.length === pageSize);
      if (members.length === 0 && page > 1) setPage((current) => current - 1);
    } catch (loadError: unknown) {
      setStaff([]);
      setHasMore(false);
      setError(
        loadError instanceof Error ? loadError.message : "Staff accounts could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadStaff(), 200);
    return () => window.clearTimeout(timer);
  }, [loadStaff, refreshKey]);

  const createStaff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await apiRequest<StaffMember>("/admin/staff", {
        method: "POST",
        body: {
          ...form,
          company: form.company || null,
          phone: form.phone || null,
        },
      });
      setForm({ name: "", email: "", password: "", company: "", phone: "" });
      setPage(1);
      setRefreshKey((key) => key + 1);
      setNotice("Staff account created.");
    } catch (createError: unknown) {
      setError(createError instanceof Error ? createError.message : "Staff account could not be created.");
    } finally {
      setSaving(false);
    }
  };

  const updateStaff = async (
    member: StaffMember,
    changes: Partial<Pick<StaffMember, "role" | "status">>
  ) => {
    if (changes.role === "admin" &&
        !window.confirm(`Promote ${member.name} to administrator? This grants access to all admin modules.`)) {
      return;
    }
    setBusyId(member.id);
    setError(null);
    setNotice(null);
    try {
      await apiRequest<StaffMember>(`/admin/staff/${encodeURIComponent(member.id)}`, {
        method: "PATCH",
        body: changes,
      });
      setNotice(
        changes.role === "admin"
          ? `${member.name} promoted to administrator.`
          : `${member.name}'s account updated.`
      );
      setRefreshKey((key) => key + 1);
    } catch (updateError: unknown) {
      setError(updateError instanceof Error ? updateError.message : "Staff account could not be updated.");
      setRefreshKey((key) => key + 1);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Staff management"
        description="Create operational staff accounts, manage access status, and assign administrator access."
      />

      {error ? (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </p>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-brand-600" />
          <h2 className="text-base font-bold text-slate-900">Create staff account</h2>
        </div>
        <form onSubmit={createStaff} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <label className="text-sm font-medium text-slate-700">
            Full name
            <input
              required
              minLength={2}
              maxLength={120}
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              autoComplete="name"
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Email
            <input
              required
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              autoComplete="email"
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Initial password
            <input
              required
              type="password"
              minLength={8}
              maxLength={72}
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              autoComplete="new-password"
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Company (optional)
            <input
              maxLength={160}
              value={form.company}
              onChange={(event) => setForm((current) => ({ ...current, company: event.target.value }))}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              autoComplete="organization"
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Phone (optional)
            <input
              maxLength={40}
              value={form.phone}
              onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              autoComplete="tel"
            />
          </label>
          <div className="flex items-end">
            <Button type="submit" disabled={saving} className="w-full sm:w-auto">
              {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
              {saving ? "Creating…" : "Create staff account"}
            </Button>
          </div>
          <p className="text-xs text-slate-500 sm:col-span-2 xl:col-span-3">
            New accounts receive the operational Staff role. Only an administrator can promote a staff account.
          </p>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-slate-900">Staff accounts</h2>
            <p className="mt-0.5 text-xs text-slate-500">Administrators and customer accounts are excluded.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative">
              <span className="sr-only">Search staff</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setPage(1);
                  setSearch(event.target.value);
                }}
                placeholder="Search name, email or phone"
                className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm sm:w-64"
              />
            </label>
            <label>
              <span className="sr-only">Filter staff by account status</span>
              <select
                value={statusFilter}
                onChange={(event) => {
                  setPage(1);
                  setStatusFilter(event.target.value as "all" | AccountStatus);
                }}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm sm:w-40"
              >
                <option value="all">All statuses</option>
                {accountStatuses.map((status) => (
                  <option key={status} value={status}>{statusLabels[status]}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Loading staff…
          </div>
        ) : staff.length === 0 ? (
          <div className="px-5 py-12">
            <EmptyState
              icon={Users}
              title="No staff accounts found"
              description="Create a staff account or adjust the search and status filters."
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {staff.map((member) => (
              <article key={member.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={member.name} color={member.avatarColor} size="md" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{member.name}</p>
                    <p className="truncate text-sm text-slate-500">{member.email}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {member.company || "No company"} · Last login {member.lastLoginAt ? formatDate(member.lastLoginAt) : "Never"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={member.role === "admin" ? "Administrator" : "Staff"} />
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusTone(member.status)}`}>
                    {statusLabels[member.status]}
                  </span>
                  <label>
                    <span className="sr-only">Change {member.name} account status</span>
                    <select
                      disabled={busyId === member.id}
                      value={member.status}
                      onChange={(event) => void updateStaff(member, { status: event.target.value as AccountStatus })}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs disabled:opacity-50"
                    >
                      {accountStatuses.map((status) => (
                        <option key={status} value={status}>{statusLabels[status]}</option>
                      ))}
                    </select>
                  </label>
                  {member.role === "staff" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === member.id || member.status !== "active"}
                      onClick={() => void updateStaff(member, { role: "admin" })}
                    >
                      {busyId === member.id ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : null}
                      Promote to admin
                    </Button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
          <span className="text-xs text-slate-500">Page {page}</span>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" disabled={page === 1 || loading} onClick={() => setPage((current) => current - 1)}>
              Previous
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={!hasMore || loading} onClick={() => setPage((current) => current + 1)}>
              Next
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

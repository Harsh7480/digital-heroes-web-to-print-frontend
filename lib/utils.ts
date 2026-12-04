export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: process.env.NEXT_PUBLIC_CURRENCY || "INR",
});

export function formatCurrency(value: number): string {
  return currency.format(value);
}

export function getSafeRedirectPath(fallback: string): string {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next?.startsWith("/")) return fallback;

  try {
    const target = new URL(next, window.location.origin);
    if (target.origin === window.location.origin) {
      return `${target.pathname}${target.search}${target.hash}`;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatDate(value: string | Date): string {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(typeof value === "string" ? new Date(value) : value);
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function slugToTitle(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export const statusStyles: Record<string, string> = {
  Processing: "bg-amber-50 text-amber-700 ring-amber-200",
  "In Production": "bg-blue-50 text-blue-700 ring-blue-200",
  Shipped: "bg-violet-50 text-violet-700 ring-violet-200",
  Delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Inactive: "bg-slate-100 text-slate-600 ring-slate-200",
  VIP: "bg-amber-50 text-amber-700 ring-amber-200",
  Draft: "bg-slate-100 text-slate-600 ring-slate-200",
  "In Review": "bg-amber-50 text-amber-700 ring-amber-200",
  Approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  "Awaiting Approval": "bg-amber-50 text-amber-700 ring-amber-200",
  "Changes Requested": "bg-rose-50 text-rose-700 ring-rose-200",
  Paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Due: "bg-amber-50 text-amber-700 ring-amber-200",
  Refunded: "bg-slate-100 text-slate-600 ring-slate-200",
  Ready: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Flagged: "bg-rose-50 text-rose-700 ring-rose-200",
  Queued: "bg-slate-100 text-slate-600 ring-slate-200",
  Running: "bg-blue-50 text-blue-700 ring-blue-200",
  Complete: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Failed: "bg-rose-50 text-rose-700 ring-rose-200",
  Live: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Quote: "bg-slate-100 text-slate-600 ring-slate-200",
  Order: "bg-blue-50 text-blue-700 ring-blue-200",
  Artwork: "bg-violet-50 text-violet-700 ring-violet-200",
  Proof: "bg-amber-50 text-amber-700 ring-amber-200",
  Production: "bg-blue-50 text-blue-700 ring-blue-200",
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Low: "bg-slate-100 text-slate-600 ring-slate-200",
  Normal: "bg-blue-50 text-blue-700 ring-blue-200",
  High: "bg-amber-50 text-amber-700 ring-amber-200",
  Urgent: "bg-rose-50 text-rose-700 ring-rose-200",
};

"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Download,
  Factory,
  LoaderCircle,
  Search,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { apiRequest, apiRequestWithMeta } from "@/lib/api";
import { useAuth } from "@/lib/store/auth-context";
import { cn, formatCurrency, formatDate, formatNumber } from "@/lib/utils";

const pageSize = 20;

type OrderStatus =
  | "pending_payment"
  | "paid"
  | "in_production"
  | "shipped"
  | "delivered"
  | "cancellation_requested"
  | "cancelled"
  | "refunded";

type DeliveryStatus =
  | "order_placed"
  | "processing"
  | "shipped_in_transit"
  | "out_for_delivery"
  | "delivered"
  | "delivery_failed"
  | "returned";

type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "cancelled";
type JsonRecord = Record<string, unknown>;

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface OrderItem {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number | string;
  subtotal: number | string;
  discount: number | string;
  gst: number | string;
  total: number | string;
  configuration: JsonRecord;
  uploadId: string | null;
  designId: string | null;
}

interface Payment {
  status: PaymentStatus;
  provider: string;
  amount: number | string;
  currency: string;
  receiptUrl: string | null;
}

interface OrderSummary {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  deliveryStatus: DeliveryStatus;
  productionStage: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  customerCompany?: string | null;
  subtotal: number | string;
  discount: number | string;
  gst: number | string;
  total: number | string;
  currency: string;
  paymentStatus: PaymentStatus | null;
  paymentProvider: string | null;
  items: OrderItem[];
}

interface OrderDetails extends OrderSummary {
  shippingAddress: JsonRecord | string | null;
  billingAddress: JsonRecord | string | null;
  notes: string | null;
  payment: Payment | null;
  productionJob: { id: string; stage: string; status: string; progress: number } | null;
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

interface OrderTimeline {
  history: OrderHistoryEntry[];
  deliveryHistory: Array<{
    id: string;
    deliveryStatus: DeliveryStatus;
    note: string | null;
    createdAt: string;
  }>;
  productionHistory: ProductionHistoryEntry[];
}

interface Proof {
  id: string;
  orderItemId: string | null;
  version: number;
  status: string;
  feedback: string | null;
  createdAt: string;
  approvedAt: string | null;
  file: { id: string; name: string; mimeType: string; sizeBytes: number };
}

interface ProductionOrderItem {
  orderItemId: string;
  productName: string;
  artworkUploadId: string | null;
  artworkFileName: string | null;
  artworkStatus: string;
  proofId: string | null;
  proofFileName: string | null;
  proofVersion: number | null;
  proofStatus: string | null;
}

interface ProductionJobDetails {
  orderItems: ProductionOrderItem[];
}

const orderStatuses: Array<{ value: OrderStatus; label: string }> = [
  { value: "pending_payment", label: "Payment due" },
  { value: "paid", label: "Paid" },
  { value: "in_production", label: "In production" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancellation_requested", label: "Cancellation requested" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const paymentStatuses: PaymentStatus[] = ["pending", "paid", "failed", "refunded", "cancelled"];
const productionStages = ["quote", "order", "artwork", "proof", "production", "completed"];

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["paid", "cancelled", "cancellation_requested"],
  paid: ["in_production", "cancelled", "cancellation_requested", "refunded"],
  in_production: ["shipped", "cancelled", "refunded"],
  shipped: ["delivered", "refunded"],
  delivered: ["refunded"],
  cancellation_requested: ["cancelled", "paid"],
  cancelled: [],
  refunded: [],
};

const deliveryStatusLabels: Record<DeliveryStatus, string> = {
  order_placed: "Order placed",
  processing: "Processing",
  shipped_in_transit: "Shipped / In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  delivery_failed: "Delivery failed",
  returned: "Returned",
};

const allowedDeliveryTransitions: Record<DeliveryStatus, DeliveryStatus[]> = {
  order_placed: ["processing"],
  processing: ["shipped_in_transit"],
  shipped_in_transit: ["out_for_delivery", "delivery_failed"],
  out_for_delivery: ["delivered", "delivery_failed"],
  delivered: ["returned"],
  delivery_failed: ["shipped_in_transit", "returned"],
  returned: [],
};

function statusLabel(status: string | null | undefined): string {
  if (!status) return "Unavailable";
  const known = orderStatuses.find((item) => item.value === status);
  return known?.label ?? status.replaceAll("_", " ");
}

function deliveryStatusLabel(status: DeliveryStatus): string {
  return deliveryStatusLabels[status];
}

function stageLabel(stage: string | null | undefined): string {
  if (!stage) return "Unavailable";
  const labels: Record<string, string> = {
    quote: "Quote",
    order: "Order review",
    artwork: "Artwork review",
    proof: "Proof review",
    production: "Production",
    awaiting_review: "Awaiting review",
    awaiting_proof_approval: "Awaiting proof approval",
    ready_for_production: "Ready for production",
    in_production: "In production",
    quality_check: "Quality check",
    ready_for_dispatch: "Ready for dispatch",
    dispatched: "Dispatched",
    completed: "Completed",
  };
  return labels[stage] ?? stage.replaceAll("_", " ");
}

function paymentLabel(status: string | null | undefined): string {
  return status ? status.replaceAll("_", " ") : "No payment record";
}

function numberValue(value: number | string | null | undefined): number {
  const result = Number(value ?? 0);
  return Number.isFinite(result) ? result : 0;
}

function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function paginationMeta(value: unknown, fallbackPage: number): PaginationMeta {
  if (isRecord(value)) {
    const page = Number(value.page);
    const limit = Number(value.limit);
    const total = Number(value.total);
    const totalPages = Number(value.totalPages);
    if ([page, limit, total, totalPages].every(Number.isFinite)) {
      return {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: value.hasNextPage === true,
        hasPreviousPage: value.hasPreviousPage === true,
      };
    }
  }
  return {
    page: fallbackPage,
    limit: pageSize,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: fallbackPage > 1,
  };
}

function buildListQuery(
  page: number,
  limit: number,
  filters: { search: string; status: string; paymentStatus: string; stage: string }
): string {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (filters.search) params.set("search", filters.search);
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.paymentStatus !== "all") params.set("paymentStatus", filters.paymentStatus);
  if (filters.stage !== "all") params.set("stage", filters.stage);
  return `/admin/orders?${params.toString()}`;
}

function csvCell(value: unknown): string {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

function configurationSummary(configuration: JsonRecord): string[] {
  const resolved = isRecord(configuration.resolved) ? configuration.resolved : {};
  const entries = { ...configuration, ...resolved };
  return Object.entries(entries)
    .filter(([key, value]) => key !== "resolved" && (typeof value === "string" || typeof value === "number"))
    .map(([key, value]) => `${key.replaceAll("_", " ")}: ${String(value)}`);
}

function addressSummary(value: JsonRecord | string | null | undefined): string {
  const address = typeof value === "string"
    ? (() => {
        try {
          const parsed: unknown = JSON.parse(value);
          return isRecord(parsed) ? parsed : {};
        } catch {
          return {};
        }
      })()
    : isRecord(value) ? value : {};

  const preferred = ["name", "line1", "line2", "city", "state", "postalCode", "zip", "country", "phone"];
  const values = preferred
    .map((key) => address[key])
    .filter((entry): entry is string | number => typeof entry === "string" || typeof entry === "number")
    .map(String)
    .filter(Boolean);
  return values.length ? values.join(", ") : "No address provided";
}

function statusDescription(status: OrderStatus): string {
  return status.replaceAll("_", " ");
}

export default function AdminOrdersPage() {
  const { user, ready } = useAuth();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(paginationMeta(null, 1));
  const [page, setPage] = useState(1);
  const [queryInput, setQueryInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [stage, setStage] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [details, setDetails] = useState<OrderDetails | null>(null);
  const [timeline, setTimeline] = useState<OrderTimeline | null>(null);
  const [proofs, setProofs] = useState<Proof[]>([]);
  const [productionDetails, setProductionDetails] = useState<ProductionJobDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [selectedDeliveryStatus, setSelectedDeliveryStatus] = useState("");
  const [updatingDeliveryStatus, setUpdatingDeliveryStatus] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [detailsRefreshKey, setDetailsRefreshKey] = useState(0);

  const filters = useMemo(
    () => ({ search, status, paymentStatus, stage }),
    [search, status, paymentStatus, stage]
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSearch(queryInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [queryInput]);

  useEffect(() => {
    if (!ready) return;
    if (!user || user.role !== "admin") {
      setOrders([]);
      setError("Sign in with an administrator account to view orders.");
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    void apiRequestWithMeta<OrderSummary[]>(buildListQuery(page, pageSize, filters))
      .then((response) => {
        if (!active) return;
        setOrders(response.data);
        setMeta(paginationMeta(response.meta, page));
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : "Orders could not be loaded.");
        setOrders([]);
        setMeta(paginationMeta(null, page));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user, page, filters, refreshKey]);

  useEffect(() => {
    if (!expanded || !ready || !user || user.role !== "admin") {
      setDetails(null);
      setTimeline(null);
      setProofs([]);
      setProductionDetails(null);
      setSelectedDeliveryStatus("");
      return;
    }

    let active = true;
    setDetailsLoading(true);
    setDetailsError(null);
    setActionError(null);

    void Promise.all([
      apiRequest<OrderDetails>(`/admin/orders/${expanded}`),
      apiRequest<OrderTimeline>(`/orders/${expanded}/status`),
      apiRequest<Proof[]>(`/proofs/order/${expanded}`),
    ])
      .then(async ([order, orderTimeline, orderProofs]) => {
        let jobDetails: ProductionJobDetails | null = null;
        if (order.productionJob?.id) {
          jobDetails = await apiRequest<ProductionJobDetails>(
            `/admin/production/jobs/${order.productionJob.id}`
          );
        }
        if (!active) return;
        setDetails(order);
        setTimeline(orderTimeline);
        setProofs(orderProofs);
        setProductionDetails(jobDetails);
        setSelectedStatus("");
        setSelectedDeliveryStatus("");
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setDetailsError(
          loadError instanceof Error ? loadError.message : "Order details could not be loaded."
        );
      })
      .finally(() => {
        if (active) setDetailsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [expanded, ready, user, detailsRefreshKey]);

  const currentPageMetrics = useMemo(() => {
    const activeOrders = orders.filter((order) => !["cancelled", "refunded"].includes(order.status));
    return {
      processing: orders.filter((order) => ["pending_payment", "paid"].includes(order.status)).length,
      production: orders.filter((order) => order.status === "in_production").length,
      value: activeOrders.reduce((total, order) => total + numberValue(order.total), 0),
    };
  }, [orders]);

  const visibleRange = useMemo(() => {
    if (!orders.length) return { start: 0, end: 0 };
    return { start: (page - 1) * pageSize + 1, end: (page - 1) * pageSize + orders.length };
  }, [orders.length, page]);

  const startExport = async () => {
    setExporting(true);
    setError(null);
    try {
      const first = await apiRequestWithMeta<OrderSummary[]>(buildListQuery(1, 100, filters));
      const allOrders = [...first.data];
      const firstMeta = paginationMeta(first.meta, 1);
      for (let nextPage = 2; nextPage <= firstMeta.totalPages; nextPage += 1) {
        const next = await apiRequestWithMeta<OrderSummary[]>(
          buildListQuery(nextPage, 100, filters)
        );
        allOrders.push(...next.data);
      }

      const rows = [
        ["Order", "Customer", "Email", "Date", "Products", "Quantity", "Subtotal", "Discount", "GST", "Total", "Payment method", "Payment status", "Order status", "Production stage"],
        ...allOrders.map((order) => [
          order.orderNumber,
          order.customerName,
          order.customerEmail,
          order.createdAt,
          order.items.map((item) => item.productName).join("; "),
          order.items.reduce((quantity, item) => quantity + item.quantity, 0),
          order.subtotal,
          order.discount,
          order.gst,
          order.total,
          order.paymentProvider,
          order.paymentStatus,
          order.status,
          order.productionStage,
        ]),
      ];
      const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "digital-heroes-orders.csv";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (exportError: unknown) {
      setError(exportError instanceof Error ? exportError.message : "Orders could not be exported.");
    } finally {
      setExporting(false);
    }
  };

  const updateOrderStatus = async () => {
    if (!details || !selectedStatus) return;
    const nextStatus = selectedStatus as OrderStatus;
    const confirmed = window.confirm(
      `Update ${details.orderNumber} to "${statusDescription(nextStatus)}"? The change will be recorded in order history.`
    );
    if (!confirmed) return;

    setUpdatingStatus(true);
    setActionError(null);
    try {
      await apiRequest(`/admin/orders/${details.id}/status`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      setRefreshKey((current) => current + 1);
      setDetailsRefreshKey((current) => current + 1);
    } catch (updateError: unknown) {
      setActionError(updateError instanceof Error ? updateError.message : "Order status was not updated.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const updateDeliveryStatus = async () => {
    if (!details || !selectedDeliveryStatus) return;
    const nextStatus = selectedDeliveryStatus as DeliveryStatus;
    const confirmed = window.confirm(
      `Update ${details.orderNumber} delivery to "${deliveryStatusLabel(nextStatus)}"?`
    );
    if (!confirmed) return;

    setUpdatingDeliveryStatus(true);
    setActionError(null);
    try {
      await apiRequest(`/admin/orders/${details.id}/delivery-status`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      setRefreshKey((current) => current + 1);
      setDetailsRefreshKey((current) => current + 1);
    } catch (updateError: unknown) {
      setActionError(updateError instanceof Error ? updateError.message : "Delivery status was not updated.");
    } finally {
      setUpdatingDeliveryStatus(false);
    }
  };

  const availableTransitions = details ? allowedTransitions[details.status] : [];
  const availableDeliveryTransitions = details && !["cancelled", "refunded"].includes(details.status)
    ? allowedDeliveryTransitions[details.deliveryStatus]
    : [];
  const listControls = (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={queryInput}
          onChange={(event) => {
            setQueryInput(event.target.value);
            setPage(1);
          }}
          placeholder="Search order number, customer, email, phone or company…"
          className="h-9 w-full rounded-xl border-0 bg-slate-50 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-brand-500"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Filter by order status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="h-9 rounded-xl border-0 bg-slate-50 px-3 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
        >
          <option value="all">All order statuses</option>
          {orderStatuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        <select
          aria-label="Filter by payment status"
          value={paymentStatus}
          onChange={(event) => {
            setPaymentStatus(event.target.value);
            setPage(1);
          }}
          className="h-9 rounded-xl border-0 bg-slate-50 px-3 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
        >
          <option value="all">All payment statuses</option>
          {paymentStatuses.map((item) => <option key={item} value={item}>{statusLabel(item)}</option>)}
        </select>
        <select
          aria-label="Filter by production stage"
          value={stage}
          onChange={(event) => {
            setStage(event.target.value);
            setPage(1);
          }}
          className="h-9 rounded-xl border-0 bg-slate-50 px-3 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
        >
          <option value="all">All production stages</option>
          {productionStages.map((item) => <option key={item} value={item}>{stageLabel(item)}</option>)}
        </select>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Orders"
        title="Order management"
        description="Search and track orders through payment, proof approval and production."
        action={
          <Button variant="outline" onClick={() => void startExport()} disabled={exporting || loading}>
            {exporting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {exporting ? "Exporting…" : "Export CSV"}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total orders" value={formatNumber(meta.total)} icon={ShoppingBag} tone="brand" />
        <StatCard
          label="Awaiting payment / review"
          value={String(currentPageMetrics.processing)}
          icon={Factory}
          tone="amber"
          caption="on this page"
        />
        <StatCard
          label="In production"
          value={String(currentPageMetrics.production)}
          icon={Truck}
          tone="violet"
          caption="on this page"
        />
        <StatCard
          label="Order value"
          value={formatCurrency(currentPageMetrics.value)}
          icon={DollarSign}
          tone="emerald"
          caption="active orders on this page"
        />
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {listControls}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3 font-semibold">Order</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Items</th>
                <th className="px-4 py-3 font-semibold">Placed</th>
                <th className="px-4 py-3 font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Payment</th>
                <th className="px-4 py-3 font-semibold">Order / stage</th>
                <th className="px-4 py-3 text-right font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <LoaderCircle className="h-4 w-4 animate-spin" /> Loading orders…
                    </span>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500">
                    No orders match the selected search and filters.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const open = expanded === order.id;
                  return (
                    <Fragment key={order.id}>
                      <tr className="transition hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                          {order.orderNumber}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{order.customerName}</p>
                          <p className="text-xs text-slate-400">{order.customerEmail}</p>
                          {order.customerCompany || order.customerPhone ? (
                            <p className="text-xs text-slate-400">
                              {[order.customerCompany, order.customerPhone].filter(Boolean).join(" · ")}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <p className="max-w-[180px] truncate text-slate-700">
                            {order.items.map((item) => item.productName).join(", ") || "No items"}
                          </p>
                          <p className="text-xs text-slate-400">
                            {order.items.reduce((sum, item) => sum + item.quantity, 0)} units
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(order.createdAt)}</td>
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">
                          {formatCurrency(numberValue(order.total))}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p className="capitalize text-slate-700">{paymentLabel(order.paymentStatus)}</p>
                          <p className="text-xs capitalize text-slate-400">{order.paymentProvider || "Method unavailable"}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={statusLabel(order.status)} />
                          <p className="mt-1 text-xs capitalize text-slate-400">{stageLabel(order.productionStage)}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setExpanded(open ? null : order.id)}
                            aria-expanded={open}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                          >
                            {open ? "Hide" : "View"}
                            <ChevronDown className={cn("h-3.5 w-3.5 transition", open && "rotate-180")} />
                          </button>
                        </td>
                      </tr>
                      {open ? (
                        <tr className="bg-slate-50/60">
                          <td colSpan={8} className="px-4 py-4">
                            {detailsLoading ? (
                              <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
                                <LoaderCircle className="h-4 w-4 animate-spin" /> Loading order details…
                              </div>
                            ) : detailsError ? (
                              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                                Order details could not be loaded: {detailsError}
                              </div>
                            ) : details?.id === order.id ? (
                              <div className="space-y-4">
                                <div className="grid gap-4 lg:grid-cols-3">
                                  <section className="rounded-xl bg-white p-4 ring-1 ring-inset ring-slate-100">
                                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Order & customer</h3>
                                    <p className="mt-2 font-semibold text-slate-900">{details.orderNumber}</p>
                                    <p className="mt-1 text-sm text-slate-700">{details.customerName}</p>
                                    <p className="text-sm text-slate-500">{details.customerEmail}</p>
                                    {details.customerPhone ? <p className="text-sm text-slate-500">{details.customerPhone}</p> : null}
                                    {details.customerCompany ? <p className="text-sm text-slate-500">{details.customerCompany}</p> : null}
                                    <p className="mt-2 text-xs text-slate-500">Placed {formatDate(details.createdAt)}</p>
                                  </section>
                                  <section className="rounded-xl bg-white p-4 ring-1 ring-inset ring-slate-100">
                                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Payment & delivery</h3>
                                    <p className="mt-2 text-sm text-slate-700">
                                      Method: <span className="font-medium capitalize">{details.payment?.provider || details.paymentProvider || "Unavailable"}</span>
                                    </p>
                                    <p className="text-sm text-slate-700">
                                      Payment: <span className="font-medium capitalize">{paymentLabel(details.payment?.status || details.paymentStatus)}</span>
                                    </p>
                                    <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Shipping address</p>
                                    <p className="mt-1 text-sm text-slate-600">{addressSummary(details.shippingAddress)}</p>
                                  </section>
                                  <section className="rounded-xl bg-white p-4 ring-1 ring-inset ring-slate-100">
                                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Order totals</h3>
                                    <div className="mt-2 space-y-1 text-sm">
                                      <div className="flex justify-between gap-3"><span className="text-slate-500">Subtotal</span><span>{formatCurrency(numberValue(details.subtotal))}</span></div>
                                      <div className="flex justify-between gap-3"><span className="text-slate-500">Discount</span><span>-{formatCurrency(numberValue(details.discount))}</span></div>
                                      <div className="flex justify-between gap-3"><span className="text-slate-500">GST</span><span>{formatCurrency(numberValue(details.gst))}</span></div>
                                      <div className="flex justify-between gap-3 border-t border-slate-100 pt-1 font-bold text-slate-900"><span>Total</span><span>{formatCurrency(numberValue(details.total))}</span></div>
                                    </div>
                                  </section>
                                </div>

                                <section className="rounded-xl bg-white p-4 ring-1 ring-inset ring-slate-100">
                                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Items, options & artwork</h3>
                                  <div className="mt-3 space-y-2">
                                    {details.items.map((item) => {
                                      const productionItem = productionDetails?.orderItems.find(
                                        (candidate) => candidate.orderItemId === item.id
                                      );
                                      const options = configurationSummary(item.configuration);
                                      return (
                                        <div key={item.id} className="rounded-lg border border-slate-100 p-3">
                                          <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div>
                                              <p className="font-medium text-slate-900">{item.productName}</p>
                                              <p className="text-xs text-slate-500">
                                                {item.quantity} × {formatCurrency(numberValue(item.unitPrice))}
                                              </p>
                                            </div>
                                            <p className="font-semibold text-slate-900">{formatCurrency(numberValue(item.total))}</p>
                                          </div>
                                          {options.length ? <p className="mt-2 text-xs capitalize text-slate-500">{options.join(" · ")}</p> : null}
                                          <p className="mt-2 text-xs text-slate-500">
                                            Artwork: {productionItem?.artworkFileName || (item.uploadId ? `Attached upload ${item.uploadId}` : "Not attached")}
                                            {productionItem?.artworkStatus ? ` · ${statusLabel(productionItem.artworkStatus)}` : ""}
                                          </p>
                                          {item.designId ? <p className="text-xs text-slate-400">Design reference: {item.designId}</p> : null}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </section>

                                <div className="grid gap-4 lg:grid-cols-2">
                                  <section className="rounded-xl bg-white p-4 ring-1 ring-inset ring-slate-100">
                                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Proofs</h3>
                                    {proofs.length ? (
                                      <div className="mt-2 space-y-2">
                                        {proofs.map((proof) => (
                                          <div key={proof.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                                            <div>
                                              <p className="font-medium text-slate-800">{proof.file.name} · v{proof.version}</p>
                                              <p className="text-xs text-slate-500">{formatDate(proof.createdAt)}{proof.feedback ? ` · ${proof.feedback}` : ""}</p>
                                            </div>
                                            <StatusBadge status={statusLabel(proof.status)} />
                                          </div>
                                        ))}
                                      </div>
                                    ) : <p className="mt-2 text-sm text-slate-500">No proof records for this order.</p>}
                                  </section>
                                  <section className="rounded-xl bg-white p-4 ring-1 ring-inset ring-slate-100">
                                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Production</h3>
                                    <p className="mt-2 text-sm text-slate-700">Current stage: <span className="font-medium">{stageLabel(details.productionStage)}</span></p>
                                    {details.productionJob ? (
                                      <p className="mt-1 text-sm text-slate-500">
                                        Job {statusLabel(details.productionJob.status)} · {details.productionJob.progress}% complete
                                      </p>
                                    ) : <p className="mt-1 text-sm text-slate-500">No production job recorded.</p>}
                                    {productionDetails?.orderItems.map((item) => item.proofFileName ? (
                                      <p key={item.orderItemId} className="mt-2 text-xs text-slate-500">
                                        {item.productName}: {item.proofFileName} {item.proofVersion ? `· v${item.proofVersion}` : ""}
                                        {item.proofStatus ? ` · ${statusLabel(item.proofStatus)}` : ""}
                                      </p>
                                    ) : null)}
                                  </section>
                                </div>

                                <div className="grid gap-4 lg:grid-cols-3">
                                  <HistoryList
                                    title="Order history"
                                    entries={timeline?.history.map((entry) => ({
                                      id: entry.id,
                                      label: statusLabel(entry.status),
                                      detail: entry.productionStage ? stageLabel(entry.productionStage) : null,
                                      note: entry.note,
                                      createdAt: entry.createdAt,
                                    })) ?? []}
                                  />
                                  <HistoryList
                                    title="Delivery history"
                                    entries={timeline?.deliveryHistory.map((entry) => ({
                                      id: entry.id,
                                      label: deliveryStatusLabel(entry.deliveryStatus),
                                      detail: null,
                                      note: entry.note,
                                      createdAt: entry.createdAt,
                                    })) ?? []}
                                  />
                                  <HistoryList
                                    title="Production history"
                                    entries={timeline?.productionHistory.map((entry) => ({
                                      id: entry.id,
                                      label: `${stageLabel(entry.fromStage)} → ${stageLabel(entry.toStage)}`,
                                      detail: statusLabel(entry.status),
                                      note: entry.note,
                                      createdAt: entry.createdAt,
                                    })) ?? []}
                                  />
                                </div>

                                {details.notes ? (
                                  <p className="rounded-xl bg-white p-3 text-sm text-slate-600 ring-1 ring-inset ring-slate-100">
                                    Customer note: {details.notes}
                                  </p>
                                ) : null}

                                <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center">
                                  <p className="mr-auto text-sm text-slate-600">
                                    Current delivery status:{" "}
                                    <span className="font-semibold text-slate-900">
                                      {deliveryStatusLabel(details.deliveryStatus)}
                                    </span>
                                  </p>
                                  {availableDeliveryTransitions.length ? (
                                    <>
                                      <select
                                        aria-label="New delivery status"
                                        value={selectedDeliveryStatus}
                                        disabled={updatingDeliveryStatus}
                                        onChange={(event) => setSelectedDeliveryStatus(event.target.value)}
                                        className="h-9 rounded-xl border-0 bg-slate-50 px-3 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
                                      >
                                        <option value="">Choose next delivery status</option>
                                        {availableDeliveryTransitions.map((next) => (
                                          <option key={next} value={next}>{deliveryStatusLabel(next)}</option>
                                        ))}
                                      </select>
                                      <Button
                                        onClick={() => void updateDeliveryStatus()}
                                        disabled={!selectedDeliveryStatus || updatingDeliveryStatus}
                                      >
                                        {updatingDeliveryStatus ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
                                        {updatingDeliveryStatus ? "Updating…" : "Update delivery"}
                                      </Button>
                                    </>
                                  ) : null}
                                </div>

                                {availableTransitions.length ? (
                                  <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center">
                                    <p className="mr-auto text-sm text-slate-600">
                                      Current order status: <span className="font-semibold text-slate-900">{statusLabel(details.status)}</span>
                                    </p>
                                    <select
                                      aria-label="New order status"
                                      value={selectedStatus}
                                      disabled={updatingStatus}
                                      onChange={(event) => setSelectedStatus(event.target.value)}
                                      className="h-9 rounded-xl border-0 bg-slate-50 px-3 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
                                    >
                                      <option value="">Choose allowed next status</option>
                                      {availableTransitions.map((next) => (
                                        <option key={next} value={next}>{statusLabel(next)}</option>
                                      ))}
                                    </select>
                                    <Button onClick={() => void updateOrderStatus()} disabled={!selectedStatus || updatingStatus}>
                                      {updatingStatus ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
                                      {updatingStatus ? "Updating…" : "Update status"}
                                    </Button>
                                  </div>
                                ) : null}
                                {actionError ? <p role="alert" className="text-sm text-rose-700">{actionError}</p> : null}
                              </div>
                            ) : null}
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>Showing {visibleRange.start}–{visibleRange.end} of {formatNumber(meta.total)} orders</span>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span>Page {page}{meta.totalPages ? ` of ${meta.totalPages}` : ""}</span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(current - 1, 1))}
              disabled={loading || page <= 1}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={loading || !meta.hasNextPage}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function HistoryList({
  title,
  entries,
}: {
  title: string;
  entries: Array<{ id: string; label: string; detail: string | null; note: string | null; createdAt: string }>;
}) {
  return (
    <section className="rounded-xl bg-white p-4 ring-1 ring-inset ring-slate-100">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</h3>
      {entries.length ? (
        <ol className="mt-2 space-y-2">
          {entries.map((entry) => (
            <li key={entry.id} className="border-l-2 border-brand-200 pl-3">
              <p className="text-sm font-medium text-slate-800">{entry.label}</p>
              {entry.detail ? <p className="text-xs capitalize text-slate-500">{entry.detail}</p> : null}
              {entry.note ? <p className="text-xs text-slate-500">{entry.note}</p> : null}
              <p className="mt-0.5 text-[11px] text-slate-400">{formatDate(entry.createdAt)}</p>
            </li>
          ))}
        </ol>
      ) : <p className="mt-2 text-sm text-slate-500">No history recorded.</p>}
    </section>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck } from "lucide-react";
import { apiRequest } from "@/lib/api";

interface AdminNotification {
  id: string;
  title: string;
  body: string;
  type: string;
  data: { orderId?: string; uploadId?: string; proofId?: string };
  read: boolean;
  createdAt: string;
}

function targetFor(notification: AdminNotification): string {
  if (notification.type === "artwork") return "/admin/artwork";
  if (notification.type === "proof") return "/admin/proofs";
  if (notification.type === "production") return "/admin/production";
  return "/admin/orders";
}

export function AdminNotificationFeed() {
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const result = await apiRequest<AdminNotification[]>("/customer/notifications?limit=8");
      setNotifications(result);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load notifications.");
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id: string) => {
    try {
      await apiRequest(`/customer/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((current) => current.map((item) => item.id === id ? { ...item, read: true } : item));
    } catch (markError) {
      setError(markError instanceof Error ? markError.message : "Could not update notification.");
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest("/customer/notifications/read-all", { method: "POST" });
      setNotifications((current) => current.map((item) => ({ ...item, read: true })));
    } catch (markError) {
      setError(markError instanceof Error ? markError.message : "Could not update notifications.");
    }
  };
  const hasUnread = notifications.some((notification) => !notification.read);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Bell className="h-4 w-4 text-brand-600" /> Operations notifications
          </h2>
          <p className="mt-1 text-xs text-slate-500">Latest order, production, artwork, and proof events</p>
        </div>
        {hasUnread ? (
          <button type="button" onClick={() => void markAllRead()} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline">
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </button>
        ) : null}
      </div>

      {error ? <p role="alert" className="mt-3 text-xs text-rose-700">{error}</p> : null}
      <div className="mt-3 divide-y divide-slate-100">
        {notifications.map((notification) => (
          <div key={notification.id} className={`flex items-start gap-3 py-3 ${notification.read ? "opacity-70" : ""}`}>
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.read ? "bg-slate-300" : "bg-brand-500"}`} />
            <div className="min-w-0 flex-1">
              <Link href={targetFor(notification)} onClick={() => !notification.read && void markRead(notification.id)} className="text-sm font-semibold text-slate-900 hover:text-brand-700">
                {notification.title}
              </Link>
              <p className="mt-0.5 text-xs leading-5 text-slate-600">{notification.body}</p>
              <p className="mt-1 text-[10px] text-slate-400">{new Date(notification.createdAt).toLocaleString()}</p>
            </div>
            {!notification.read ? (
              <button type="button" onClick={() => void markRead(notification.id)} aria-label="Mark notification read" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-emerald-700">
                <Check className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        ))}
        {!error && notifications.length === 0 ? <p className="py-5 text-center text-xs text-slate-500">No recent notifications.</p> : null}
      </div>
    </section>
  );
}

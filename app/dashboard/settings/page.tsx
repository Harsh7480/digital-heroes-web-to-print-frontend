"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Bell,
  Check,
  Globe,
  Loader2,
  Lock,
  Save,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { cn } from "@/lib/utils";

const passwordSchema = z
  .object({
    currentPassword: z.string().min(6, "Enter your current password"),
    newPassword: z.string().min(8, "Use at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

type PasswordValues = z.infer<typeof passwordSchema>;

const notificationOptions = [
  { key: "orderUpdates", label: "Order updates", detail: "Status changes from processing to delivered." },
  { key: "proofApprovals", label: "Proof approvals", detail: "When a proof is ready for your review." },
  { key: "production", label: "Production milestones", detail: "Printing, finishing and dispatch alerts." },
  { key: "billing", label: "Billing & invoices", detail: "Receipts and outstanding balance reminders." },
  { key: "marketing", label: "Product drops & offers", detail: "Occasional news about new stocks and promos." },
] as const;

type NotificationKey = (typeof notificationOptions)[number]["key"];

export default function SettingsPage() {
  const [notifications, setNotifications] = useState<Record<NotificationKey, boolean>>({
    orderUpdates: true,
    proofApprovals: true,
    production: true,
    billing: true,
    marketing: false,
  });
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [dangerMessage, setDangerMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const savePreferences = () => {
    setPrefsSaved(true);
    window.setTimeout(() => setPrefsSaved(false), 2500);
  };

  const onSubmitPassword = handleSubmit(async () => {
    await new Promise((resolve) => window.setTimeout(resolve, 600));
    reset();
    setPasswordSaved(true);
    window.setTimeout(() => setPasswordSaved(false), 3000);
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Account settings"
        description="Control notifications, regional preferences and account security."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bell className="h-4 w-4 text-brand-600" /> Email &amp; SMS notifications
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {notificationOptions.map((option) => (
                <div key={option.key} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{option.label}</p>
                    <p className="text-xs text-slate-500">{option.detail}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifications[option.key]}
                    onClick={() =>
                      setNotifications((prev) => ({
                        ...prev,
                        [option.key]: !prev[option.key],
                      }))
                    }
                    className={cn(
                      "relative h-6 w-11 shrink-0 rounded-full transition-colors",
                      notifications[option.key] ? "bg-brand-600" : "bg-slate-300"
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
                        notifications[option.key] ? "left-0.5 translate-x-5" : "left-0.5"
                      )}
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Globe className="h-4 w-4 text-brand-600" /> Regional preferences
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Currency" htmlFor="settings-currency">
                <Select id="settings-currency" defaultValue="INR">
                  <option value="INR">INR — Indian Rupee</option>
                  <option value="USD">USD — US Dollar</option>
                  <option value="GBP">GBP — British Pound</option>
                  <option value="EUR">EUR — Euro</option>
                  <option value="CAD">CAD — Canadian Dollar</option>
                </Select>
              </Field>
              <Field label="Language" htmlFor="settings-language">
                <Select id="settings-language" defaultValue="en">
                  <option value="en">English</option>
                  <option value="es">Español</option>
                  <option value="fr">Français</option>
                  <option value="de">Deutsch</option>
                </Select>
              </Field>
              <Field label="Time zone" htmlFor="settings-timezone">
                <Select id="settings-timezone" defaultValue="pst">
                  <option value="pst">Pacific Time (US)</option>
                  <option value="est">Eastern Time (US)</option>
                  <option value="gmt">Greenwich Mean Time</option>
                  <option value="cet">Central European Time</option>
                </Select>
              </Field>
              <Field label="Paper size default" htmlFor="settings-paper">
                <Select id="settings-paper" defaultValue="letter">
                  <option value="letter">US Letter</option>
                  <option value="a4">A4</option>
                  <option value="a3">A3</option>
                </Select>
              </Field>
            </div>
            <div className="mt-4 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              {prefsSaved ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                  <Check className="h-3.5 w-3.5" /> Preferences saved
                </span>
              ) : null}
              <Button type="button" onClick={savePreferences}>
                <Save className="h-4 w-4" /> Save preferences
              </Button>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Lock className="h-4 w-4 text-brand-600" /> Password
            </h2>
            <form onSubmit={onSubmitPassword} className="mt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Current password"
                  htmlFor="current-password"
                  error={errors.currentPassword?.message}
                  className="sm:col-span-2"
                >
                  <Input
                    id="current-password"
                    type="password"
                    autoComplete="current-password"
                    {...register("currentPassword")}
                  />
                </Field>
                <Field label="New password" htmlFor="new-password" error={errors.newPassword?.message}>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    {...register("newPassword")}
                  />
                </Field>
                <Field
                  label="Confirm new password"
                  htmlFor="confirm-password"
                  error={errors.confirmPassword?.message}
                >
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    {...register("confirmPassword")}
                  />
                </Field>
              </div>
              <div className="mt-4 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                {passwordSaved ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    <Check className="h-3.5 w-3.5" /> Password updated
                  </span>
                ) : null}
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Updating…
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" /> Update password
                    </>
                  )}
                </Button>
              </div>
            </form>
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">Two-factor authentication</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Add an extra layer of security to your account with an authenticator app.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
              Not enabled
            </span>
            <Button variant="outline" size="sm" className="mt-3 w-full" type="button">
              Set up 2FA
            </Button>
          </section>

          <section className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-rose-800">
              <ShieldAlert className="h-4 w-4" /> Danger zone
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-rose-700/80">
              Deleting your account removes saved designs and order history permanently.
            </p>
            <Button
              variant="danger"
              size="sm"
              className="mt-3 w-full"
              type="button"
              onClick={() => setDangerMessage("This is a demo — account deletion is disabled.")}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete account
            </Button>
            {dangerMessage ? (
              <p className="mt-2 text-xs font-medium text-rose-700">{dangerMessage}</p>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}

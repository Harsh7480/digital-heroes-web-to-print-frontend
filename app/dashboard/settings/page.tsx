"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Loader2, Lock } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { useAuth } from "@/lib/store/auth-context";

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(72),
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters")
      .max(72, "Password must be 72 characters or fewer"),
    confirmPassword: z.string(),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password different from your current password",
  });

type PasswordValues = z.infer<typeof passwordSchema>;

export default function SettingsPage() {
  const { changePassword } = useAuth();
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmitPassword = handleSubmit(async (values) => {
    setPasswordError(null);
    setPasswordSaved(false);
    try {
      await changePassword(values.currentPassword, values.newPassword);
      reset();
      setPasswordSaved(true);
    } catch (error) {
      setPasswordError(
        error instanceof Error ? error.message : "Unable to update your password."
      );
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Account settings"
        description="Update your password and keep your account secure."
      />

      <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Lock className="h-4 w-4 text-brand-600" /> Change password
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Verify your current password before choosing a new one.
        </p>
        <form onSubmit={onSubmitPassword} className="mt-5">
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
          {passwordError ? (
            <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {passwordError}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p role="status" className="text-xs text-slate-600">
              {passwordSaved ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                  <Check className="h-3.5 w-3.5" /> Password updated.
                </span>
              ) : (
                "Use at least 8 characters."
              )}
            </p>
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
  );
}

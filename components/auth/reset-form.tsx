"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { apiRequest } from "@/lib/api";

const schema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

export function ResetForm() {
  const [token, setToken] = useState("");
  const [complete, setComplete] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token") || "");
  }, []);

  if (complete) {
    return (
      <div className="text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50">
          <CheckCircle2 className="h-7 w-7 text-emerald-600" />
        </div>
        <h1 className="mt-4 text-2xl font-black text-slate-900">Password updated</h1>
        <p className="mt-2 text-sm text-slate-500">Sign in using your new password.</p>
        <Link href="/login" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-black tracking-tight text-slate-900">Choose a new password</h1>
      <p className="mt-1.5 text-sm text-slate-500">
        Use at least 8 characters. Your existing sessions will be signed out.
      </p>
      {!token ? (
        <p role="alert" className="mt-5 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          This reset link is missing or invalid. Request a new one to continue.
        </p>
      ) : (
        <form
          onSubmit={handleSubmit(async ({ password }) => {
            setServerError(null);
            try {
              await apiRequest<{ message: string }>("/auth/reset-password", {
                method: "POST",
                authenticated: false,
                body: { token, password },
              });
              window.history.replaceState({}, "", "/reset-password");
              setComplete(true);
            } catch (error) {
              setServerError(
                error instanceof Error ? error.message : "Unable to reset your password."
              );
            }
          })}
          className="mt-5 space-y-4"
        >
          <Field label="New password" htmlFor="new-password" error={errors.password?.message}>
            <Input id="new-password" type="password" autoComplete="new-password" {...register("password")} />
          </Field>
          <Field
            label="Confirm new password"
            htmlFor="confirm-password"
            error={errors.confirmPassword?.message}
          >
            <Input id="confirm-password" type="password" autoComplete="new-password" {...register("confirmPassword")} />
          </Field>
          {serverError ? (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {serverError}
            </p>
          ) : null}
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Updating…</> : "Update password"}
          </Button>
        </form>
      )}
      <Link href="/forgot-password" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Request another reset link
      </Link>
    </div>
  );
}

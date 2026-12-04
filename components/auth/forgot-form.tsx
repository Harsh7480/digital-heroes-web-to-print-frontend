"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { apiRequest } from "@/lib/api";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
});

type FormValues = z.infer<typeof schema>;

export function ForgotForm() {
  const [sent, setSent] = useState<{
    email: string;
    message: string;
    emailDeliveryConfigured: boolean;
  } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  if (sent) {
    return (
      <div className="text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50">
          <CheckCircle2 className="h-7 w-7 text-emerald-600" />
        </div>
        <h1 className="mt-4 text-2xl font-black text-slate-900">
          {sent.emailDeliveryConfigured ? "Check your inbox" : "Email delivery unavailable"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {sent.emailDeliveryConfigured
            ? `If an account exists for ${sent.email}, a reset link has been sent.`
            : sent.message}
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-black tracking-tight text-slate-900">
        Reset your password
      </h1>
      <p className="mt-1.5 text-sm text-slate-500">
        Enter the email linked to your account and we&apos;ll send a secure reset
        link.
      </p>

      <form
        onSubmit={handleSubmit(async (values) => {
          setServerError(null);
          try {
            const result = await apiRequest<{ message: string; emailDeliveryConfigured: boolean }>("/auth/forgot-password", {
              method: "POST",
              authenticated: false,
              body: values,
            });
            setSent({
              email: values.email,
              message: result.message,
              emailDeliveryConfigured: result.emailDeliveryConfigured,
            });
          } catch (error) {
            setServerError(
              error instanceof Error ? error.message : "Unable to send a reset link."
            );
            return;
          }
        })}
        className="mt-5 space-y-4"
      >
        <Field label="Email address" htmlFor="reset-email" error={errors.email?.message}>
          <Input
            id="reset-email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            {...register("email")}
          />
        </Field>
        {serverError ? (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {serverError}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Sending link…
            </>
          ) : (
            <>
              Send reset link <Send className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <Link
        href="/login"
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to sign in
      </Link>
    </div>
  );
}

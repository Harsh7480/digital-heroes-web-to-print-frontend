"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Camera, Check, Loader2, Mail, MapPin, Save } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Avatar } from "@/components/ui/avatar";
import { useAuth } from "@/lib/store/auth-context";

const schema = z.object({
  name: z.string().min(2, "Enter your full name"),
  email: z.string().email("Enter a valid email address"),
  company: z.string().optional(),
  jobTitle: z.string().optional(),
  phone: z.string().optional(),
  location: z.string().optional(),
  bio: z.string().max(280, "Keep your bio under 280 characters").optional(),
});

type FormValues = z.infer<typeof schema>;

export default function ProfilePage() {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);

  const defaults: FormValues = {
    name: user?.name ?? "Amara Okafor",
    email: user?.email ?? "amara@auroracoffee.com",
    company: user?.company ?? "Aurora Coffee Co.",
    jobTitle: "Brand & Operations Lead",
    phone: "+1 (415) 555-0132",
    location: "San Francisco, CA",
    bio: "Building a warm, tactile brand for a growing coffee roastery. Big on recycled stocks and rich spot colours.",
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaults });

  const onSubmit = handleSubmit(async () => {
    await new Promise((resolve) => window.setTimeout(resolve, 500));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 3000);
  });

  const displayName = user?.name ?? "Amara Okafor";
  const displayEmail = user?.email ?? "amara@auroracoffee.com";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Profile"
        title="Personal details"
        description="Keep your contact information up to date so proofs and deliveries reach the right place."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
            <div className="relative mx-auto w-fit">
              <Avatar name={displayName} className="h-20 w-20 text-2xl" />
              <button
                type="button"
                className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-brand-600 text-white shadow"
                aria-label="Change photo"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-3 text-base font-bold text-slate-900">{displayName}</p>
            <p className="text-sm text-slate-500">{displayEmail}</p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
              <Check className="h-3 w-3" /> Verified customer
            </span>
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-left text-xs text-slate-500">
              <p className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5" /> {defaults.company}
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5" /> Member since Jan 2024
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5" /> {defaults.location}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4 text-xs leading-relaxed text-slate-600">
            <p className="font-semibold text-slate-900">Changing your email?</p>
            <p className="mt-1">
              We&apos;ll send a verification link to your new address. Orders and proofs stay
              linked to your account.
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-sm font-bold text-slate-900">Account information</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="profile-name" error={errors.name?.message}>
                <Input id="profile-name" {...register("name")} />
              </Field>
              <Field label="Email address" htmlFor="profile-email" error={errors.email?.message}>
                <Input id="profile-email" type="email" {...register("email")} />
              </Field>
              <Field label="Company" htmlFor="profile-company" optional>
                <Input id="profile-company" {...register("company")} />
              </Field>
              <Field label="Job title" htmlFor="profile-job" optional>
                <Input id="profile-job" {...register("jobTitle")} />
              </Field>
              <Field label="Phone" htmlFor="profile-phone" optional>
                <Input id="profile-phone" type="tel" {...register("phone")} />
              </Field>
              <Field label="Location" htmlFor="profile-location" optional>
                <Input id="profile-location" {...register("location")} />
              </Field>
              <Field
                label="About you"
                htmlFor="profile-bio"
                optional
                hint="Shown to your account team to help personalise support."
                error={errors.bio?.message}
                className="sm:col-span-2"
              >
                <Textarea id="profile-bio" rows={4} {...register("bio")} />
              </Field>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">
                {isDirty ? "You have unsaved changes." : "All changes saved."}
              </p>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving…
                  </>
                ) : saved ? (
                  <>
                    <Check className="h-4 w-4" /> Saved
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" /> Save changes
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

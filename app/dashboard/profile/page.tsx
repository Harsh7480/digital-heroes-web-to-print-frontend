"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Check, Loader2, Mail, MapPin, Save } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Avatar } from "@/components/ui/avatar";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/store/auth-context";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  company: z.string().trim().max(160).optional(),
  phone: z
    .string()
    .trim()
    .max(40)
    .refine((value) => value.length === 0 || value.length >= 7, "Enter a valid phone number")
    .optional(),
});

const addressSchema = z.object({
  label: z.string().min(1, "Enter an address label").max(80),
  name: z.string().min(2, "Enter the recipient name").max(120),
  line1: z.string().min(2, "Enter the street address").max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(2, "Enter the city").max(120),
  state: z.string().min(2, "Enter the state").max(120),
  postalCode: z.string().min(2, "Enter the PIN/postal code").max(20),
  country: z.string().min(2, "Enter the country").max(120),
  phone: z.string().min(7, "Enter a valid phone number").max(40),
});

type ProfileValues = z.infer<typeof profileSchema>;
type AddressValues = z.infer<typeof addressSchema>;
type SavedAddress = AddressValues & { id: string; isDefault: boolean };

export default function ProfilePage() {
  const { user, ready, updateProfile } = useAuth();
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [addressSaved, setAddressSaved] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);

  const {
    register: registerProfile,
    handleSubmit: submitProfile,
    reset: resetProfile,
    formState: { errors: profileErrors, isSubmitting: savingProfile, isDirty: profileDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      company: user?.company ?? "",
      phone: user?.phone ?? "",
    },
  });

  const {
    register: registerAddress,
    handleSubmit: submitAddress,
    reset: resetAddress,
    formState: { errors: addressErrors, isSubmitting: savingAddress },
  } = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: "Home",
      name: user?.name ?? "",
      line1: "",
      line2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "India",
      phone: user?.phone ?? "",
    },
  });

  useEffect(() => {
    if (!user) return;
    resetProfile({
      name: user.name,
      email: user.email,
      company: user.company ?? "",
      phone: user.phone ?? "",
    });
  }, [user, resetProfile]);

  useEffect(() => {
    if (!ready || !user) return;
    let active = true;
    void apiRequest<SavedAddress[]>("/customer/addresses")
      .then((addresses) => {
        if (!active) return;
        const address = addresses.find((item) => item.isDefault) ?? addresses[0];
        if (!address) {
          resetAddress({
            label: "Home",
            name: user.name,
            line1: "",
            line2: "",
            city: "",
            state: "",
            postalCode: "",
            country: "India",
            phone: user.phone ?? "",
          });
          return;
        }
        setAddressId(address.id);
        resetAddress({
          label: address.label,
          name: address.name,
          line1: address.line1,
          line2: address.line2 ?? "",
          city: address.city,
          state: address.state,
          postalCode: address.postalCode,
          country: address.country,
          phone: address.phone,
        });
      })
      .catch((error: unknown) => {
        if (active) {
          setAddressError(
            error instanceof Error ? error.message : "Unable to load saved addresses."
          );
        }
      });
    return () => {
      active = false;
    };
  }, [ready, user, resetAddress]);

  const onSaveProfile = submitProfile(async (values) => {
    setProfileError(null);
    setProfileSaved(false);
    try {
      const updated = await updateProfile(values);
      resetProfile({
        name: updated.name,
        email: updated.email,
        company: updated.company ?? "",
        phone: updated.phone ?? "",
      });
      setProfileSaved(true);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Unable to save your profile.");
    }
  });

  const onSaveAddress = submitAddress(async (values) => {
    setAddressError(null);
    setAddressSaved(false);
    try {
      const address = addressId
        ? await apiRequest<SavedAddress>(`/customer/addresses/${addressId}`, {
            method: "PATCH",
            body: { ...values, isDefault: true },
          })
        : await apiRequest<SavedAddress>("/customer/addresses", {
            method: "POST",
            body: { ...values, isDefault: true },
          });
      setAddressId(address.id);
      resetAddress(values);
      setAddressSaved(true);
    } catch (error) {
      setAddressError(error instanceof Error ? error.message : "Unable to save your address.");
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Profile"
        title="Personal details"
        description="Manage your account information and saved delivery address."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
            <Avatar name={user?.name ?? ""} color={user?.avatarColor} className="mx-auto h-20 w-20 text-2xl" />
            <p className="mt-3 text-base font-bold text-slate-900">{user?.name}</p>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold capitalize text-emerald-700 ring-1 ring-inset ring-emerald-200">
              <Check className="h-3 w-3" /> {user?.role} account
            </span>
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-left text-xs text-slate-500">
              <p className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5" /> {user?.company || "No company added"}
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5" /> Account contact
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5" /> Saved delivery address
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <form onSubmit={onSaveProfile}>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-sm font-bold text-slate-900">Account information</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="profile-name" error={profileErrors.name?.message}>
                  <Input id="profile-name" {...registerProfile("name")} />
                </Field>
                <Field label="Email address" htmlFor="profile-email" error={profileErrors.email?.message}>
                  <Input id="profile-email" type="email" autoComplete="email" {...registerProfile("email")} />
                </Field>
                <Field label="Company" htmlFor="profile-company" optional error={profileErrors.company?.message}>
                  <Input id="profile-company" {...registerProfile("company")} />
                </Field>
                <Field label="Phone" htmlFor="profile-phone" optional error={profileErrors.phone?.message}>
                  <Input id="profile-phone" type="tel" autoComplete="tel" {...registerProfile("phone")} />
                </Field>
              </div>
              {profileError ? (
                <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {profileError}
                </p>
              ) : null}
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">
                  {profileDirty ? "You have unsaved changes." : profileSaved ? "Changes saved." : "All changes saved."}
                </p>
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : profileSaved ? <><Check className="h-4 w-4" /> Saved</> : <><Save className="h-4 w-4" /> Save changes</>}
                </Button>
              </div>
            </div>
          </form>

          <form onSubmit={onSaveAddress}>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-sm font-bold text-slate-900">Default delivery address</h2>
              <p className="mt-1 text-xs text-slate-500">This address is stored securely with your customer account.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Address label" htmlFor="address-label" error={addressErrors.label?.message}>
                  <Input id="address-label" placeholder="Home" {...registerAddress("label")} />
                </Field>
                <Field label="Recipient name" htmlFor="address-name" error={addressErrors.name?.message}>
                  <Input id="address-name" autoComplete="name" {...registerAddress("name")} />
                </Field>
                <Field label="Address line 1" htmlFor="address-line1" error={addressErrors.line1?.message} className="sm:col-span-2">
                  <Input id="address-line1" autoComplete="address-line1" {...registerAddress("line1")} />
                </Field>
                <Field label="Address line 2" htmlFor="address-line2" optional error={addressErrors.line2?.message} className="sm:col-span-2">
                  <Input id="address-line2" autoComplete="address-line2" {...registerAddress("line2")} />
                </Field>
                <Field label="City" htmlFor="address-city" error={addressErrors.city?.message}>
                  <Input id="address-city" autoComplete="address-level2" {...registerAddress("city")} />
                </Field>
                <Field label="State" htmlFor="address-state" error={addressErrors.state?.message}>
                  <Input id="address-state" autoComplete="address-level1" {...registerAddress("state")} />
                </Field>
                <Field label="PIN / postal code" htmlFor="address-postal" error={addressErrors.postalCode?.message}>
                  <Input id="address-postal" autoComplete="postal-code" {...registerAddress("postalCode")} />
                </Field>
                <Field label="Country" htmlFor="address-country" error={addressErrors.country?.message}>
                  <Input id="address-country" autoComplete="country-name" {...registerAddress("country")} />
                </Field>
                <Field label="Delivery phone" htmlFor="address-phone" error={addressErrors.phone?.message}>
                  <Input id="address-phone" type="tel" autoComplete="tel" {...registerAddress("phone")} />
                </Field>
              </div>
              {addressError ? (
                <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {addressError}
                </p>
              ) : null}
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">{addressSaved ? "Address saved." : "Used as your default delivery address."}</p>
                <Button type="submit" disabled={savingAddress}>
                  {savingAddress ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : addressSaved ? <><Check className="h-4 w-4" /> Saved</> : <><Save className="h-4 w-4" /> Save address</>}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

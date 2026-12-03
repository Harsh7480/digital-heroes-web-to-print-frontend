"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Truck,
  User,
} from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { ProductIcon } from "@/components/ui/product-icon";
import { useCart } from "@/lib/store/cart-context";
import { formatCurrency } from "@/lib/utils";

const schema = z.object({
  fullName: z.string().min(2, "Please enter your full name"),
  email: z.string().email("Enter a valid email address"),
  phone: z.string().min(7, "Enter a valid phone number"),
  address: z.string().min(5, "Enter your delivery address"),
  city: z.string().min(2, "Enter your city"),
  postalCode: z.string().min(3, "Enter your postcode"),
  country: z.string().min(2, "Enter your country"),
  cardNumber: z
    .string()
    .regex(/^\d{4} \d{4} \d{4} \d{4}$/, "Use the format 1234 5678 9012 3456"),
  expiry: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Use MM/YY"),
  cvc: z.string().regex(/^\d{3,4}$/, "3 or 4 digits"),
});

type FormValues = z.infer<typeof schema>;

export function CheckoutForm() {
  const { items, subtotal, clear } = useCart();
  const [placed, setPlaced] = useState<{ id: string; total: number } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      postalCode: "",
      country: "United Kingdom",
      cardNumber: "",
      expiry: "",
      cvc: "",
    },
  });

  const shipping = subtotal >= 75 ? 0 : 6.95;
  const total = Math.round((subtotal + shipping) * 100) / 100;

  if (placed) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50">
          <CheckCircle2 className="h-8 w-8 text-emerald-600" />
        </div>
        <h2 className="mt-4 text-2xl font-black text-slate-900">Order confirmed!</h2>
        <p className="mt-2 text-sm text-slate-600">
          Thanks — your order{" "}
          <span className="font-mono font-bold text-slate-900">{placed.id}</span> has
          been received. We&apos;ll email your digital proof within a few hours.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: "Proof", body: "Sent for approval" },
            { icon: Truck, title: "Production", body: "Starts after sign-off" },
            { icon: CreditCard, title: "Paid", body: formatCurrency(placed.total) },
          ].map((step) => (
            <div key={step.title} className="rounded-xl bg-slate-50 p-4">
              <step.icon className="mx-auto h-5 w-5 text-brand-600" />
              <p className="mt-2 text-sm font-bold text-slate-900">{step.title}</p>
              <p className="text-xs text-slate-500">{step.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/dashboard/orders" className={buttonClasses({ size: "md" })}>
            Track my order <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/products"
            className={buttonClasses({ variant: "outline", size: "md" })}
          >
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Nothing to check out</h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Add a product to your cart first.
        </p>
        <Link
          href="/products"
          className={buttonClasses({ size: "md", className: "mt-5" })}
        >
          Browse products <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        await new Promise((resolve) => setTimeout(resolve, 900));
        setPlaced({
          id: `DH-${10490 + Math.floor(Math.random() * 9)}`,
          total,
        });
        clear();
        void values;
      })}
      className="grid gap-6 lg:grid-cols-[1fr_360px]"
    >
      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <User className="h-4 w-4 text-brand-600" /> Contact details
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
              <Input id="fullName" placeholder="Amara Okafor" {...register("fullName")} />
            </Field>
            <Field label="Email" htmlFor="email" error={errors.email?.message}>
              <Input id="email" type="email" placeholder="you@company.com" {...register("email")} />
            </Field>
            <Field label="Phone" htmlFor="phone" error={errors.phone?.message} className="sm:col-span-2">
              <Input id="phone" placeholder="+44 20 7946 0018" {...register("phone")} />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <MapPin className="h-4 w-4 text-brand-600" /> Delivery address
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Address" htmlFor="address" error={errors.address?.message} className="sm:col-span-2">
              <Input id="address" placeholder="18 Camden High Street" {...register("address")} />
            </Field>
            <Field label="City" htmlFor="city" error={errors.city?.message}>
              <Input id="city" placeholder="London" {...register("city")} />
            </Field>
            <Field label="Postcode" htmlFor="postalCode" error={errors.postalCode?.message}>
              <Input id="postalCode" placeholder="NW1 0JH" {...register("postalCode")} />
            </Field>
            <Field label="Country" htmlFor="country" error={errors.country?.message} className="sm:col-span-2">
              <Input id="country" {...register("country")} />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <CreditCard className="h-4 w-4 text-brand-600" /> Payment
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5" /> This is a demo checkout — no real card is charged.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Card number" htmlFor="cardNumber" error={errors.cardNumber?.message} className="sm:col-span-2">
              <Input
                id="cardNumber"
                inputMode="numeric"
                placeholder="4242 4242 4242 4242"
                {...register("cardNumber")}
              />
            </Field>
            <Field label="Expiry" htmlFor="expiry" error={errors.expiry?.message}>
              <Input id="expiry" placeholder="09/28" {...register("expiry")} />
            </Field>
            <Field label="CVC" htmlFor="cvc" error={errors.cvc?.message}>
              <Input id="cvc" inputMode="numeric" placeholder="123" {...register("cvc")} />
            </Field>
          </div>
        </section>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
          <h2 className="text-base font-bold text-slate-900">Your order</h2>
          <div className="mt-4 space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <div
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-lg"
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${item.from}, ${item.to})`,
                  }}
                >
                  <ProductIcon name={item.icon} className="h-5 w-5 text-white/90" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {item.productName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.quantity} × {formatCurrency(item.unitPrice)}
                  </p>
                </div>
                <span className="text-sm font-semibold text-slate-900">
                  {formatCurrency(item.total)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-semibold text-slate-800">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Shipping</span>
              <span className="font-semibold text-slate-800">
                {shipping === 0 ? "Free" : formatCurrency(shipping)}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-end justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-sm font-semibold text-slate-700">Total</span>
            <span className="text-2xl font-black text-slate-900">
              {formatCurrency(total)}
            </span>
          </div>

          <Button type="submit" size="lg" className="mt-4 w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              "Processing…"
            ) : (
              <>
                <Lock className="h-4 w-4" /> Pay {formatCurrency(total)}
              </>
            )}
          </Button>
          <p className="mt-3 text-center text-xs text-slate-400">
            By ordering you agree to our terms. A proof is sent before printing.
          </p>
        </div>
      </aside>
    </form>
  );
}

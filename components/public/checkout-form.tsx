"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Truck,
  User,
} from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { ProductIcon } from "@/components/ui/product-icon";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/store/auth-context";
import { useCart } from "@/lib/store/cart-context";
import { useCartPricing } from "@/lib/store/use-cart-pricing";
import type { PriceQuote } from "@/lib/pricing";

const schema = z.object({
  fullName: z.string().min(2, "Please enter your full name"),
  email: z.string().email("Enter a valid email address"),
  phone: z.string().min(7, "Enter a valid phone number"),
  address: z.string().min(5, "Enter your delivery address"),
  city: z.string().min(2, "Enter your city"),
  postalCode: z.string().min(3, "Enter your postcode"),
  country: z.string().min(2, "Enter your country"),
});

type FormValues = z.infer<typeof schema>;

interface CreatedOrder {
  id: string;
  orderNumber: string;
  subtotal: number | string;
  discount: number | string;
  gst: number | string;
  taxType: string;
  gstRate: number | string;
  total: number | string;
  currency: string;
  payment?: {
    provider: string;
    status: string;
  } | null;
}

function formatOrderCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
  }).format(amount);
}

export function CheckoutForm() {
  const { items, clear } = useCart();
  const { quotes, errors: pricingErrors, complete: pricesReady } = useCartPricing(items);
  const { user, ready } = useAuth();
  const [placed, setPlaced] = useState<{
    orderNumber: string;
    subtotal: number;
    discount: number;
    gst: number;
    taxType: string;
    gstRate: number;
    total: number;
    currency: string;
  } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const quoteValues = items.reduce<PriceQuote[]>((result, item) => {
    const quote = quotes[item.id];
    if (quote) result.push(quote);
    return result;
  }, []);
  const subtotal = quoteValues.reduce((sum, quote) => sum + quote.subtotal, 0);
  const discount = quoteValues.reduce((sum, quote) => sum + quote.discount, 0);
  const gst = quoteValues.reduce((sum, quote) => sum + quote.gst, 0);
  const total = quoteValues.reduce((sum, quote) => sum + quote.total, 0);
  const pricingError = Object.values(pricingErrors)[0];
  const taxType = quoteValues[0]?.taxType ?? "GST";
  const gstRate = quoteValues[0]?.gstRate ?? 0;

  const {
    register,
    handleSubmit,
    reset,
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
      country: "India",
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        fullName: user.name,
        email: user.email,
        phone: "",
        address: "",
        city: "",
        postalCode: "",
        country: "India",
      });
    }
  }, [user, reset]);

  if (!ready) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <p className="text-sm text-slate-500">Loading your account…</p>
      </div>
    );
  }

  if (placed) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50">
          <CheckCircle2 className="h-8 w-8 text-emerald-600" />
        </div>
        <h2 className="mt-4 text-2xl font-black text-slate-900">Order confirmed!</h2>
        <p className="mt-2 text-sm text-slate-600">
          Thanks — your order{" "}
          <span className="font-mono font-bold text-slate-900">{placed.orderNumber}</span> has
          been received. Pay the amount due when it is delivered.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: "Proof", body: "Approval before production" },
            { icon: Truck, title: "Payment", body: "Cash on delivery" },
            {
              icon: Banknote,
              title: "Amount due",
              body: formatOrderCurrency(placed.total, placed.currency),
            },
          ].map((step) => (
            <div key={step.title} className="rounded-xl bg-slate-50 p-4">
              <step.icon className="mx-auto h-5 w-5 text-brand-600" />
              <p className="mt-2 text-sm font-bold text-slate-900">{step.title}</p>
              <p className="text-xs text-slate-500">{step.body}</p>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-5 max-w-md space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>{formatOrderCurrency(placed.subtotal, placed.currency)}</span>
          </div>
          {placed.discount > 0 ? (
            <div className="flex justify-between text-emerald-700">
              <span>Quantity discount</span>
              <span>−{formatOrderCurrency(placed.discount, placed.currency)}</span>
            </div>
          ) : null}
          <div className="flex justify-between text-slate-600">
            <span>{placed.taxType} ({(placed.gstRate * 100).toFixed(0)}%)</span>
            <span>{formatOrderCurrency(placed.gst, placed.currency)}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
            <span>Total due</span>
            <span>{formatOrderCurrency(placed.total, placed.currency)}</span>
          </div>
        </div>
        <div className="mt-7 flex justify-center">
          <Link
            href="/products"
            className={buttonClasses({ size: "md" })}
          >
            Continue shopping <ArrowRight className="h-4 w-4" />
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

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Sign in to place your order</h2>
        <p className="mt-2 text-sm text-slate-500">
          Your order will be saved to your Digital Heroes account.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            href="/login?next=%2Fcheckout"
            className={buttonClasses({ size: "md" })}
          >
            Sign in
          </Link>
          <Link
            href="/register?next=%2Fcheckout"
            className={buttonClasses({ variant: "outline", size: "md" })}
          >
            Create account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        setServerError(null);
        try {
          const order = await apiRequest<CreatedOrder>("/orders", {
            method: "POST",
            body: {
              paymentMethod: "cod",
              items: items.map((item) => ({
                productSlug: item.productSlug,
                quantity: item.quantity,
                configuration: {
                  ...item.configuration,
                  size: item.size,
                  ...(item.stock ? { material: item.stock, stock: item.stock } : {}),
                  finish: item.finish,
                  turnaround: item.turnaround,
                },
                ...(item.designId ? { designId: item.designId } : {}),
                ...(item.uploadId ? { uploadId: item.uploadId } : {}),
              })),
              shippingAddress: {
                name: values.fullName,
                email: values.email,
                phone: values.phone,
                address: values.address,
                city: values.city,
                postalCode: values.postalCode,
                country: values.country,
              },
            },
          });
          const amounts = {
            subtotal: Number(order.subtotal),
            discount: Number(order.discount),
            gst: Number(order.gst),
            gstRate: Number(order.gstRate),
            total: Number(order.total),
          };
          if (Object.values(amounts).some((amount) => !Number.isFinite(amount))) {
            throw new Error("The backend returned an invalid order price breakdown.");
          }
          setPlaced({
            orderNumber: order.orderNumber,
            ...amounts,
            taxType: order.taxType,
            currency: order.currency,
          });
          clear();
        } catch (error) {
          setServerError(
            error instanceof Error ? error.message : "Unable to place your order."
          );
        }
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
              <Input id="phone" placeholder="+91 98765 43210" {...register("phone")} />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <MapPin className="h-4 w-4 text-brand-600" /> Delivery address
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Address" htmlFor="address" error={errors.address?.message} className="sm:col-span-2">
              <Input id="address" placeholder="Flat, street, and locality" {...register("address")} />
            </Field>
            <Field label="City" htmlFor="city" error={errors.city?.message}>
              <Input id="city" placeholder="Mumbai" {...register("city")} />
            </Field>
            <Field label="PIN code" htmlFor="postalCode" error={errors.postalCode?.message}>
              <Input id="postalCode" placeholder="400001" {...register("postalCode")} />
            </Field>
            <Field label="Country" htmlFor="country" error={errors.country?.message} className="sm:col-span-2">
              <Input id="country" {...register("country")} />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Banknote className="h-4 w-4 text-brand-600" /> Payment
          </h2>
          <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50 p-4">
            <p className="text-sm font-bold text-brand-900">Cash on Delivery / Pay Later</p>
            <p className="mt-1 text-xs text-brand-800">
              No online payment is taken. GST is calculated by the backend at the
              configured demo rate; your COD payment remains pending until delivery.
            </p>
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
                    Quantity: {item.quantity}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-semibold text-slate-800">
                  {quotes[item.id]
                    ? formatOrderCurrency(quotes[item.id].total, quotes[item.id].currency)
                    : pricingError
                      ? "Unavailable"
                      : "Calculating…"}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 rounded-xl bg-slate-50 px-4 py-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{pricesReady ? formatOrderCurrency(subtotal, quoteValues[0]?.currency ?? "INR") : "Calculating…"}</span>
            </div>
            {discount > 0 ? (
              <div className="flex justify-between text-emerald-700">
                <span>Quantity discount</span>
                <span>−{formatOrderCurrency(discount, quoteValues[0]?.currency ?? "INR")}</span>
              </div>
            ) : null}
            <div className="flex justify-between text-slate-600">
              <span>{taxType} ({(gstRate * 100).toFixed(0)}%)</span>
              <span>{pricesReady ? formatOrderCurrency(gst, quoteValues[0]?.currency ?? "INR") : "Calculating…"}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
              <span>Total due</span>
              <span>{pricesReady ? formatOrderCurrency(total, quoteValues[0]?.currency ?? "INR") : "—"}</span>
            </div>
          </div>

          {pricingError ? (
            <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
              {pricingError}
            </p>
          ) : null}
          {serverError ? (
            <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
              {serverError}
            </p>
          ) : null}

          <Button type="submit" size="lg" className="mt-4 w-full" disabled={isSubmitting || !pricesReady}>
            {isSubmitting ? (
              "Placing order…"
            ) : (
              <>
                <Truck className="h-4 w-4" /> Place COD order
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

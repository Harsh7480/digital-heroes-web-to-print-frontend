import type { Metadata } from "next";
import { CheckoutForm } from "@/components/public/checkout-form";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <div className="bg-slate-50">
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-10">
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Checkout</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Secure, fast and proofed before print. Shipping details below.
          </p>
        </div>
      </section>
      <section className="container-page py-10">
        <CheckoutForm />
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import { CartView } from "@/components/public/cart-view";

export const metadata: Metadata = { title: "Your Cart" };

export default function CartPage() {
  return (
    <div className="bg-slate-50">
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-10">
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Your cart</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Review your selections, then continue to secure checkout.
          </p>
        </div>
      </section>
      <section className="container-page py-10">
        <CartView />
      </section>
    </div>
  );
}

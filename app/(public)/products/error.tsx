"use client";

import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export default function ProductsError({ retry }: { retry: () => void }) {
  return (
    <div className="container-page py-20">
      <div
        role="alert"
        className="mx-auto max-w-xl rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm"
      >
        <AlertCircle className="mx-auto h-10 w-10 text-rose-600" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          Product information is temporarily unavailable
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          We couldn’t load this product information. Please try again or return
          to the active catalogue.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={retry}
            className={buttonClasses()}
          >
            <RefreshCw className="h-4 w-4" /> Try again
          </button>
          <Link
            href="/products"
            className={buttonClasses({ variant: "outline" })}
          >
            Browse products
          </Link>
        </div>
      </div>
    </div>
  );
}

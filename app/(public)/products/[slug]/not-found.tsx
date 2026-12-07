import Link from "next/link";
import { ArchiveX } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export default function ProductNotFound() {
  return (
    <div className="container-page py-20">
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <ArchiveX className="mx-auto h-10 w-10 text-slate-500" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          Product unavailable
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          This product may have been archived or is no longer available. Browse
          the active catalogue to see current products.
        </p>
        <Link href="/products" className={buttonClasses({ className: "mt-6" })}>
          Browse active products
        </Link>
      </div>
    </div>
  );
}

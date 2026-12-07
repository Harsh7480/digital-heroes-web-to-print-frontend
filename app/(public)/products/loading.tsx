import { LoaderCircle } from "lucide-react";

export default function ProductsLoading() {
  return (
    <div className="container-page py-16">
      <div
        role="status"
        className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-500"
      >
        <LoaderCircle className="h-4 w-4 animate-spin" />
        Loading product information…
      </div>
    </div>
  );
}

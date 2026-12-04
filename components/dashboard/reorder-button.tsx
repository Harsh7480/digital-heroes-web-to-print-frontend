"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";

interface ReorderedOrder {
  id: string;
  orderNumber: string;
}

export function ReorderButton({
  orderId,
  className,
}: {
  orderId: string;
  className?: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createReorder = async () => {
    setBusy(true);
    setError(null);
    try {
      const order = await apiRequest<ReorderedOrder>(`/orders/${orderId}/reorder`, {
        method: "POST",
      });
      setConfirming(false);
      router.push(`/dashboard/orders/${order.id}`);
    } catch (reorderError: unknown) {
      setError(
        reorderError instanceof Error
          ? reorderError.message
          : "The reorder could not be created."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className={className}
        onClick={() => {
          setError(null);
          setConfirming(true);
        }}
      >
        <RotateCcw className="h-3.5 w-3.5" /> Reorder
      </Button>

      {confirming ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) setConfirming(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`reorder-title-${orderId}`}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
          >
            <h2 id={`reorder-title-${orderId}`} className="text-base font-bold text-slate-900">
              Create a new COD order?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              We’ll reuse this order’s product configurations and quantities, then check current
              availability and recalculate GST-inclusive prices. This creates a separate order;
              the previous order stays unchanged.
            </p>
            {error ? (
              <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </p>
            ) : null}
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => setConfirming(false)}
              >
                Cancel
              </Button>
              <Button disabled={busy} onClick={() => void createReorder()}>
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
                {busy ? "Checking current prices…" : "Create reorder"}
              </Button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}

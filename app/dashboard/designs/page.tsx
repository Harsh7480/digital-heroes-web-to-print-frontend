"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Palette, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { buttonClasses } from "@/components/ui/button";
import { apiRequest, fetchPrivateFile } from "@/lib/api";
import { useAuth } from "@/lib/store/auth-context";
import { formatDate } from "@/lib/utils";

interface SavedDesign {
  id: string;
  name: string;
  productName: string | null;
  productSlug: string | null;
  updatedAt: string;
  status: string;
  thumbnailUrl: string | null;
}

interface Preview {
  id: string;
  url: string;
}

export default function SavedDesignsPage() {
  const { user, ready: authReady } = useAuth();
  const [designs, setDesigns] = useState<SavedDesign[]>([]);
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setLoading(false);
      setDesigns([]);
      return;
    }

    let active = true;
    const objectUrls: string[] = [];
    setLoading(true);
    setError(null);
    void apiRequest<SavedDesign[]>("/designs?limit=100")
      .then(async (result) => {
        const loadedPreviews = await Promise.all(
          result.map(async (design) => {
            if (!design.thumbnailUrl) return null;
            try {
              const blob = await fetchPrivateFile(design.thumbnailUrl);
              const url = URL.createObjectURL(blob);
              objectUrls.push(url);
              return { id: design.id, url };
            } catch (previewError) {
              console.error(`Could not load preview for design ${design.id}.`, previewError);
              return null;
            }
          })
        );
        if (!active) return;
        setDesigns(result);
        setPreviews(loadedPreviews.filter((preview): preview is Preview => preview !== null));
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load your saved designs."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [authReady, user]);

  const removeDesign = useCallback(async (id: string) => {
    setDeletingId(id);
    setError(null);
    try {
      await apiRequest<{ id: string; deleted: boolean }>(`/designs/${id}`, {
        method: "DELETE",
      });
      const preview = previews.find((item) => item.id === id);
      if (preview) URL.revokeObjectURL(preview.url);
      setDesigns((current) => current.filter((design) => design.id !== id));
      setPreviews((current) => current.filter((preview) => preview.id !== id));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not delete this design."
      );
    } finally {
      setDeletingId(null);
    }
  }, [previews]);

  const previewById = new Map(previews.map((preview) => [preview.id, preview.url]));
  const newDesignLink = "/design-studio";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Saved designs"
        title="Your artwork library"
        description="Your designs are stored with your account and can be reopened, edited, and attached to an order."
        action={
          <Link href={newDesignLink} className={buttonClasses({ size: "md" })}>
            <Plus className="h-4 w-4" /> New design
          </Link>
        }
      />

      {error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}
      {!user && authReady ? (
        <EmptyState
          icon={Palette}
          title="Sign in to view your designs"
          description="Saved designs belong to your customer account."
          action={
            <Link href="/login?next=%2Fdashboard%2Fdesigns" className={buttonClasses({ size: "sm" })}>
              Sign in
            </Link>
          }
        />
      ) : loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading your designs…
        </div>
      ) : designs.length === 0 ? (
        <EmptyState
          icon={Palette}
          title="No saved designs yet"
          description="Create a design in the studio, then save it to your account."
          action={
            <Link href={newDesignLink} className={buttonClasses({ size: "sm" })}>
              Open design studio
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {designs.map((design) => {
            const preview = previewById.get(design.id);
            return (
              <div
                key={design.id}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-soft"
              >
                <div className="relative">
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={preview}
                      alt={`${design.name} preview`}
                      className="aspect-[4/3] w-full bg-slate-50 object-contain"
                    />
                  ) : (
                    <div className="relative grid aspect-[4/3] place-items-center bg-gradient-to-br from-brand-600 to-accent-500">
                      <div className="absolute inset-0 bg-dots opacity-20" />
                      <Sparkles className="h-10 w-10 text-white/70" />
                    </div>
                  )}
                  <span className="absolute left-3 top-3">
                    <StatusBadge status={design.status} className="bg-white/90 backdrop-blur" />
                  </span>
                </div>
                <div className="p-4">
                  <p className="truncate text-sm font-bold text-slate-900">{design.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {design.productName || "No product selected"}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Updated {formatDate(design.updatedAt)}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <Link
                      href={`/design-studio?designId=${encodeURIComponent(design.id)}`}
                      className={buttonClasses({ variant: "outline", size: "sm", className: "flex-1" })}
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => void removeDesign(design.id)}
                      disabled={deletingId === design.id}
                      className={buttonClasses({ variant: "ghost", size: "sm" })}
                      aria-label={`Delete ${design.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

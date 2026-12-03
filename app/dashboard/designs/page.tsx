"use client";

import Link from "next/link";
import { Palette, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { buttonClasses } from "@/components/ui/button";
import { useAuth } from "@/lib/store/auth-context";
import { useDesigns } from "@/lib/store/designs-context";
import { formatDate } from "@/lib/utils";

export default function SavedDesignsPage() {
  const { user } = useAuth();
  const name = user?.name ?? "Amara Okafor";
  const { designs, removeDesign } = useDesigns();
  const mine = designs.filter((design) => design.customer === name);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Saved designs"
        title="Your artwork library"
        description="Every design you save in the studio lives here — ready to edit, reorder or send to proof."
        action={
          <Link href="/design-studio" className={buttonClasses({ size: "md" })}>
            <Plus className="h-4 w-4" /> New design
          </Link>
        }
      />

      {mine.length === 0 ? (
        <EmptyState
          icon={Palette}
          title="No saved designs yet"
          description="Open the design studio, create something brilliant and hit save to store it in your library."
          action={
            <Link href="/design-studio" className={buttonClasses({ size: "sm" })}>
              Open design studio
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {mine.map((design) => (
            <div
              key={design.id}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-soft"
            >
              <div className="relative">
                {design.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={design.thumbnail}
                    alt={design.name}
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <div
                    className="relative grid aspect-[4/3] place-items-center"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${design.from}, ${design.to})`,
                    }}
                  >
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
                <p className="truncate text-xs text-slate-500">{design.product}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Updated {formatDate(design.updated)}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <Link
                    href="/design-studio"
                    className={buttonClasses({ variant: "outline", size: "sm", className: "flex-1" })}
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeDesign(design.id)}
                    className={buttonClasses({ variant: "ghost", size: "sm" })}
                    aria-label="Delete design"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

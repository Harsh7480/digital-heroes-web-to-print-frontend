"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Archive,
  BadgePercent,
  BarChart3,
  Bell,
  Factory,
  FileCheck2,
  FileImage,
  FileSpreadsheet,
  FolderOpen,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Package,
  Palette,
  Plus,
  Receipt,
  Ruler,
  Search,
  Settings,
  ShoppingBag,
  Tags,
  SlidersHorizontal,
  Store,
  User,
  Users,
  X,
} from "lucide-react";
import { Logo } from "./logo";
import { Avatar } from "@/components/ui/avatar";
import { useAuth } from "@/lib/store/auth-context";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
};

type NavGroup = { title: string; items: NavItem[] };

const customerGroups: NavGroup[] = [
  {
    title: "Account",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/dashboard/orders", label: "My Orders", icon: ShoppingBag },
      { href: "/dashboard/artwork", label: "Artwork Library", icon: FileImage },
      { href: "/dashboard/designs", label: "Saved Designs", icon: Palette },
      { href: "/dashboard/proofs", label: "Active Proofs", icon: FileCheck2, badge: 1 },
      { href: "/dashboard/invoices", label: "Invoices", icon: Receipt },
      { href: "/dashboard/profile", label: "Profile", icon: User },
      { href: "/dashboard/settings", label: "Settings", icon: Settings },
    ],
  },
];

const adminGroups: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
      { href: "/admin/artwork", label: "Artwork Review", icon: FileImage },
      { href: "/admin/production", label: "Production", icon: Factory },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/categories", label: "Categories", icon: Tags },
      { href: "/admin/print-specifications", label: "Print Specifications", icon: Ruler },
      { href: "/admin/product-options", label: "Product Options", icon: SlidersHorizontal },
      { href: "/admin/pricing", label: "Pricing Rules", icon: BadgePercent },
      { href: "/admin/templates", label: "Templates", icon: LayoutTemplate },
    ],
  },
  {
    title: "Customers",
    items: [
      { href: "/admin/customers", label: "Customers", icon: Users },
      { href: "/admin/staff", label: "Staff", icon: Users },
    ],
  },
  {
    title: "Files & reports",
    items: [
      { href: "/admin/proofs", label: "Proof Management", icon: FileCheck2 },
      { href: "/admin/files", label: "Production Files", icon: FolderOpen },
      { href: "/admin/csv", label: "CSV Processing", icon: FileSpreadsheet },
      { href: "/admin/reports", label: "Reports", icon: BarChart3 },
      { href: "/admin/archive", label: "Archive", icon: Archive },
    ],
  },
];

const staffGroups: NavGroup[] = [
  {
    title: "Operations",
    items: [{ href: "/admin/production", label: "Production", icon: Factory }],
  },
];

export function DashboardShell({
  variant,
  children,
}: {
  variant: "customer" | "admin";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdminLogin = variant === "admin" && pathname === "/admin/login";
  const staffCanOpenProduction =
    variant === "admin" && user?.role === "staff" && pathname === "/admin/production";
  const hasAccess =
    variant === "admin"
      ? user?.role === "admin" || staffCanOpenProduction
      : user?.role === "customer";

  useEffect(() => {
    if (!ready || isAdminLogin) return;
    if (!user) {
      const loginPath =
        variant === "admin"
          ? "/admin/login"
          : `/login?next=${encodeURIComponent(pathname)}`;
      router.replace(loginPath);
    } else if (variant === "admin" && user.role === "staff" && pathname !== "/admin/production") {
      router.replace("/admin/production");
    } else if (variant === "admin" && user.role !== "admin" && user.role !== "staff") {
      router.replace(user.role === "customer" ? "/dashboard" : "/");
    } else if (variant === "customer" && user.role !== "customer") {
      router.replace(user.role === "admin" ? "/admin" : "/");
    }
  }, [ready, isAdminLogin, user, variant, pathname, router]);

  if (isAdminLogin) return <>{children}</>;
  if (!ready || !hasAccess || !user) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 text-sm font-medium text-slate-500">
        Verifying your account…
      </div>
    );
  }

  const groups =
    variant === "admin"
      ? user?.role === "staff"
        ? staffGroups
        : adminGroups
      : customerGroups;
  const base = variant === "admin" ? "/admin" : "/dashboard";
  const displayUser = user;

  const flat = groups.flatMap((group) => group.items);
  const match = flat
    .filter(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    )
    .sort((a, b) => b.href.length - a.href.length)[0];

  const isActive = (href: string) => match?.href === href;

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
        <Logo href={base} inverted />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition",
                      active
                        ? "bg-brand-600 text-white shadow-sm"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge ? (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                          active ? "bg-white/20 text-white" : "bg-white/10 text-slate-300"
                        )}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3">
        <Link
          href="/"
          className="mb-2 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
        >
          <Store className="h-4 w-4" /> View storefront
        </Link>
        <div className="rounded-xl bg-white/5 p-3">
          <div className="flex items-center gap-2.5">
            <Avatar name={displayUser.name} color={displayUser.avatarColor} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{displayUser.name}</p>
              <p className="truncate text-[10px] capitalize text-slate-400">
                {displayUser.role}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void logout().then(() => router.push("/"));
              }}
              className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-slate-950 lg:block">
        {sidebar}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
          <aside className="absolute inset-y-0 left-0 w-72 bg-slate-950 shadow-2xl">
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {user.role === "staff"
                  ? "Operations dashboard"
                  : variant === "admin"
                    ? "Admin dashboard"
                    : "Customer dashboard"}
              </p>
              <p className="truncate text-sm font-bold text-slate-900">
                {match?.label ?? "Overview"}
              </p>
            </div>

            <div className="relative ml-auto hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                placeholder={
                  user.role === "staff"
                    ? "Search production jobs…"
                    : variant === "admin"
                      ? "Search orders, customers…"
                      : "Search your orders…"
                }
                className="h-9 w-64 rounded-xl border-0 bg-slate-100 pl-9 pr-3 text-sm ring-1 ring-inset ring-transparent placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {user.role !== "staff" ? (
              <Link
                href={variant === "admin" ? "/admin/proofs" : "/dashboard/proofs"}
                className="relative grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"
                aria-label="Notifications"
              >
                <Bell className="h-[18px] w-[18px]" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
              </Link>
            ) : null}

            {user.role !== "staff" ? (
              <Link
                href={variant === "admin" ? "/admin/products" : "/products"}
                className="hidden items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 sm:flex"
              >
                <Plus className="h-3.5 w-3.5" />
                {variant === "admin" ? "New product" : "New order"}
              </Link>
            ) : null}

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-2 py-1">
              <Avatar name={displayUser.name} color={displayUser.avatarColor} size="sm" />
              <div className="hidden leading-tight sm:block">
                <p className="text-xs font-semibold text-slate-900">{displayUser.name}</p>
                <p className="text-[10px] capitalize text-slate-500">{displayUser.role}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

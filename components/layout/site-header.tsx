"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { Logo } from "./logo";
import { Avatar } from "@/components/ui/avatar";
import { buttonClasses } from "@/components/ui/button";
import { useAuth } from "@/lib/store/auth-context";
import { useCart } from "@/lib/store/cart-context";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/products", label: "Products" },
  { href: "/design-studio", label: "Design Studio" },
  { href: "/gallery", label: "Gallery" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#why-us", label: "Why us" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { count } = useCart();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50">
      <div className="bg-slate-900 text-slate-100">
        <div className="container-page flex items-center justify-between gap-4 py-2 text-xs">
          <p className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-accent-400" />
            <span className="font-medium">
              New here? Get <span className="font-bold text-white">20% off</span> your first print order
            </span>
            <span className="hidden rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] sm:inline">
              HERO20
            </span>
          </p>
          <p className="hidden items-center gap-1.5 text-slate-300 sm:flex">
            <Truck className="h-3.5 w-3.5" /> Free UK delivery over $75
          </p>
        </div>
      </div>

      <div className="border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Logo />
            <nav className="hidden items-center gap-1 lg:flex">
              {nav.map((item) => {
                const active =
                  item.href.startsWith("/") &&
                  !item.href.includes("#") &&
                  pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={cn(
                      "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-brand-50 text-brand-700"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/products"
              aria-label="Search products"
              className={cn(buttonClasses({ variant: "ghost", size: "icon" }), "hidden sm:inline-flex")}
            >
              <Search className="h-[18px] w-[18px]" />
            </Link>

            <Link
              href="/cart"
              aria-label="Cart"
              className={cn(buttonClasses({ variant: "ghost", size: "icon" }), "relative")}
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {count > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {count > 99 ? "99+" : count}
                </span>
              ) : null}
            </Link>

            <div className="relative hidden sm:block">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAccountOpen((open) => !open)}
                    className="flex items-center gap-2 rounded-xl p-1 pr-2 transition hover:bg-slate-100"
                    aria-expanded={accountOpen}
                  >
                    <Avatar name={user.name} color={user.avatarColor} size="sm" />
                    <span className="hidden text-left leading-tight md:block">
                      <span className="block text-xs font-semibold text-slate-900">
                        {user.name}
                      </span>
                      <span className="block text-[10px] capitalize text-slate-500">
                        {user.role}
                      </span>
                    </span>
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </button>
                  {accountOpen ? (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setAccountOpen(false)}
                        aria-hidden
                      />
                      <div className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                        <div className="border-b border-slate-100 px-3 py-2">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {user.name}
                          </p>
                          <p className="truncate text-xs text-slate-500">{user.email}</p>
                        </div>
                        <Link
                          href="/dashboard"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                        >
                          <LayoutDashboard className="h-4 w-4" /> Customer dashboard
                        </Link>
                        {user.role === "admin" ? (
                          <Link
                            href="/admin"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                          >
                            <Shield className="h-4 w-4" /> Admin dashboard
                          </Link>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => {
                            setAccountOpen(false);
                            logout();
                            router.push("/");
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                        >
                          <LogOut className="h-4 w-4" /> Sign out
                        </button>
                      </div>
                    </>
                  ) : null}
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className={buttonClasses({ variant: "ghost", size: "sm" })}
                  >
                    Log in
                  </Link>
                  <Link
                    href="/design-studio"
                    className={buttonClasses({ variant: "primary", size: "sm" })}
                  >
                    Start designing
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-label="Toggle menu"
              className={cn(buttonClasses({ variant: "ghost", size: "icon" }), "lg:hidden")}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-b border-slate-200 bg-white px-4 pb-5 pt-2 shadow-lg lg:hidden">
          <nav className="flex flex-col gap-1">
            {nav.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({ variant: "outline", size: "md" })}
                >
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
                {user.role === "admin" ? (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className={buttonClasses({ variant: "dark", size: "md" })}
                  >
                    <Shield className="h-4 w-4" /> Admin
                  </Link>
                ) : null}
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({ variant: "outline", size: "md" })}
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({ variant: "primary", size: "md" })}
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}

import Link from "next/link";
import { ArrowLeft, Check, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

const bullets = [
  { icon: Sparkles, text: "Design from scratch or from a template" },
  { icon: ShieldCheck, text: "Free proof approval before every print run" },
  { icon: Truck, text: "Track orders from production to delivery" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="grid flex-1 lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-10 lg:flex">
          <div className="absolute inset-0 bg-grid opacity-[0.07]" />
          <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-brand-600/30 blur-3xl" />
          <div className="absolute -right-10 bottom-0 h-72 w-72 rounded-full bg-accent-500/20 blur-3xl" />

          <div className="relative">
            <Logo inverted />
          </div>

          <div className="relative max-w-md">
            <h1 className="mt-5 text-4xl font-black leading-tight tracking-tight text-white">
              Print that makes your brand a hero.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Join 12,000+ businesses using Digital Heroes to design, proof and order
              premium print from one platform.
            </p>
            <ul className="mt-7 space-y-3">
              {bullets.map((bullet) => (
                <li key={bullet.text} className="flex items-center gap-3 text-sm text-slate-200">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10">
                    <bullet.icon className="h-4 w-4 text-brand-300" />
                  </span>
                  {bullet.text}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="text-sm leading-relaxed text-slate-200">
              &ldquo;The design studio made it ridiculously easy to get our cards
              print-ready. They arrived in three days and looked incredible.&rdquo;
            </p>
            <p className="mt-3 flex items-center gap-2 text-xs text-slate-400">
              <Check className="h-3.5 w-3.5 text-emerald-400" /> Amara Okafor · Aurora
              Coffee
            </p>
          </div>
        </div>

        <div className="flex flex-col bg-slate-50">
          <div className="flex items-center justify-between px-5 py-4 sm:px-8">
            <div className="lg:hidden">
              <Logo />
            </div>
            <Link
              href="/"
              className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" /> Back to store
            </Link>
          </div>
          <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
            <div className="w-full max-w-md">{children}</div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

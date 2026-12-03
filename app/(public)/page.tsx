import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  Clock,
  FileCheck2,
  Headphones,
  Layers,
  Leaf,
  Lock,
  MousePointerClick,
  Palette,
  Printer,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Upload,
  Zap,
} from "lucide-react";
import { ProductCard } from "@/components/public/product-card";
import { ProductThumb } from "@/components/public/product-thumb";
import { ProductIcon } from "@/components/ui/product-icon";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Eyebrow, SectionHeading } from "@/components/ui/section";
import { Reveal } from "@/components/ui/reveal";
import { Rating } from "@/components/ui/rating";
import { categoryMeta } from "@/lib/category-meta";
import {
  faqs,
  getFeaturedProducts,
  getProduct,
  getTrendingProducts,
  testimonials,
} from "@/lib/data";

const brands = [
  "Aurora Coffee",
  "Northline",
  "Fern & Co",
  "Bluewave",
  "Marmalade",
  "Wildworks",
  "Form Studio",
  "Clay & Co",
];

const steps = [
  {
    icon: MousePointerClick,
    title: "Pick your product",
    body: "Browse the catalogue and choose specs — size, stock, finish and quantity.",
  },
  {
    icon: Palette,
    title: "Customise it",
    body: "Upload artwork or design from scratch in the studio, with live pricing.",
  },
  {
    icon: FileCheck2,
    title: "Approve your proof",
    body: "We run a free pre-flight check and send a digital proof for sign-off.",
  },
  {
    icon: Truck,
    title: "We print & ship",
    body: "Production starts the moment you approve, with tracking all the way.",
  },
];

const features = [
  {
    icon: ShieldCheck,
    title: "Free proof approval",
    body: "Every job includes a human pre-flight check before anything hits the press.",
  },
  {
    icon: Palette,
    title: "Colour you can trust",
    body: "Calibrated presses and colour-managed workflows for consistent brand colour.",
  },
  {
    icon: Zap,
    title: "Fast, flexible turnaround",
    body: "Standard, express or 24-hour rush — choose the speed your launch needs.",
  },
  {
    icon: Leaf,
    title: "Sustainable choices",
    body: "FSC-certified stocks, recycled options and plastic-free packaging as standard.",
  },
  {
    icon: Headphones,
    title: "Real humans on support",
    body: "A dedicated print specialist answers in minutes, not days.",
  },
  {
    icon: Lock,
    title: "Secure production files",
    body: "Your artwork is encrypted, access-controlled and never shared between customers.",
  },
];

const stats = [
  { value: "12k+", label: "Businesses printing with us" },
  { value: "98.6%", label: "On-time delivery rate" },
  { value: "4.9/5", label: "Average customer rating" },
  { value: "24h", label: "Fastest rush turnaround" },
];

const heroProduct = getProduct("premium-business-cards")!;

export default function HomePage() {
  const featured = getFeaturedProducts().slice(0, 4);
  const trending = getTrendingProducts().slice(0, 4);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-white via-brand-50/40 to-slate-50">
        <div className="absolute inset-0 bg-grid opacity-40" />
        <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-brand-300/30 blur-3xl" />
        <div className="absolute -right-16 top-24 h-80 w-80 rounded-full bg-accent-300/30 blur-3xl" />
        <div className="container-page relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <Eyebrow>
              <Sparkles className="h-3.5 w-3.5" /> The complete web-to-print platform
            </Eyebrow>
            <h1 className="mt-5 text-4xl font-black leading-[1.05] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Print that makes
              <br />
              your brand a{" "}
              <span className="text-gradient">hero.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Design, customise and order premium print from one beautifully
              simple platform. From business cards to full production runs —
              proofed, printed and delivered fast.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/design-studio" className={buttonClasses({ size: "lg" })}>
                Start designing free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/products"
                className={buttonClasses({ variant: "outline", size: "lg" })}
              >
                Browse products
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-600">
              <span className="flex items-center gap-1.5">
                <Rating value={4.9} /> from 4,200+ reviews
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600" /> No account needed to design
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600" /> Free UK delivery over $75
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="relative rounded-[2rem] border border-white/60 bg-white/70 p-4 shadow-glow backdrop-blur-xl">
              <div className="flex items-center justify-between px-2 pb-3">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  Live preview
                </span>
                <span className="rounded-full bg-slate-900 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                  Premium
                </span>
              </div>
              <div className="relative overflow-hidden rounded-2xl">
                <ProductThumb
                  icon={heroProduct.icon}
                  from={heroProduct.from}
                  to={heroProduct.to}
                  className="aspect-[4/3] w-full"
                />
                <div className="absolute inset-0 flex flex-col justify-between p-5">
                  <div className="flex justify-between">
                    <span className="rounded-md bg-white/90 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-800">
                      Aurora Coffee
                    </span>
                    <Sparkles className="h-4 w-4 text-white/80" />
                  </div>
                  <div>
                    <p className="text-2xl font-black tracking-tight text-white drop-shadow">
                      Your brand here.
                    </p>
                    <p className="text-xs font-medium text-white/80">
                      350gsm · soft touch · spot UV
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  { k: "Size", v: '3.5" × 2"' },
                  { k: "Qty", v: "500" },
                  { k: "Total", v: "$118.50" },
                ].map((item) => (
                  <div key={item.k} className="rounded-xl bg-slate-50 p-2.5 text-center">
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">
                      {item.k}
                    </p>
                    <p className="text-sm font-bold text-slate-900">{item.v}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="absolute -left-4 top-24 hidden rounded-2xl border border-slate-100 bg-white p-3 shadow-soft sm:block">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-50">
                  <BadgeCheck className="h-5 w-5 text-emerald-600" />
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-900">Proof approved</p>
                  <p className="text-[10px] text-slate-500">by Amara O. · 2m ago</p>
                </div>
              </div>
            </div>

            <div className="absolute -right-3 bottom-16 hidden items-center gap-2 rounded-2xl border border-slate-100 bg-white p-3 shadow-soft sm:flex">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50">
                <Truck className="h-5 w-5 text-brand-600" />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900">Express dispatch</p>
                <p className="text-[10px] text-slate-500">Arrives in 3 days</p>
              </div>
            </div>
          </div>
        </div>

        {/* Brand marquee */}
        <div className="relative border-t border-slate-200/70 bg-white/60 py-5">
          <div
            className="flex overflow-hidden"
            style={{
              maskImage:
                "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
              WebkitMaskImage:
                "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
            }}
          >
            <div className="flex w-max shrink-0 animate-marquee items-center gap-12 pr-12 hover:[animation-play-state:paused]">
              {[...brands, ...brands].map((brand, index) => (
                <span
                  key={`${brand}-${index}`}
                  className="whitespace-nowrap text-sm font-bold uppercase tracking-[0.2em] text-slate-400"
                >
                  {brand}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-16 lg:py-20">
        <SectionHeading
          eyebrow={<Eyebrow>Shop by category</Eyebrow>}
          title="Everything your brand needs, in print"
          description="Eleven product divisions, one production platform. Pick a category to start customising with live pricing."
          action={
            <Link
              href="/products"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              All products <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
        <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categoryMeta.map((category, index) => (
            <Reveal key={category.name} delay={index * 0.03}>
              <Link
                href={`/products?category=${encodeURIComponent(category.name)}`}
                className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-soft"
              >
                <span
                  className="grid h-11 w-11 place-items-center rounded-xl text-white shadow-sm"
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${category.from}, ${category.to})`,
                  }}
                >
                  <ProductIcon name={category.icon} className="h-5 w-5" />
                </span>
                <span className="mt-3 text-sm font-bold text-slate-900 group-hover:text-brand-700">
                  {category.name}
                </span>
                <span className="mt-0.5 text-xs leading-snug text-slate-500">
                  {category.blurb}
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="border-y border-slate-200 bg-white py-16 lg:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow={<Eyebrow>Most loved</Eyebrow>}
            title="Bestsellers, ready to customise"
            description="The products our customers reorder again and again — with full design control and volume pricing."
            action={
              <Link
                href="/products"
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                View catalogue <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product, index) => (
              <Reveal key={product.id} delay={index * 0.05}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="container-page py-16 lg:py-24">
        <SectionHeading
          align="center"
          eyebrow={<Eyebrow>How it works</Eyebrow>}
          title="From idea to doorstep in four steps"
          description="A guided web-to-print flow that removes the guesswork — and the back-and-forth with a print shop."
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <Reveal key={step.title} delay={index * 0.06}>
              <div className="relative h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <span className="absolute right-5 top-5 text-4xl font-black text-slate-100">
                  {index + 1}
                </span>
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <step.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                  {step.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Design studio promo */}
      <section className="relative overflow-hidden bg-slate-950 py-16 lg:py-24">
        <div className="absolute inset-0 bg-grid opacity-[0.07]" />
        <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="absolute -right-10 bottom-0 h-72 w-72 rounded-full bg-accent-500/20 blur-3xl" />
        <div className="container-page relative grid items-center gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow className="bg-white/10 text-brand-200 ring-white/15">
              <Sparkles className="h-3.5 w-3.5" /> Design Studio
            </Eyebrow>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Design like a pro — right in your browser
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
              Start from a template or a blank printable area, then add text,
              shapes, logos and images. Snap to guides, see live pricing, and
              export a print-ready file without leaving the page.
            </p>
            <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {[
                "Print-area safety guides",
                "Live price as you edit",
                "Layered text & shapes",
                "One-click proof submission",
                "Upload your own logo",
                "Auto-saved versions",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-slate-200">
                  <Check className="h-4 w-4 text-emerald-400" /> {item}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/design-studio" className={buttonClasses({ size: "lg" })}>
                Open Design Studio <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/gallery"
                className={buttonClasses({
                  variant: "outline",
                  size: "lg",
                  className: "border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white",
                })}
              >
                Explore gallery
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3 shadow-2xl backdrop-blur">
              <div className="flex items-center gap-1.5 border-b border-white/10 pb-3">
                {["bg-rose-400", "bg-amber-400", "bg-emerald-400"].map((dot) => (
                  <span key={dot} className={`h-2.5 w-2.5 rounded-full ${dot}`} />
                ))}
                <span className="ml-3 text-xs text-slate-400">design-studio · business-card</span>
              </div>
              <div className="grid gap-3 pt-3 sm:grid-cols-[64px_1fr]">
                <div className="flex flex-row gap-1.5 sm:flex-col">
                  {[Palette, Layers, Upload, Clock, Lock].map((Icon, index) => (
                    <span
                      key={index}
                      className={`grid h-11 w-11 place-items-center rounded-lg ${
                        index === 0
                          ? "bg-brand-600 text-white"
                          : "bg-white/5 text-slate-400"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                  ))}
                </div>
                <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-xl bg-slate-800">
                  <div className="absolute inset-0 bg-dots opacity-20" />
                  <div
                    className="relative flex h-[78%] w-[86%] flex-col justify-between rounded-md p-4 shadow-xl"
                    style={{
                      backgroundImage:
                        "linear-gradient(135deg, #4f46e5, #7c3aed 55%, #db2777)",
                    }}
                  >
                    <div className="flex items-start justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/90">
                        Aurora Coffee
                      </span>
                      <Sparkles className="h-3.5 w-3.5 text-white/80" />
                    </div>
                    <div>
                      <p className="text-lg font-black leading-none text-white">
                        Brewed to
                        <br />
                        inspire.
                      </p>
                      <p className="mt-1 text-[9px] text-white/80">
                        hello@auroracoffee.com · auroracoffee.com
                      </p>
                    </div>
                    <span className="absolute -right-2 -top-2 rounded bg-accent-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
                      Selected
                    </span>
                  </div>
                  <div className="absolute bottom-2 left-2 rounded-md bg-black/40 px-2 py-1 text-[9px] text-white/70 backdrop-blur">
                    Safe area · 3mm bleed
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trending */}
      <section className="container-page py-16 lg:py-20">
        <SectionHeading
          eyebrow={<Eyebrow>Trending now</Eyebrow>}
          title="Fresh picks from the print floor"
          description="Popular right now across small businesses, studios and event teams."
          action={
            <Link
              href="/products"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              See all <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
        <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {trending.map((product, index) => (
            <Reveal key={product.id} delay={index * 0.05}>
              <ProductCard product={product} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Why us */}
      <section id="why-us" className="border-y border-slate-200 bg-white py-16 lg:py-24">
        <div className="container-page">
          <SectionHeading
            align="center"
            eyebrow={<Eyebrow>Why Digital Heroes</Eyebrow>}
            title="Built for brands that take print seriously"
            description="A print partner that behaves like part of your team — accurate, accountable and fast."
          />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <Reveal key={feature.title} delay={index * 0.04}>
                <div className="flex h-full gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm ring-1 ring-slate-200">
                    <feature.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {feature.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-500">
                      {feature.body}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="mt-12 grid gap-4 rounded-3xl bg-gradient-to-r from-brand-600 to-brand-800 p-6 text-white sm:grid-cols-2 lg:grid-cols-4 lg:p-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-3xl font-black tracking-tight">{stat.value}</p>
                <p className="mt-1 text-xs font-medium text-brand-100">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="container-page py-16 lg:py-20">
        <SectionHeading
          align="center"
          eyebrow={<Eyebrow>Loved by founders</Eyebrow>}
          title="Don't just take our word for it"
          description="Thousands of small businesses trust Digital Heroes with the print that represents them."
        />
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <Reveal key={testimonial.id} delay={index * 0.06}>
              <figure className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <Quote className="h-7 w-7 text-brand-200" />
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-slate-700">
                  &ldquo;{testimonial.quote}&rdquo;
                </blockquote>
                <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                  <Avatar name={testimonial.name} color={testimonial.from} />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900">{testimonial.name}</p>
                    <p className="text-xs text-slate-500">{testimonial.role}</p>
                  </div>
                  <div className="flex">
                    {Array.from({ length: testimonial.rating }).map((_, starIndex) => (
                      <Star
                        key={starIndex}
                        className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                      />
                    ))}
                  </div>
                </div>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-slate-200 bg-white py-16 lg:py-20">
        <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <Eyebrow>FAQs</Eyebrow>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
              Questions, answered
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Still unsure about something? Our print specialists reply in
              minutes during business hours.
            </p>
            <Link
              href="/#contact"
              className={buttonClasses({ variant: "outline", size: "sm", className: "mt-5" })}
            >
              Talk to us <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200">
            {faqs.map((faq) => (
              <details key={faq.q} className="group p-5 open:bg-slate-50/60">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900">
                  {faq.q}
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 transition group-open:rotate-45 group-open:bg-brand-600 group-open:text-white">
                    +
                  </span>
                </summary>
                <p className="mt-3 pr-8 text-sm leading-relaxed text-slate-600">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="container-page py-16 lg:py-20">
        <div className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-brand-700 via-brand-600 to-accent-600 px-6 py-14 text-center shadow-glow sm:px-12">
          <div className="absolute inset-0 bg-grid opacity-10" />
          <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-12 -right-6 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white ring-1 ring-inset ring-white/20">
              <Printer className="h-3.5 w-3.5" /> Ready when you are
            </span>
            <h2 className="mt-5 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Your next print run starts here
            </h2>
            <p className="mt-3 text-base text-brand-50/90">
              Create an account to save designs, approve proofs and track every
              order from one dashboard.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className={buttonClasses({
                  variant: "dark",
                  size: "lg",
                  className: "bg-white text-brand-700 hover:bg-brand-50",
                })}
              >
                Create free account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/design-studio"
                className={buttonClasses({
                  variant: "outline",
                  size: "lg",
                  className: "border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white",
                })}
              >
                Try the studio
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}


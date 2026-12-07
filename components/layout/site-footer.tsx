import Link from "next/link";
import {
  AtSign,
  Briefcase,
  Camera,
  Globe,
  Mail,
  MapPin,
  Phone,
  Play,
} from "lucide-react";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter-form";

const columns = [
  {
    title: "Products",
    links: [
      { label: "Labels & Stickers", href: "/products?category=Labels%20%26%20Stickers" },
      { label: "Race & Event Numbers", href: "/products?category=Race%20%26%20Event%20Numbers" },
      { label: "MTB Boards", href: "/products?category=MTB%20Boards" },
      { label: "Stamps", href: "/products?category=Stamps" },
      { label: "Trophies", href: "/products?category=Trophies" },
      { label: "Laser-Cut Work", href: "/products?category=Laser-Cut%20Work" },
    ],
  },
  {
    title: "Platform",
    links: [
      { label: "Design Studio", href: "/design-studio" },
      { label: "Gallery", href: "/gallery" },
      { label: "Customer Dashboard", href: "/dashboard" },
      { label: "Admin Dashboard", href: "/admin" },
      { label: "Create account", href: "/register" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Why Digital Heroes", href: "/#why-us" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Sustainability", href: "/#why-us" },
      { label: "Careers", href: "/#why-us" },
      { label: "Contact", href: "/#contact" },
    ],
  },
];

const socials = [
  { label: "Instagram", icon: Camera, href: "#" },
  { label: "X", icon: AtSign, href: "#" },
  { label: "LinkedIn", icon: Briefcase, href: "#" },
  { label: "Website", icon: Globe, href: "#" },
  { label: "YouTube", icon: Play, href: "#" },
];

export function SiteFooter() {
  return (
    <footer id="contact" className="bg-slate-950 text-slate-300">
      <div className="container-page py-14">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo inverted />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              The complete web-to-print platform for businesses that care about
              how their brand shows up — from the first proof to the final
              delivery.
            </p>
            <div className="mt-5 space-y-2.5 text-sm text-slate-400">
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-brand-400" /> hello@digitalheroes.print
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-brand-400" /> +44 20 7946 0100
              </p>
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-brand-400" /> 18 Camden High St, London
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-5">
            {columns.map((column) => (
              <div key={column.title}>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-sm text-slate-400 transition hover:text-white"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Print tips & offers
            </h3>
            <p className="mt-3 text-sm text-slate-400">
              Join 12,000+ founders getting monthly print inspiration. No spam.
            </p>
            <NewsletterForm />
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-5 border-t border-white/10 pt-6 sm:flex-row">
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} Digital Heroes. All rights reserved.
          </p>
          <div className="flex items-center gap-1.5">
            {socials.map((social) => (
              <a
                key={social.label}
                href={social.href}
                aria-label={social.label}
                className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <social.icon className="h-4 w-4" />
              </a>
            ))}
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <Link href="#" className="hover:text-slate-300">Privacy</Link>
            <Link href="#" className="hover:text-slate-300">Terms</Link>
            <Link href="#" className="hover:text-slate-300">Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

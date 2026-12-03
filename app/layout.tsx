import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/lib/store/providers";

export const metadata: Metadata = {
  title: {
    default: "Digital Heroes — Web-to-Print Platform",
    template: "%s · Digital Heroes",
  },
  description:
    "Design, customize and order premium print products online. Business cards, flyers, banners, apparel and more — shipped fast.",
  keywords: [
    "web to print",
    "online printing",
    "business cards",
    "custom apparel",
    "design studio",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

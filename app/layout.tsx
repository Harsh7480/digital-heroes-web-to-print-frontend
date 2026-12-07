import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/lib/store/providers";

export const metadata: Metadata = {
  title: {
    default: "Digital Heroes — Web-to-Print Platform",
    template: "%s · Digital Heroes",
  },
  description:
    "Design, configure and order labels, race and event numbers, MTB boards, stamps, trophies and laser-cut work.",
  keywords: [
    "web to print",
    "online printing",
    "labels and stickers",
    "race event numbers",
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

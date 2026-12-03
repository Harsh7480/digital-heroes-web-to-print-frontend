import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export const metadata: Metadata = {
  title: "Customer Dashboard",
};

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell variant="customer">{children}</DashboardShell>;
}

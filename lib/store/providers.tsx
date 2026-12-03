"use client";

import { AuthProvider } from "./auth-context";
import { CartProvider } from "./cart-context";
import { DesignsProvider } from "./designs-context";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <CartProvider>
        <DesignsProvider>{children}</DesignsProvider>
      </CartProvider>
    </AuthProvider>
  );
}

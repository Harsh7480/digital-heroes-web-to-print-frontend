import { apiRequest } from "@/lib/api";
import type { CartItem, Product } from "@/lib/types";

export interface PriceQuote {
  productId: string;
  quantity: number;
  currency: string;
  unitPrice: number;
  subtotal: number;
  discountRate: number;
  discount: number;
  taxType: string;
  gstRate: number;
  gst: number;
  total: number;
  tierLabel: string;
}

export async function requestPriceQuote(
  productId: string,
  quantity: number,
  configuration: Record<string, string>
): Promise<PriceQuote> {
  const quote = await apiRequest<PriceQuote>("/pricing/calculate", {
    method: "POST",
    authenticated: false,
    body: { productId, quantity, configuration },
  });
  const amounts = [
    quote.unitPrice,
    quote.subtotal,
    quote.discount,
    quote.gst,
    quote.total,
  ];
  if (amounts.some((amount) => !Number.isFinite(Number(amount)))) {
    throw new Error("The backend returned an invalid price quote.");
  }
  return quote;
}

export async function requestCartItemQuote(item: CartItem): Promise<PriceQuote> {
  let productId = item.productId;
  if (!productId) {
    const product = await apiRequest<Product>(
      `/products/slug/${encodeURIComponent(item.productSlug)}`,
      { authenticated: false }
    );
    productId = product.id;
  }

  return requestPriceQuote(productId, item.quantity, {
    ...(item.configuration ?? {}),
    size: item.size,
    ...(item.stock ? { material: item.stock, stock: item.stock } : {}),
    finish: item.finish,
    turnaround: item.turnaround,
  });
}

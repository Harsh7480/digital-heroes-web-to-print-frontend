import { apiRequest } from "@/lib/api";
import type { CartItem, Product } from "@/lib/types";

export interface CartQuoteSummary {
  itemCount: number;
  lineCount: number;
  pricedLineCount: number;
  subtotal: number;
  discount: number;
  gst: number;
  taxType: string;
  gstRate: number;
  total: number;
  currency: string;
}

export interface CartQuoteLine extends PriceQuote {
  key: string | null;
  index: number;
  valid: true;
  productSlug: string;
}

export interface CartQuoteErrorLine {
  key: string | null;
  index: number;
  valid: false;
  productId: string | null;
  productSlug: string | null;
  quantity: number;
  error: string;
}

export interface CartQuote {
  valid: boolean;
  items: Array<CartQuoteLine | CartQuoteErrorLine>;
  summary: CartQuoteSummary;
}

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

function cartItemQuoteConfiguration(item: CartItem): Record<string, string> {
  return {
    ...(item.configuration ?? {}),
    size: item.size,
    ...(item.stock ? { material: item.stock, stock: item.stock } : {}),
    finish: item.finish,
    turnaround: item.turnaround,
  };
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

  return requestPriceQuote(productId, item.quantity, cartItemQuoteConfiguration(item));
}

export async function requestCartQuote(items: CartItem[]): Promise<CartQuote> {
  const quote = await apiRequest<CartQuote>("/pricing/cart", {
    method: "POST",
    authenticated: false,
    body: {
      items: items.map((item) => ({
        key: item.id,
        ...(item.productId ? { productId: item.productId } : {}),
        productSlug: item.productSlug,
        quantity: item.quantity,
        configuration: cartItemQuoteConfiguration(item),
      })),
    },
  });

  const amounts = [
    quote.summary?.subtotal,
    quote.summary?.discount,
    quote.summary?.gst,
    quote.summary?.total,
  ];
  if (amounts.some((amount) => !Number.isFinite(Number(amount)))) {
    throw new Error("The backend returned an invalid cart quote.");
  }
  return quote;
}

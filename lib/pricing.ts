import type { Product } from "./types";

export interface PriceBreakdown {
  unitPrice: number;
  subtotal: number;
  discountRate: number;
  discount: number;
  total: number;
  tierLabel: string;
}

export interface PriceInput {
  size: string;
  stock: string;
  finish: string;
  turnaround: string;
  quantity: number;
}

interface BulkTier {
  min: number;
  rate: number;
  label: string;
}

const tiers: BulkTier[] = [
  { min: 2500, rate: 0.22, label: "2,500+ bulk rate" },
  { min: 1000, rate: 0.18, label: "1,000+ bulk rate" },
  { min: 500, rate: 0.12, label: "500+ bulk rate" },
  { min: 250, rate: 0.08, label: "250+ bulk rate" },
  { min: 100, rate: 0.04, label: "100+ volume rate" },
];

export function getTier(quantity: number): BulkTier | null {
  return tiers.find((tier) => quantity >= tier.min) ?? null;
}

function findMultiplier(
  options: Product["sizes"],
  label: string
): number {
  return options.find((option) => option.label === label)?.multiplier ?? 1;
}

function findAdd(options: Product["stocks"], label: string): number {
  return options.find((option) => option.label === label)?.priceAdd ?? 0;
}

export function computePrice(product: Product, input: PriceInput): PriceBreakdown {
  const sizeMultiplier = findMultiplier(product.sizes, input.size);
  const stockAdd = findAdd(product.stocks, input.stock);
  const finishAdd = findAdd(product.finishes, input.finish);
  const turnaroundMultiplier = findMultiplier(product.turnaround, input.turnaround);

  const quantity = Math.max(input.quantity, 1);
  const rawUnit = (product.basePrice * sizeMultiplier + stockAdd + finishAdd) * turnaroundMultiplier;
  const unitPrice = Math.round(rawUnit * 100) / 100;
  const subtotal = Math.round(rawUnit * quantity * 100) / 100;
  const tier = getTier(quantity);
  const discountRate = tier?.rate ?? 0;
  const discount = Math.round(subtotal * discountRate * 100) / 100;

  return {
    unitPrice,
    subtotal,
    discountRate,
    discount,
    total: Math.round((subtotal - discount) * 100) / 100,
    tierLabel: tier?.label ?? "Standard rate",
  };
}

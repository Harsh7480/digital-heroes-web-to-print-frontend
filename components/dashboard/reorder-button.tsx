"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/store/cart-context";
import { products } from "@/lib/data";
import { computePrice } from "@/lib/pricing";
import type { Order } from "@/lib/types";

export function ReorderButton({
  order,
  className,
}: {
  order: Order;
  className?: string;
}) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  if (added) {
    return (
      <Link
        href="/cart"
        className={className ?? "inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"}
      >
        <Check className="h-3.5 w-3.5" /> View cart
      </Link>
    );
  }

  return (
    <Button
      variant="outline"
      size="sm"
      className={className}
      onClick={() => {
        order.items.forEach((line) => {
          const product = products.find((item) => item.name === line.name);
          if (!product) return;
          const size =
            product.sizes.find((option) => option.label === line.size)?.label ??
            product.sizes[0].label;
          const price = computePrice(product, {
            size,
            stock: product.stocks[0].label,
            finish: product.finishes[0].label,
            turnaround: product.turnaround[0].label,
            quantity: line.quantity,
          });
          addItem({
            productSlug: product.slug,
            productName: product.name,
            from: product.from,
            to: product.to,
            icon: product.icon,
            size,
            stock: product.stocks[0].label,
            finish: product.finishes[0].label,
            turnaround: product.turnaround[0].label,
            quantity: line.quantity,
            unitPrice: price.unitPrice,
            total: price.total,
            artwork: `reorder-${order.id}.pdf`,
            designId: null,
          });
        });
        setAdded(true);
      }}
    >
      <RotateCcw className="h-3.5 w-3.5" /> Reorder
    </Button>
  );
}

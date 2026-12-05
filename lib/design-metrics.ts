import type { Product } from "@/lib/types";

export interface DesignMetrics {
  widthMm: number;
  heightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  canvasWidth: number;
  canvasHeight: number;
  pixelsPerMm: number;
  trimShape: "rectangle" | "circle";
  approximate: boolean;
}

const ISO_PAPER_SIZES: Record<string, [number, number]> = {
  A3: [297, 420],
  A4: [210, 297],
  A5: [148, 210],
};

function getProductSize(
  product: Product,
  sizeLabel: string
): { widthMm: number; heightMm: number; trimShape: DesignMetrics["trimShape"]; approximate: boolean } {
  const paperSize = Object.keys(ISO_PAPER_SIZES).find((format) =>
    sizeLabel.toUpperCase().includes(format)
  );
  if (paperSize) {
    const [widthMm, heightMm] = ISO_PAPER_SIZES[paperSize];
    return { widthMm, heightMm, trimShape: "rectangle", approximate: false };
  }

  const dimensions = sizeLabel.match(
    /(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*(mm|cm|in)?/i
  );
  if (dimensions) {
    const unit = dimensions[3]?.toLowerCase() ?? "mm";
    const multiplier = unit === "cm" ? 10 : unit === "in" ? 25.4 : 1;
    return {
      widthMm: Number(dimensions[1]) * multiplier,
      heightMm: Number(dimensions[2]) * multiplier,
      trimShape: "rectangle",
      approximate: false,
    };
  }

  const singleDimension = sizeLabel.match(/(\d+(?:\.\d+)?)\s*mm/i);
  if (product.slug === "medals" && singleDimension) {
    const diameter = Number(singleDimension[1]);
    return {
      widthMm: diameter,
      heightMm: diameter,
      trimShape: "circle",
      approximate: false,
    };
  }

  if (product.slug === "custom-trophies" && singleDimension) {
    const height = Number(singleDimension[1]);
    return {
      widthMm: Math.round(height * 0.4),
      heightMm: Math.round(height * 0.6),
      trimShape: "rectangle",
      approximate: true,
    };
  }

  if (product.slug === "custom-mtb-number-boards") {
    const dimensionsBySize: Record<string, [number, number]> = {
      Junior: [180, 150],
      Standard: [250, 200],
      Large: [300, 240],
    };
    const [widthMm, heightMm] = dimensionsBySize[sizeLabel] ?? [250, 200];
    return { widthMm, heightMm, trimShape: "rectangle", approximate: true };
  }

  if (
    product.slug === "custom-laser-cut-acrylic" ||
    product.slug === "custom-laser-cut-wood"
  ) {
    const dimensionsBySize: Record<string, number> = {
      Small: 100,
      Medium: 200,
      Large: 300,
    };
    const dimension = dimensionsBySize[sizeLabel] ?? 100;
    return {
      widthMm: dimension,
      heightMm: dimension,
      trimShape: "rectangle",
      approximate: true,
    };
  }

  return {
    widthMm: 100,
    heightMm: 100,
    trimShape: "rectangle",
    approximate: true,
  };
}

export function getDesignMetrics(product: Product, sizeLabel: string): DesignMetrics {
  const specification = product.printSpecifications?.[sizeLabel.trim().toLowerCase()];
  const dimensions = specification
    ? {
        widthMm: specification.widthMm,
        heightMm: specification.heightMm,
        trimShape: specification.trimShape,
        approximate: false,
      }
    : getProductSize(product, sizeLabel);
  const bleedMm = specification?.bleedMm ?? 3;
  const safeMarginMm = specification?.safeMarginMm ?? 4;
  const pixelsPerMm = Math.min(
    24,
    960 / (dimensions.widthMm + bleedMm * 2),
    720 / (dimensions.heightMm + bleedMm * 2)
  );

  return {
    ...dimensions,
    bleedMm,
    safeMarginMm,
    pixelsPerMm,
    canvasWidth: Math.round((dimensions.widthMm + bleedMm * 2) * pixelsPerMm),
    canvasHeight: Math.round((dimensions.heightMm + bleedMm * 2) * pixelsPerMm),
  };
}

export function getPersistedDesignMetrics(
  printableArea: Record<string, unknown>
): DesignMetrics | null {
  const widthMm = Number(printableArea.widthMm);
  const heightMm = Number(printableArea.heightMm);
  if (!Number.isFinite(widthMm) || widthMm <= 0 || !Number.isFinite(heightMm) || heightMm <= 0) {
    return null;
  }

  const bleedValue = Number(printableArea.bleedMm);
  const safeMarginValue = Number(printableArea.safeMarginMm);
  const pixelsPerMmValue = Number(printableArea.pixelsPerMm);
  const bleedMm = Number.isFinite(bleedValue) && bleedValue >= 0 ? bleedValue : 3;
  const safeMarginMm =
    Number.isFinite(safeMarginValue) && safeMarginValue >= 0 ? safeMarginValue : 4;
  const pixelsPerMm =
    Number.isFinite(pixelsPerMmValue) && pixelsPerMmValue > 0
      ? pixelsPerMmValue
      : Math.min(24, 960 / (widthMm + bleedMm * 2), 720 / (heightMm + bleedMm * 2));
  const trimShape = printableArea.trimShape === "circle" ? "circle" : "rectangle";

  return {
    widthMm,
    heightMm,
    bleedMm,
    safeMarginMm,
    pixelsPerMm,
    trimShape,
    approximate: printableArea.approximate === true,
    canvasWidth: Math.round((widthMm + bleedMm * 2) * pixelsPerMm),
    canvasHeight: Math.round((heightMm + bleedMm * 2) * pixelsPerMm),
  };
}

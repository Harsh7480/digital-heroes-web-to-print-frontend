import type { Product, ProductOption, ProductPrintSpecification } from "./types";
import { ApiResponseError, apiRequest, apiRequestWithMeta, apiUrl } from "./api";

export type RawProduct = Record<string, unknown> & {
  id: string;
  slug: string;
  name: string;
  category?: string;
  categoryName?: string;
};

function optionList(value: unknown): ProductOption[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): ProductOption[] => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const option = item as Record<string, unknown>;
    if (typeof option.label !== "string") return [];
    const multiplier = typeof option.multiplier === "number" || typeof option.multiplier === "string"
      ? Number(option.multiplier)
      : Number.NaN;
    const priceAdd = typeof option.priceAdd === "number" || typeof option.priceAdd === "string"
      ? Number(option.priceAdd)
      : Number.NaN;
    return [{
      label: option.label,
      ...(Number.isFinite(multiplier) ? { multiplier } : {}),
      ...(Number.isFinite(priceAdd) ? { priceAdd } : {}),
    }];
  });
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function configurationOptionKey(key: string): string {
  return key === "mountings" ? "mounting" : key === "designs" ? "design" : key;
}

function numericValue(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function confirmedPrintSpecifications(value: unknown): Record<string, ProductPrintSpecification> {
  if (!isRecord(value)) return {};

  return Object.entries(value).reduce<Record<string, ProductPrintSpecification>>(
    (specifications, [key, value]) => {
      if (!isRecord(value) || value.adminConfirmed !== true) return specifications;
      const widthMm = numericValue(value.widthMm);
      const heightMm = numericValue(value.heightMm);
      const bleedMm = numericValue(value.bleedMm, Number.NaN);
      const safeMarginMm = numericValue(value.safeMarginMm, Number.NaN);
      const dpi = numericValue(value.dpi, Number.NaN);
      const minImageDpi = numericValue(value.minImageDpi, Number.NaN);
      const trimShape = value.trimShape;
      if (
        widthMm < 1 ||
        widthMm > 2000 ||
        heightMm < 1 ||
        heightMm > 2000 ||
        !Number.isFinite(bleedMm) ||
        bleedMm < 0 ||
        bleedMm > 50 ||
        !Number.isFinite(safeMarginMm) ||
        safeMarginMm < 0 ||
        safeMarginMm > 500 ||
        safeMarginMm * 2 >= Math.min(widthMm, heightMm) ||
        !Number.isFinite(dpi) ||
        dpi < 72 ||
        dpi > 600 ||
        !Number.isInteger(dpi) ||
        !Number.isFinite(minImageDpi) ||
        minImageDpi < 36 ||
        minImageDpi > 1200 ||
        !Number.isInteger(minImageDpi) ||
        (trimShape !== "rectangle" && trimShape !== "circle") ||
        typeof value.cropMarks !== "boolean" ||
        (trimShape === "circle" && (Math.abs(widthMm - heightMm) > 0.1 || value.cropMarks))
      ) {
        return specifications;
      }

      specifications[key.trim().toLowerCase()] = {
        sizeLabel: typeof value.sizeLabel === "string" ? value.sizeLabel : key,
        widthMm,
        heightMm,
        bleedMm,
        safeMarginMm,
        dpi,
        minImageDpi,
        trimShape,
        cropMarks: value.cropMarks,
        adminConfirmed: true,
      };
      return specifications;
    },
    {}
  );
}

export function mapCatalogueProduct(raw: RawProduct): Product {
  const standardKeys = new Set(["sizes", "stocks", "finishes", "turnaround"]);
  const configurationOptions: Record<string, ProductOption[]> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (standardKeys.has(key)) continue;
    const options = optionList(value);
    if (options.length) configurationOptions[configurationOptionKey(key)] = options;
  }
  if (isRecord(raw.configurationOptions)) {
    for (const [key, value] of Object.entries(raw.configurationOptions)) {
      const options = optionList(value);
      if (options.length) configurationOptions[configurationOptionKey(key)] = options;
    }
  }

  const image = typeof raw.image === "string" && raw.image
    ? apiUrl(raw.image)
    : undefined;
  const metadata = isRecord(raw.metadata) ? raw.metadata : {};
  const printSpecifications = confirmedPrintSpecifications(metadata.printSpecifications);

  return {
    id: raw.id,
    slug: raw.slug,
    name: raw.name,
    category: raw.category || raw.categoryName || "Other",
    tagline: typeof raw.tagline === "string" ? raw.tagline : "",
    description: typeof raw.description === "string" ? raw.description : "",
    basePrice: numericValue(raw.basePrice),
    unit: typeof raw.unit === "string" ? raw.unit : "unit",
    minQty: numericValue(raw.minQty, 1),
    rating: numericValue(raw.rating),
    reviews: numericValue(raw.reviews),
    ...(typeof raw.badge === "string" && raw.badge ? { badge: raw.badge } : {}),
    from: typeof raw.from === "string" ? raw.from : "#4f46e5",
    to: typeof raw.to === "string" ? raw.to : "#7c3aed",
    icon: typeof raw.icon === "string" && raw.icon ? raw.icon : "Package",
    ...(image ? { image } : {}),
    tags: stringList(raw.tags),
    configurationOptions,
    sizes: optionList(raw.sizes),
    stocks: optionList(raw.stocks),
    finishes: optionList(raw.finishes),
    turnaround: optionList(raw.turnaround),
    features: stringList(raw.features),
    ...(Object.keys(printSpecifications).length ? { printSpecifications } : {}),
    featured: raw.featured === true,
    trending: raw.trending === true,
    active: raw.active !== false,
    stockCount: 0,
  };
}

export async function loadPublicProducts(): Promise<Product[]> {
  const firstPage = await apiRequestWithMeta<RawProduct[]>("/products?page=1&limit=100", {
    authenticated: false,
    cache: "no-store",
  });
  const meta = isRecord(firstPage.meta) ? firstPage.meta : {};
  const totalPages = Number.isFinite(Number(meta.totalPages)) ? Number(meta.totalPages) : 1;
  const records = [...firstPage.data];
  for (let page = 2; page <= totalPages; page += 1) {
    const nextPage = await apiRequestWithMeta<RawProduct[]>(`/products?page=${page}&limit=100`, {
      authenticated: false,
      cache: "no-store",
    });
    records.push(...nextPage.data);
  }
  return records.map(mapCatalogueProduct);
}

export async function loadPublicProduct(slug: string): Promise<Product> {
  const product = await apiRequest<RawProduct>(`/products/slug/${encodeURIComponent(slug)}`, {
    authenticated: false,
    cache: "no-store",
  });
  return mapCatalogueProduct(product);
}

export async function findPublicProduct(slug: string): Promise<Product | null> {
  try {
    return await loadPublicProduct(slug);
  } catch (error: unknown) {
    if (error instanceof ApiResponseError && error.status === 404) return null;
    throw error;
  }
}

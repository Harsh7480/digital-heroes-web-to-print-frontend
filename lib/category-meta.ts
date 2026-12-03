import type { Category } from "./types";

export interface CategoryMeta {
  name: Category;
  icon: string;
  from: string;
  to: string;
  blurb: string;
}

export const categoryMeta: CategoryMeta[] = [
  { name: "Business Cards", icon: "credit-card", from: "#4f46e5", to: "#7c3aed", blurb: "Make a lasting first impression" },
  { name: "Flyers", icon: "file-text", from: "#0ea5e9", to: "#2563eb", blurb: "Spread the word, fast" },
  { name: "Brochures", icon: "book-open", from: "#0d9488", to: "#059669", blurb: "Tell your story in print" },
  { name: "Posters", icon: "image", from: "#db2777", to: "#e11d48", blurb: "Big, bold and unmissable" },
  { name: "Banners", icon: "flag", from: "#7c3aed", to: "#4f46e5", blurb: "Built for the outdoors" },
  { name: "Stickers", icon: "sticker", from: "#f59e0b", to: "#ea580c", blurb: "Stick your brand everywhere" },
  { name: "Apparel", icon: "shirt", from: "#0f766e", to: "#0d9488", blurb: "Merch your team will wear" },
  { name: "Mugs", icon: "coffee", from: "#0891b2", to: "#0e7490", blurb: "Gifts that get used daily" },
  { name: "Packaging", icon: "package", from: "#b45309", to: "#d97706", blurb: "Unboxing worth sharing" },
  { name: "Stationery", icon: "mail", from: "#475569", to: "#334155", blurb: "Complete your identity" },
  { name: "Signage", icon: "signpost", from: "#1d4ed8", to: "#1e40af", blurb: "Guide, inform and impress" },
];

export function getCategoryMeta(name: string): CategoryMeta {
  return categoryMeta.find((meta) => meta.name === name) ?? categoryMeta[0];
}

import type { Category } from "./types";

export interface CategoryMeta {
  name: Category;
  icon: string;
  from: string;
  to: string;
  blurb: string;
}

export const categoryMeta: CategoryMeta[] = [
  { name: "Labels & Stickers", icon: "sticker", from: "#f59e0b", to: "#ea580c", blurb: "Labels and custom stickers for every project" },
  { name: "Race & Event Numbers", icon: "flag", from: "#ef4444", to: "#f97316", blurb: "Race numbers for events and competitions" },
  { name: "MTB Boards", icon: "signpost", from: "#059669", to: "#0d9488", blurb: "Custom number boards for mountain bikes" },
  { name: "Stamps", icon: "file-text", from: "#7c3aed", to: "#2563eb", blurb: "Custom self-inking and rubber stamps" },
  { name: "Trophies", icon: "package", from: "#f59e0b", to: "#b45309", blurb: "Trophies and medals for every occasion" },
  { name: "Laser-Cut Work", icon: "image", from: "#06b6d4", to: "#2563eb", blurb: "Custom laser-cut acrylic and wood" },
];

export function getCategoryMeta(name: string): CategoryMeta {
  return categoryMeta.find((meta) => meta.name === name) ?? categoryMeta[0];
}

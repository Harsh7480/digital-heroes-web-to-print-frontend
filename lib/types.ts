export type Category =
  | "Business Cards"
  | "Flyers"
  | "Brochures"
  | "Posters"
  | "Banners"
  | "Stickers"
  | "Apparel"
  | "Mugs"
  | "Packaging"
  | "Stationery"
  | "Signage"
  | "Labels & Stickers"
  | "Race & Event Numbers"
  | "MTB Boards"
  | "Stamps"
  | "Trophies"
  | "Laser-Cut Work";

export interface ProductOption {
  label: string;
  multiplier?: number;
  priceAdd?: number;
}

export interface ProductPrintSpecification {
  sizeLabel: string;
  widthMm: number;
  heightMm: number;
  bleedMm: number;
  safeMarginMm: number;
  dpi: number;
  minImageDpi: number;
  trimShape: "rectangle" | "circle";
  cropMarks: boolean;
  adminConfirmed: true;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  basePrice: number;
  unit: string;
  minQty: number;
  rating: number;
  reviews: number;
  badge?: string;
  from: string;
  to: string;
  icon: string;
  image?: string;
  tags: string[];
  configurationOptions?: Record<string, ProductOption[]>;
  sizes: ProductOption[];
  stocks: ProductOption[];
  finishes: ProductOption[];
  turnaround: ProductOption[];
  features: string[];
  printSpecifications?: Record<string, ProductPrintSpecification>;
  featured?: boolean;
  trending?: boolean;
  active: boolean;
  stockCount: number;
}

export type DesignTemplateStatus = "draft" | "published";

export interface DesignTemplateSummary {
  id: string;
  name: string;
  productId: string;
  productName: string;
  productSlug: string;
  status?: DesignTemplateStatus;
  uses?: number;
  updatedAt: string;
}

export interface AdminDesignTemplate extends DesignTemplateSummary {
  canvasJson: Record<string, unknown>;
  canvasWidth: number | null;
  canvasHeight: number | null;
  printableArea: Record<string, unknown>;
}

export interface CartItem {
  id: string;
  productId?: string;
  productSlug: string;
  productName: string;
  from: string;
  to: string;
  icon: string;
  size: string;
  stock: string;
  finish: string;
  turnaround: string;
  quantity: number;
  unitPrice: number;
  total: number;
  configuration?: Record<string, string>;
  artwork?: string | null;
  uploadId?: string | null;
  designId?: string | null;
}

export type OrderStatus =
  | "Processing"
  | "In Production"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export interface OrderLine {
  name: string;
  size: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  date: string;
  customer: string;
  email: string;
  items: OrderLine[];
  total: number;
  status: OrderStatus;
  tracking?: string;
  address: string;
  payment: "Card" | "PayPal" | "Bank Transfer";
}

export type DesignStatus = "Draft" | "In Review" | "Approved" | "Rejected";

export interface Design {
  id: string;
  name: string;
  product: string;
  customer: string;
  updated: string;
  status: DesignStatus;
  from: string;
  to: string;
  thumbnail?: string | null;
}

export interface Address {
  id: string;
  label: string;
  name: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  phone: string;
  isDefault: boolean;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: Category;
  author: string;
  likes: number;
  from: string;
  to: string;
  image?: string;
  tags: string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin" | "staff";
  company?: string;
  phone?: string;
  avatarColor: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  quote: string;
  rating: number;
  from: string;
  to: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
}

export type ProductionStage =
  | "Quote"
  | "Order"
  | "Artwork"
  | "Proof"
  | "Production"
  | "Completed";

export type ProofStatus = "Awaiting Approval" | "Approved" | "Changes Requested";

export interface Proof {
  id: string;
  orderId: string;
  customer: string;
  design: string;
  product: string;
  submitted: string;
  due: string;
  version: number;
  status: ProofStatus;
  fileName: string;
  from: string;
  to: string;
}

export type InvoiceStatus = "Paid" | "Due" | "Refunded";

export interface Invoice {
  id: string;
  orderId: string;
  date: string;
  dueDate: string;
  amount: number;
  status: InvoiceStatus;
}

export interface ProductionJob {
  id: string;
  orderId: string;
  product: string;
  customer: string;
  quantity: number;
  stage: ProductionStage;
  progress: number;
  priority: "Low" | "Normal" | "High" | "Urgent";
  assignee: string;
  due: string;
}

export interface PricingRule {
  id: string;
  productId: string;
  productName: string;
  name: string;
  type: "volume" | "surcharge" | "fixed" | "promo";
  minQty: number;
  maxQty: number | null;
  rate: number;
  value: number;
  description: string | null;
  priority: number;
  active: boolean;
}

export interface ProductOptionGroup {
  id: string;
  name: string;
  type:
    | "Size"
    | "Material"
    | "Finish"
    | "Turnaround"
    | "Orientation"
    | "Shape"
    | "Adhesive"
    | "Ink colour"
    | "Numbering"
    | "Mounting"
    | "Handle type"
    | "Engraving"
    | "Ribbon"
    | "Thickness"
    | "Wood type"
    | "Design";
  appliesTo: string;
  required: boolean;
  values: string[];
}

export interface ProductionFile {
  id: string;
  orderId: string;
  name: string;
  type: "PDF" | "PNG" | "AI" | "CSV";
  size: string;
  pages: number;
  status: "Ready" | "Processing" | "Flagged";
  updated: string;
}

export interface CsvJob {
  id: string;
  name: string;
  rows: number;
  processed: number;
  errors: number;
  status: "Queued" | "Running" | "Complete" | "Failed";
  created: string;
}

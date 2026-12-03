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
  | "Signage";

export interface ProductOption {
  label: string;
  multiplier?: number;
  priceAdd?: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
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
  tags: string[];
  sizes: ProductOption[];
  stocks: ProductOption[];
  finishes: ProductOption[];
  turnaround: ProductOption[];
  features: string[];
  featured?: boolean;
  trending?: boolean;
  active: boolean;
  stockCount: number;
}

export interface CartItem {
  id: string;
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
  artwork?: string | null;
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

export interface Customer {
  id: string;
  name: string;
  email: string;
  company?: string;
  orders: number;
  spend: number;
  joined: string;
  status: "Active" | "Inactive" | "VIP";
  from: string;
  to: string;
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
  tags: string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin";
  company?: string;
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

export interface Template {
  id: string;
  name: string;
  category: Category;
  product: string;
  uses: number;
  updated: string;
  from: string;
  to: string;
  icon: string;
  status: "Live" | "Draft";
}

export interface PricingRule {
  id: string;
  name: string;
  scope: string;
  type: "Volume Discount" | "Surcharge" | "Fixed Price" | "Promo";
  value: string;
  minQty: number;
  active: boolean;
  description: string;
}

export interface ProductOptionGroup {
  id: string;
  name: string;
  type: "Size" | "Material" | "Finish" | "Turnaround" | "Orientation";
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

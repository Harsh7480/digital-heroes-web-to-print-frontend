import type {
  Address,
  Category,
  CsvJob,
  Design,
  GalleryItem,
  Invoice,
  Notification,
  Order,
  Product,
  ProductOptionGroup,
  ProductionFile,
  ProductionJob,
  Proof,
  Template,
  Testimonial,
} from "./types";
import { productSeed as catalogueSeed } from "./catalogue-seed";

export const categories: Category[] = [
  "Labels & Stickers",
  "Race & Event Numbers",
  "MTB Boards",
  "Stamps",
  "Trophies",
  "Laser-Cut Work",
];

export const sampleImages = [
  "/images/img1.png",
  "/images/img2.png",
  "/images/img3.png",
  "/images/img4.png",
];

const productSeed: Product[] = catalogueSeed;

export const products: Product[] = productSeed.map((product, index) => ({
  ...product,
  image: sampleImages[index % sampleImages.length],
}));

const gallerySeed: GalleryItem[] = [
  { id: "g-01", title: "Aurora Coffee Rebrand", category: "Business Cards", author: "Studio Nova", likes: 342, from: "#f97316", to: "#db2777", tags: ["warm", "minimal"] },
  { id: "g-02", title: "Summit Festival Flyer", category: "Flyers", author: "Peak Creative", likes: 218, from: "#0ea5e9", to: "#4f46e5", tags: ["bold", "event"] },
  { id: "g-03", title: "Botanic Brochure", category: "Brochures", author: "Fern & Co", likes: 176, from: "#059669", to: "#0d9488", tags: ["organic", "editorial"] },
  { id: "g-04", title: "Neon Nights Poster", category: "Posters", author: "After Hours", likes: 401, from: "#e11d48", to: "#7c3aed", tags: ["neon", "music"] },
  { id: "g-05", title: "Coastal Grand Opening", category: "Banners", author: "Bluewave", likes: 132, from: "#0d9488", to: "#0369a1", tags: ["outdoor", "retail"] },
  { id: "g-06", title: "Citrus Jam Labels", category: "Stickers", author: "Marmalade", likes: 289, from: "#f59e0b", to: "#ea580c", tags: ["playful", "packaging"] },
  { id: "g-07", title: "Trailhead Team Tees", category: "Apparel", author: "Wildworks", likes: 355, from: "#0f766e", to: "#134e4a", tags: ["outdoor", "team"] },
  { id: "g-08", title: "Morning Ritual Mug", category: "Mugs", author: "Clay Studio", likes: 164, from: "#0891b2", to: "#0e7490", tags: ["gift", "simple"] },
  { id: "g-09", title: "Parcel Joy Unboxing", category: "Packaging", author: "Happy Post", likes: 240, from: "#b45309", to: "#d97706", tags: ["unboxing", "brand"] },
  { id: "g-10", title: "Letterpress Identity", category: "Stationery", author: "Ink & Iron", likes: 198, from: "#475569", to: "#1e293b", tags: ["classic", "luxury"] },
  { id: "g-11", title: "Gallery Wayfinding", category: "Signage", author: "Form Studio", likes: 121, from: "#1d4ed8", to: "#1e40af", tags: ["clean", "wayfinding"] },
  { id: "g-12", title: "Studio Hoodie Drop", category: "Apparel", author: "Northline", likes: 312, from: "#4338ca", to: "#6d28d9", tags: ["streetwear", "merch"] },
];

export const galleryItems: GalleryItem[] = gallerySeed.map((item, index) => ({
  ...item,
  image: sampleImages[index % sampleImages.length],
}));

export const testimonials: Testimonial[] = [
  { id: "t-01", name: "Amara Okafor", role: "Founder, Aurora Coffee", quote: "The design studio made it ridiculously easy to get our cards print-ready. They arrived in three days and looked incredible.", rating: 5, from: "#f97316", to: "#db2777" },
  { id: "t-02", name: "Daniel Reyes", role: "Marketing Lead, Northline", quote: "We ordered 400 hoodies for our team retreat. Quality was better than the samples we'd paid double for elsewhere.", rating: 5, from: "#4338ca", to: "#6d28d9" },
  { id: "t-03", name: "Priya Nair", role: "Owner, Fern & Co", quote: "From upload to delivery the whole flow felt premium. The order tracking in the dashboard is a nice touch.", rating: 5, from: "#059669", to: "#0d9488" },
];

export const faqs = [
  { q: "How fast can you print and ship my order?", a: "Standard turnaround is 5 working days after artwork approval. Express (3 days) and Rush (24 hours) options are available on most products at checkout." },
  { q: "Can I upload my own artwork?", a: "Absolutely. Upload print-ready PDF, AI, EPS, PNG or JPG files during configuration, or build your design from scratch in our Design Studio." },
  { q: "Do you offer free design checks?", a: "Every order includes a free pre-flight check. Our team flags low-resolution images, missing bleed and colour issues before we print." },
  { q: "What is your minimum order quantity?", a: "Minimums vary by product — from a single signage panel to 250 flyers. Each product page shows the exact minimum." },
  { q: "Can I reorder a previous job?", a: "Yes. Every past order is saved in your dashboard, so you can reorder in two clicks with the same specifications." },
];

export const orders: Order[] = [
  {
    id: "DH-10482",
    date: "2026-11-28",
    customer: "Amara Okafor",
    email: "amara@auroracoffee.com",
    items: [{ name: "Premium Business Cards", size: 'Standard 3.5" × 2"', quantity: 500, price: 0.21 }],
    total: 118.5,
    status: "In Production",
    address: "18 Camden High St, London, NW1 0JH",
    payment: "Card",
  },
  {
    id: "DH-10481",
    date: "2026-11-26",
    customer: "Daniel Reyes",
    email: "daniel@northline.co",
    items: [{ name: "Branded Heavyweight Hoodies", size: "L", quantity: 40, price: 35.4 }],
    total: 1416,
    status: "Shipped",
    tracking: "DHX-88213-UK",
    address: "220 Deansgate, Manchester, M3 4LY",
    payment: "Bank Transfer",
  },
  {
    id: "DH-10479",
    date: "2026-11-22",
    customer: "Priya Nair",
    email: "priya@fernandco.com",
    items: [{ name: "Tri-Fold Brochures", size: "A4 to DL", quantity: 250, price: 0.72 }],
    total: 180,
    status: "Delivered",
    tracking: "DHX-88090-UK",
    address: "5 Temple Row, Birmingham, B2 5HG",
    payment: "Card",
  },
  {
    id: "DH-10477",
    date: "2026-11-19",
    customer: "Liam Walsh",
    email: "liam@bluewave.io",
    items: [{ name: "Heavy Duty Vinyl Banners", size: "3ft × 6ft", quantity: 4, price: 39.6 }],
    total: 158.4,
    status: "Delivered",
    address: "31 Quay St, Cardiff, CF10 1EA",
    payment: "PayPal",
  },
  {
    id: "DH-10475",
    date: "2026-11-15",
    customer: "Sofia Marino",
    email: "sofia@marmalade.studio",
    items: [{ name: "Custom Die-Cut Stickers", size: '3" × 3"', quantity: 1000, price: 0.42 }],
    total: 420,
    status: "Processing",
    address: "9 Bold St, Liverpool, L1 4DJ",
    payment: "Card",
  },
  {
    id: "DH-10472",
    date: "2026-11-10",
    customer: "Noah Bennett",
    email: "noah@wildworks.com",
    items: [{ name: "Premium Cotton T-Shirts", size: "M", quantity: 120, price: 16.2 }],
    total: 1944,
    status: "Delivered",
    tracking: "DHX-87732-UK",
    address: "44 George St, Edinburgh, EH2 2LE",
    payment: "Bank Transfer",
  },
  {
    id: "DH-10470",
    date: "2026-11-06",
    customer: "Amara Okafor",
    email: "amara@auroracoffee.com",
    items: [{ name: "Ceramic Photo Mugs", size: "11oz Standard", quantity: 24, price: 7.1 }],
    total: 170.4,
    status: "Cancelled",
    address: "18 Camden High St, London, NW1 0JH",
    payment: "Card",
  },
  {
    id: "DH-10468",
    date: "2026-11-02",
    customer: "Emma Clarke",
    email: "emma@form.studio",
    items: [{ name: "Rigid Foamex Signage", size: "A2", quantity: 6, price: 37.4 }],
    total: 224.4,
    status: "In Production",
    address: "12 King St, Bristol, BS1 4EF",
    payment: "Card",
  },
];

export const designs: Design[] = [
  { id: "d-01", name: "Aurora Cards — Front", product: "Premium Business Cards", customer: "Amara Okafor", updated: "2026-11-27", status: "Approved", from: "#f97316", to: "#db2777" },
  { id: "d-02", name: "Northline Hoodie Logo", product: "Branded Heavyweight Hoodies", customer: "Daniel Reyes", updated: "2026-11-25", status: "In Review", from: "#4338ca", to: "#6d28d9" },
  { id: "d-03", name: "Fern Brochure Layout", product: "Tri-Fold Brochures", customer: "Priya Nair", updated: "2026-11-20", status: "Approved", from: "#059669", to: "#0d9488" },
  { id: "d-04", name: "Festival Flyer v3", product: "Standard Flyers", customer: "Liam Walsh", updated: "2026-11-18", status: "Draft", from: "#0ea5e9", to: "#4f46e5" },
  { id: "d-05", name: "Marmalade Label Sheet", product: "Custom Die-Cut Stickers", customer: "Sofia Marino", updated: "2026-11-13", status: "Rejected", from: "#f59e0b", to: "#ea580c" },
  { id: "d-06", name: "Wildworks Team Tee", product: "Premium Cotton T-Shirts", customer: "Noah Bennett", updated: "2026-11-08", status: "Approved", from: "#0f766e", to: "#134e4a" },
];

export const addresses: Address[] = [
  { id: "a-01", label: "Head Office", name: "Amara Okafor", line1: "18 Camden High Street", line2: "Unit 4", city: "London", state: "Greater London", zip: "NW1 0JH", country: "United Kingdom", phone: "+44 20 7946 0018", isDefault: true },
  { id: "a-02", label: "Roastery", name: "Aurora Coffee Roastery", line1: "72 Bermondsey Street", city: "London", state: "Greater London", zip: "SE1 3UD", country: "United Kingdom", phone: "+44 20 7946 0099", isDefault: false },
];

export const notifications: Notification[] = [
  { id: "n-01", title: "Order DH-10482 is in production", body: "We've started printing your premium business cards.", time: "2h ago", read: false },
  { id: "n-02", title: "Design approved", body: "Aurora Cards — Front passed our pre-flight check.", time: "1d ago", read: false },
  { id: "n-03", title: "20% off your next apparel order", body: "Use code TEAM20 before the end of the month.", time: "3d ago", read: true },
];

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getFeaturedProducts(): Product[] {
  return products.filter((p) => p.featured);
}

export function getTrendingProducts(): Product[] {
  return products.filter((p) => p.trending);
}

export const proofs: Proof[] = [
  { id: "PR-2201", orderId: "DH-10482", customer: "Amara Okafor", design: "Aurora Cards - Front", product: "Premium Business Cards", submitted: "2026-11-29", due: "2026-12-01", version: 2, status: "Awaiting Approval", fileName: "aurora-cards-v2.pdf", from: "#f97316", to: "#db2777" },
  { id: "PR-2200", orderId: "DH-10481", customer: "Daniel Reyes", design: "Northline Hoodie Logo", product: "Branded Heavyweight Hoodies", submitted: "2026-11-27", due: "2026-11-30", version: 1, status: "Changes Requested", fileName: "northline-hoodie-v1.pdf", from: "#4338ca", to: "#6d28d9" },
  { id: "PR-2199", orderId: "DH-10479", customer: "Priya Nair", design: "Fern Brochure Layout", product: "Tri-Fold Brochures", submitted: "2026-11-23", due: "2026-11-25", version: 3, status: "Approved", fileName: "fern-brochure-v3.pdf", from: "#059669", to: "#0d9488" },
  { id: "PR-2198", orderId: "DH-10477", customer: "Liam Walsh", design: "Coastal Banner", product: "Heavy Duty Vinyl Banners", submitted: "2026-11-20", due: "2026-11-22", version: 1, status: "Approved", fileName: "coastal-banner-v1.pdf", from: "#0d9488", to: "#0369a1" },
  { id: "PR-2197", orderId: "DH-10475", customer: "Sofia Marino", design: "Marmalade Label Sheet", product: "Custom Die-Cut Stickers", submitted: "2026-11-16", due: "2026-11-19", version: 2, status: "Awaiting Approval", fileName: "marmalade-labels-v2.pdf", from: "#f59e0b", to: "#ea580c" },
  { id: "PR-2196", orderId: "DH-10472", customer: "Noah Bennett", design: "Wildworks Team Tee", product: "Premium Cotton T-Shirts", submitted: "2026-11-11", due: "2026-11-13", version: 1, status: "Approved", fileName: "wildworks-tee-v1.pdf", from: "#0f766e", to: "#134e4a" },
];

export const invoices: Invoice[] = [
  { id: "INV-30482", orderId: "DH-10482", date: "2026-11-28", dueDate: "2026-11-28", amount: 118.5, status: "Paid" },
  { id: "INV-30481", orderId: "DH-10481", date: "2026-11-26", dueDate: "2026-12-10", amount: 1416, status: "Due" },
  { id: "INV-30479", orderId: "DH-10479", date: "2026-11-22", dueDate: "2026-11-22", amount: 180, status: "Paid" },
  { id: "INV-30477", orderId: "DH-10477", date: "2026-11-19", dueDate: "2026-11-19", amount: 158.4, status: "Paid" },
  { id: "INV-30475", orderId: "DH-10475", date: "2026-11-15", dueDate: "2026-11-29", amount: 420, status: "Due" },
  { id: "INV-30470", orderId: "DH-10470", date: "2026-11-06", dueDate: "2026-11-06", amount: 170.4, status: "Refunded" },
];

export const productionJobs: ProductionJob[] = [
  { id: "JOB-8801", orderId: "DH-10482", product: "Premium Business Cards", customer: "Amara Okafor", quantity: 500, stage: "Production", progress: 62, priority: "High", assignee: "Press Line A", due: "2026-12-02" },
  { id: "JOB-8800", orderId: "DH-10481", product: "Branded Heavyweight Hoodies", customer: "Daniel Reyes", quantity: 40, stage: "Proof", progress: 30, priority: "Normal", assignee: "Embroidery", due: "2026-12-04" },
  { id: "JOB-8799", orderId: "DH-10479", product: "Tri-Fold Brochures", customer: "Priya Nair", quantity: 250, stage: "Completed", progress: 100, priority: "Normal", assignee: "Press Line B", due: "2026-11-25" },
  { id: "JOB-8798", orderId: "DH-10477", product: "Heavy Duty Vinyl Banners", customer: "Liam Walsh", quantity: 4, stage: "Artwork", progress: 15, priority: "Low", assignee: "Large Format", due: "2026-12-05" },
  { id: "JOB-8797", orderId: "DH-10475", product: "Custom Die-Cut Stickers", customer: "Sofia Marino", quantity: 1000, stage: "Production", progress: 48, priority: "Urgent", assignee: "Digital Press", due: "2026-12-01" },
  { id: "JOB-8796", orderId: "DH-10472", product: "Premium Cotton T-Shirts", customer: "Noah Bennett", quantity: 120, stage: "Completed", progress: 100, priority: "Normal", assignee: "Garment", due: "2026-11-20" },
  { id: "JOB-8795", orderId: "DH-10468", product: "Rigid Foamex Signage", customer: "Emma Clarke", quantity: 6, stage: "Order", progress: 8, priority: "Normal", assignee: "Signage", due: "2026-12-06" },
  { id: "JOB-8794", orderId: "DH-10490", product: "Ceramic Photo Mugs", customer: "Oliver Grant", quantity: 36, stage: "Quote", progress: 3, priority: "Low", assignee: "Unassigned", due: "2026-12-08" },
];

export const templates: Template[] = [
  { id: "TPL-01", name: "Minimal Monogram Cards", category: "Business Cards", product: "Premium Business Cards", uses: 842, updated: "2026-11-24", from: "#4f46e5", to: "#7c3aed", icon: "credit-card", status: "Live" },
  { id: "TPL-02", name: "Bold Event Flyer", category: "Flyers", product: "Standard Flyers", uses: 611, updated: "2026-11-20", from: "#0ea5e9", to: "#2563eb", icon: "file-text", status: "Live" },
  { id: "TPL-03", name: "Botanical Trifold", category: "Brochures", product: "Tri-Fold Brochures", uses: 388, updated: "2026-11-18", from: "#059669", to: "#0d9488", icon: "book-open", status: "Live" },
  { id: "TPL-04", name: "Neon Gig Poster", category: "Posters", product: "Large Format Posters", uses: 274, updated: "2026-11-12", from: "#e11d48", to: "#7c3aed", icon: "image", status: "Live" },
  { id: "TPL-05", name: "Retail Promo Banner", category: "Banners", product: "Heavy Duty Vinyl Banners", uses: 196, updated: "2026-11-09", from: "#7c3aed", to: "#4f46e5", icon: "flag", status: "Draft" },
  { id: "TPL-06", name: "Circle Product Label", category: "Stickers", product: "Custom Die-Cut Stickers", uses: 503, updated: "2026-11-07", from: "#f59e0b", to: "#ea580c", icon: "sticker", status: "Live" },
  { id: "TPL-07", name: "Team Crest Tee", category: "Apparel", product: "Premium Cotton T-Shirts", uses: 412, updated: "2026-11-02", from: "#0f766e", to: "#0d9488", icon: "shirt", status: "Live" },
  { id: "TPL-08", name: "Unboxing Insert", category: "Packaging", product: "Branded Mailer Boxes", uses: 168, updated: "2026-10-28", from: "#b45309", to: "#d97706", icon: "package", status: "Draft" },
];

export const productOptionGroups: ProductOptionGroup[] = [
  { id: "OG-01", name: "Size", type: "Size", appliesTo: "All products", required: true, values: ["Small", "Standard", "Large"] },
  { id: "OG-02", name: "Material", type: "Material", appliesTo: "Labels, race numbers, trophies and acrylic", required: true, values: ["Paper", "Vinyl", "Acrylic", "Metal"] },
  { id: "OG-03", name: "Finish", type: "Finish", appliesTo: "Labels, stickers, boards and laser-cut work", required: false, values: ["Matte", "Gloss", "Polished edge"] },
  { id: "OG-04", name: "Shape", type: "Shape", appliesTo: "Custom Labels", required: true, values: ["Rectangle", "Circle", "Custom shape"] },
  { id: "OG-05", name: "Adhesive", type: "Adhesive", appliesTo: "Custom Labels", required: true, values: ["Permanent", "Removable"] },
  { id: "OG-06", name: "Ink colour", type: "Ink colour", appliesTo: "Self-Inking Stamps", required: true, values: ["Black", "Blue", "Red", "Green"] },
  { id: "OG-07", name: "Numbering", type: "Numbering", appliesTo: "Running Bib Numbers", required: true, values: ["No numbering", "Sequential numbering", "Personalized numbers"] },
  { id: "OG-08", name: "Mounting", type: "Mounting", appliesTo: "Cycling Race Numbers", required: true, values: ["No holes", "2 mounting holes", "4 mounting holes"] },
  { id: "OG-09", name: "Handle type", type: "Handle type", appliesTo: "Rubber Stamps", required: true, values: ["Wooden handle", "Plastic handle", "Self-inking base"] },
  { id: "OG-10", name: "Engraving", type: "Engraving", appliesTo: "Custom Trophies", required: true, values: ["No engraving", "Name engraving", "Custom message"] },
  { id: "OG-11", name: "Ribbon", type: "Ribbon", appliesTo: "Medals", required: true, values: ["Blue", "Red", "Green", "Custom colour"] },
  { id: "OG-12", name: "Thickness", type: "Thickness", appliesTo: "Laser-Cut Acrylic and Wood", required: true, values: ["3 mm", "5 mm", "8 mm"] },
  { id: "OG-13", name: "Wood type", type: "Wood type", appliesTo: "Custom Laser-Cut Wood", required: true, values: ["Birch plywood", "MDF", "Natural wood"] },
  { id: "OG-14", name: "Design", type: "Design", appliesTo: "Custom MTB Number Boards", required: true, values: ["Customer artwork", "Event template"] },
  { id: "OG-15", name: "Turnaround", type: "Turnaround", appliesTo: "All products", required: true, values: ["Standard (5 days)", "Express (3 days)"] },
];

export const productionFiles: ProductionFile[] = [
  { id: "F-501", orderId: "DH-10482", name: "aurora-cards-front.pdf", type: "PDF", size: "18.4 MB", pages: 2, status: "Ready", updated: "2026-11-29" },
  { id: "F-502", orderId: "DH-10482", name: "aurora-cards-back.png", type: "PNG", size: "4.1 MB", pages: 1, status: "Ready", updated: "2026-11-29" },
  { id: "F-503", orderId: "DH-10481", name: "northline-hoodie.ai", type: "AI", size: "62.8 MB", pages: 3, status: "Processing", updated: "2026-11-27" },
  { id: "F-504", orderId: "DH-10479", name: "fern-brochure.pdf", type: "PDF", size: "24.2 MB", pages: 6, status: "Ready", updated: "2026-11-23" },
  { id: "F-505", orderId: "DH-10475", name: "marmalade-labels.pdf", type: "PDF", size: "9.7 MB", pages: 4, status: "Ready", updated: "2026-11-20" },
  { id: "F-506", orderId: "DH-10477", name: "coastal-banner.pdf", type: "PDF", size: "31.5 MB", pages: 1, status: "Flagged", updated: "2026-11-19" },
  { id: "F-507", orderId: "DH-10472", name: "wildworks-tee.pdf", type: "PDF", size: "12.3 MB", pages: 2, status: "Ready", updated: "2026-11-14" },
  { id: "F-508", orderId: "DH-10490", name: "variable-data-jobs.csv", type: "CSV", size: "1.2 MB", pages: 1, status: "Processing", updated: "2026-11-28" },
];

export const csvJobs: CsvJob[] = [
  { id: "CSV-101", name: "aurora-loyalty-cards.csv", rows: 2400, processed: 2400, errors: 0, status: "Complete", created: "2026-11-28" },
  { id: "CSV-102", name: "marmalade-variable-labels.csv", rows: 1200, processed: 820, errors: 14, status: "Running", created: "2026-11-29" },
  { id: "CSV-103", name: "northline-name-badges.csv", rows: 320, processed: 320, errors: 2, status: "Complete", created: "2026-11-25" },
  { id: "CSV-104", name: "event-lanyards.csv", rows: 500, processed: 0, errors: 0, status: "Queued", created: "2026-11-30" },
  { id: "CSV-105", name: "legacy-mailmerge.csv", rows: 880, processed: 0, errors: 88, status: "Failed", created: "2026-11-18" },
];

export const reportHighlights = [
  { label: "Gross revenue", value: "₹34,800", change: "+15.6%", positive: true },
  { label: "Orders shipped", value: "428", change: "+9.2%", positive: true },
  { label: "Avg. order value", value: "₹81.31", change: "+4.4%", positive: true },
  { label: "Refund rate", value: "1.8%", change: "-0.3%", positive: true },
];

export function getProofsForCustomer(name: string): Proof[] {
  return proofs.filter((proof) => proof.customer === name);
}

export function getInvoicesForCustomer(): Invoice[] {
  return invoices;
}

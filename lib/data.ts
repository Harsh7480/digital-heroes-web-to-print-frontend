import type {
  Address,
  Category,
  CsvJob,
  Customer,
  Design,
  GalleryItem,
  Invoice,
  Notification,
  Order,
  PricingRule,
  Product,
  ProductOptionGroup,
  ProductionFile,
  ProductionJob,
  ProductionStage,
  Proof,
  Template,
  Testimonial,
} from "./types";

export const categories: Category[] = [
  "Business Cards",
  "Flyers",
  "Brochures",
  "Posters",
  "Banners",
  "Stickers",
  "Apparel",
  "Mugs",
  "Packaging",
  "Stationery",
  "Signage",
];

export const products: Product[] = [
  {
    id: "p-01",
    slug: "premium-business-cards",
    name: "Premium Business Cards",
    category: "Business Cards",
    tagline: "Soft-touch finishes that make a first impression stick.",
    description:
      "Elevate your brand with 350gsm premium stock, razor-sharp full-colour printing and luxurious finishes. Every card is trimmed to a flawless finish and packed in protective boxes.",
    basePrice: 0.18,
    unit: "card",
    minQty: 100,
    rating: 4.9,
    reviews: 1284,
    badge: "Bestseller",
    from: "#4f46e5",
    to: "#7c3aed",
    icon: "credit-card",
    tags: ["best-seller", "premium", "networking"],
    sizes: [
      { label: 'Standard 3.5" × 2"', multiplier: 1 },
      { label: 'Square 2.5" × 2.5"', multiplier: 1.15 },
      { label: 'Slim 3.7" × 1.6"', multiplier: 1.1 },
    ],
    stocks: [
      { label: "350gsm Silk", priceAdd: 0 },
      { label: "400gsm Soft Touch", priceAdd: 0.05 },
      { label: "Recycled Kraft", priceAdd: 0.03 },
    ],
    finishes: [
      { label: "Matte", priceAdd: 0 },
      { label: "Gloss", priceAdd: 0.02 },
      { label: "Spot UV", priceAdd: 0.08 },
      { label: "Foil Stamped", priceAdd: 0.14 },
    ],
    turnaround: [
      { label: "Standard (5 days)", multiplier: 1 },
      { label: "Express (3 days)", multiplier: 1.2 },
      { label: "Rush (24 hours)", multiplier: 1.5 },
    ],
    features: [
      "Full-colour both sides",
      "350–400gsm premium stock",
      "Free design check",
      "Protective box packaging",
    ],
    featured: true,
    trending: true,
    active: true,
    stockCount: 999,
  },
  {
    id: "p-02",
    slug: "standard-flyers",
    name: "Standard Flyers",
    category: "Flyers",
    tagline: "Eye-catching flyers for events, offers and launches.",
    description:
      "High-impact flyers printed on crisp silk stock with vivid colour reproduction. Ideal for promotions, events and local campaigns at a price that scales with your run.",
    basePrice: 0.12,
    unit: "flyer",
    minQty: 250,
    rating: 4.7,
    reviews: 862,
    from: "#0ea5e9",
    to: "#2563eb",
    icon: "file-text",
    tags: ["events", "promotion", "bulk"],
    sizes: [
      { label: "A6 (105 × 148mm)", multiplier: 0.8 },
      { label: "A5 (148 × 210mm)", multiplier: 1 },
      { label: "A4 (210 × 297mm)", multiplier: 1.6 },
      { label: "DL (99 × 210mm)", multiplier: 0.9 },
    ],
    stocks: [
      { label: "130gsm Gloss", priceAdd: 0 },
      { label: "170gsm Silk", priceAdd: 0.02 },
      { label: "250gsm Premium", priceAdd: 0.05 },
    ],
    finishes: [
      { label: "None", priceAdd: 0 },
      { label: "Matt Lamination", priceAdd: 0.03 },
      { label: "Gloss Lamination", priceAdd: 0.03 },
    ],
    turnaround: [
      { label: "Standard (5 days)", multiplier: 1 },
      { label: "Express (3 days)", multiplier: 1.2 },
      { label: "Rush (24 hours)", multiplier: 1.5 },
    ],
    features: [
      "Single or double sided",
      "Vibrant CMYK printing",
      "Multiple paper weights",
      "Bulk pricing tiers",
    ],
    featured: true,
    active: true,
    stockCount: 999,
  },
  {
    id: "p-03",
    slug: "tri-fold-brochures",
    name: "Tri-Fold Brochures",
    category: "Brochures",
    tagline: "Tell your story across six beautifully printed panels.",
    description:
      "Folded to perfection with precise scoring, tri-fold brochures are the classic tool for conveying detail without overwhelming your audience.",
    basePrice: 0.65,
    unit: "brochure",
    minQty: 100,
    rating: 4.8,
    reviews: 431,
    from: "#0d9488",
    to: "#059669",
    icon: "book-open",
    tags: ["marketing", "folded", "premium"],
    sizes: [
      { label: "A4 to DL", multiplier: 1 },
      { label: "A3 to A4", multiplier: 1.5 },
    ],
    stocks: [
      { label: "170gsm Silk", priceAdd: 0 },
      { label: "250gsm Matt", priceAdd: 0.08 },
      { label: "300gsm Premium", priceAdd: 0.14 },
    ],
    finishes: [
      { label: "Matt", priceAdd: 0 },
      { label: "Gloss", priceAdd: 0.04 },
      { label: "Soft Touch", priceAdd: 0.1 },
    ],
    turnaround: [
      { label: "Standard (5 days)", multiplier: 1 },
      { label: "Express (3 days)", multiplier: 1.2 },
      { label: "Rush (24 hours)", multiplier: 1.5 },
    ],
    features: [
      "Precision scoring & folding",
      "Six print panels",
      "Full-colour both sides",
      "Free artwork review",
    ],
    trending: true,
    active: true,
    stockCount: 780,
  },
  {
    id: "p-04",
    slug: "large-format-posters",
    name: "Large Format Posters",
    category: "Posters",
    tagline: "Make a statement that can be seen across the room.",
    description:
      "Premium wide-format posters with rich, saturated colour. Perfect for retail windows, exhibitions, interiors and campaign walls.",
    basePrice: 4.5,
    unit: "poster",
    minQty: 5,
    rating: 4.6,
    reviews: 298,
    from: "#db2777",
    to: "#e11d48",
    icon: "image",
    tags: ["large-format", "retail", "events"],
    sizes: [
      { label: "A2 (420 × 594mm)", multiplier: 1 },
      { label: "A1 (594 × 841mm)", multiplier: 1.6 },
      { label: "A0 (841 × 1189mm)", multiplier: 2.6 },
    ],
    stocks: [
      { label: "200gsm Gloss", priceAdd: 0 },
      { label: "250gsm Matt", priceAdd: 0.4 },
      { label: "Self-Adhesive", priceAdd: 1.2 },
    ],
    finishes: [
      { label: "None", priceAdd: 0 },
      { label: "Matt Lamination", priceAdd: 0.6 },
      { label: "Gloss Lamination", priceAdd: 0.6 },
    ],
    turnaround: [
      { label: "Standard (5 days)", multiplier: 1 },
      { label: "Express (3 days)", multiplier: 1.2 },
      { label: "Rush (24 hours)", multiplier: 1.5 },
    ],
    features: [
      "High-resolution output",
      "Indoor & outdoor stocks",
      "UV-resistant inks",
      "Custom sizes available",
    ],
    active: true,
    stockCount: 420,
  },
  {
    id: "p-05",
    slug: "vinyl-banners",
    name: "Heavy Duty Vinyl Banners",
    category: "Banners",
    tagline: "Weatherproof banners built to hang tough outdoors.",
    description:
      "510gsm PVC banners with welded hems and brass eyelets. Designed to survive wind and rain while keeping your message vivid and readable.",
    basePrice: 18,
    unit: "sq ft",
    minQty: 6,
    rating: 4.8,
    reviews: 214,
    badge: "Outdoor",
    from: "#7c3aed",
    to: "#4f46e5",
    icon: "flag",
    tags: ["outdoor", "events", "durable"],
    sizes: [
      { label: "2ft × 4ft", multiplier: 1 },
      { label: "3ft × 6ft", multiplier: 2.1 },
      { label: "4ft × 8ft", multiplier: 3.4 },
    ],
    stocks: [
      { label: "510gsm PVC", priceAdd: 0 },
      { label: "Mesh (wind resistant)", priceAdd: 2 },
      { label: "Premium Blockout", priceAdd: 4 },
    ],
    finishes: [
      { label: "Hem & Eyelets", priceAdd: 0 },
      { label: "Pole Pockets", priceAdd: 3 },
      { label: "Reinforced Edges", priceAdd: 5 },
    ],
    turnaround: [
      { label: "Standard (5 days)", multiplier: 1 },
      { label: "Express (3 days)", multiplier: 1.25 },
      { label: "Rush (24 hours)", multiplier: 1.6 },
    ],
    features: [
      "Weatherproof 510gsm PVC",
      "Welded hems & eyelets",
      "Full-colour print",
      "Indoor/outdoor use",
    ],
    featured: true,
    active: true,
    stockCount: 260,
  },
  {
    id: "p-06",
    slug: "custom-stickers",
    name: "Custom Die-Cut Stickers",
    category: "Stickers",
    tagline: "Stick your brand on everything — indoors or out.",
    description:
      "Durable vinyl stickers with a clean die-cut silhouette. Waterproof, scratch-resistant and perfect for packaging, products and promo giveaways.",
    basePrice: 0.35,
    unit: "sticker",
    minQty: 50,
    rating: 4.9,
    reviews: 1102,
    badge: "Trending",
    from: "#f59e0b",
    to: "#ea580c",
    icon: "sticker",
    tags: ["packaging", "custom-shape", "waterproof"],
    sizes: [
      { label: '2" × 2"', multiplier: 1 },
      { label: '3" × 3"', multiplier: 1.4 },
      { label: '4" × 4"', multiplier: 1.9 },
    ],
    stocks: [
      { label: "Gloss Vinyl", priceAdd: 0 },
      { label: "Matte Vinyl", priceAdd: 0.02 },
      { label: "Clear Vinyl", priceAdd: 0.04 },
      { label: "Holographic", priceAdd: 0.12 },
    ],
    finishes: [
      { label: "Die-cut", priceAdd: 0 },
      { label: "Kiss-cut sheet", priceAdd: -0.05 },
      { label: "Laminated", priceAdd: 0.05 },
    ],
    turnaround: [
      { label: "Standard (5 days)", multiplier: 1 },
      { label: "Express (3 days)", multiplier: 1.2 },
      { label: "Rush (24 hours)", multiplier: 1.5 },
    ],
    features: [
      "Waterproof vinyl",
      "Custom die-cut shapes",
      "Scratch resistant",
      "Indoor & outdoor",
    ],
    trending: true,
    active: true,
    stockCount: 999,
  },
  {
    id: "p-07",
    slug: "premium-t-shirts",
    name: "Premium Cotton T-Shirts",
    category: "Apparel",
    tagline: "Soft, heavyweight tees with print that lasts.",
    description:
      "100% combed organic cotton tees with a modern fit. Choose from DTG, screen print or embroidery and add your artwork in the Design Studio.",
    basePrice: 14.5,
    unit: "shirt",
    minQty: 10,
    rating: 4.8,
    reviews: 634,
    badge: "Teamwear",
    from: "#0f766e",
    to: "#0d9488",
    icon: "shirt",
    tags: ["apparel", "teamwear", "merch"],
    sizes: [
      { label: "S", multiplier: 1 },
      { label: "M", multiplier: 1 },
      { label: "L", multiplier: 1 },
      { label: "XL", multiplier: 1.08 },
      { label: "XXL", multiplier: 1.16 },
    ],
    stocks: [
      { label: "180gsm Cotton", priceAdd: 0 },
      { label: "220gsm Heavyweight", priceAdd: 2.5 },
      { label: "Poly-Cotton Blend", priceAdd: -1 },
    ],
    finishes: [
      { label: "DTG Print", priceAdd: 0 },
      { label: "Screen Print", priceAdd: 1.5 },
      { label: "Embroidery", priceAdd: 4 },
    ],
    turnaround: [
      { label: "Standard (7 days)", multiplier: 1 },
      { label: "Express (4 days)", multiplier: 1.25 },
      { label: "Rush (48 hours)", multiplier: 1.6 },
    ],
    features: [
      "100% organic cotton",
      "Multiple print methods",
      "Sizes S–XXL",
      "No minimum colour count",
    ],
    featured: true,
    active: true,
    stockCount: 540,
  },
  {
    id: "p-08",
    slug: "ceramic-mugs",
    name: "Ceramic Photo Mugs",
    category: "Mugs",
    tagline: "A daily reminder of your brand, in every sip.",
    description:
      "Dishwasher-safe 11oz ceramic mugs with a glossy sublimation print. A favourite for client gifts, staff welcome kits and merch drops.",
    basePrice: 6.2,
    unit: "mug",
    minQty: 12,
    rating: 4.7,
    reviews: 389,
    from: "#0891b2",
    to: "#0e7490",
    icon: "coffee",
    tags: ["gifts", "merch", "drinkware"],
    sizes: [
      { label: "11oz Standard", multiplier: 1 },
      { label: "15oz Large", multiplier: 1.3 },
      { label: "Enamel Camp", multiplier: 1.5 },
    ],
    stocks: [
      { label: "White Ceramic", priceAdd: 0 },
      { label: "Inside Handle Colour", priceAdd: 1.2 },
      { label: "Matte Black", priceAdd: 1.8 },
    ],
    finishes: [
      { label: "Full Wrap Print", priceAdd: 0 },
      { label: "One Side", priceAdd: -0.5 },
    ],
    turnaround: [
      { label: "Standard (7 days)", multiplier: 1 },
      { label: "Express (4 days)", multiplier: 1.25 },
      { label: "Rush (48 hours)", multiplier: 1.6 },
    ],
    features: [
      "Dishwasher safe",
      "11oz & 15oz options",
      "Vivid sublimation print",
      "Gift box available",
    ],
    active: true,
    stockCount: 310,
  },
  {
    id: "p-09",
    slug: "mailer-boxes",
    name: "Branded Mailer Boxes",
    category: "Packaging",
    tagline: "Unboxing moments that turn buyers into fans.",
    description:
      "Custom-printed corrugated mailer boxes with a sturdy E-flute build. Add inside printing for a memorable unboxing your customers will share.",
    basePrice: 1.9,
    unit: "box",
    minQty: 50,
    rating: 4.9,
    reviews: 176,
    badge: "New",
    from: "#b45309",
    to: "#d97706",
    icon: "package",
    tags: ["packaging", "unboxing", "ecommerce"],
    sizes: [
      { label: "Small (20×15×8cm)", multiplier: 1 },
      { label: "Medium (30×22×10cm)", multiplier: 1.5 },
      { label: "Large (40×30×15cm)", multiplier: 2.2 },
    ],
    stocks: [
      { label: "E-Flute Kraft", priceAdd: 0 },
      { label: "White Corrugated", priceAdd: 0.3 },
      { label: "Premium Rigid", priceAdd: 1.2 },
    ],
    finishes: [
      { label: "Outside Print", priceAdd: 0 },
      { label: "Inside + Outside", priceAdd: 0.4 },
      { label: "Spot UV", priceAdd: 0.5 },
    ],
    turnaround: [
      { label: "Standard (10 days)", multiplier: 1 },
      { label: "Express (7 days)", multiplier: 1.2 },
    ],
    features: [
      "Sturdy E-flute board",
      "Inside & outside print",
      "Self-locking design",
      "Eco-friendly options",
    ],
    active: true,
    stockCount: 190,
  },
  {
    id: "p-10",
    slug: "letterhead-sets",
    name: "Letterhead & Stationery Sets",
    category: "Stationery",
    tagline: "Complete your identity across every touchpoint.",
    description:
      "Cohesive letterheads, envelopes and compliment slips printed on premium uncoated stock. A polished foundation for everyday business communication.",
    basePrice: 0.42,
    unit: "sheet",
    minQty: 100,
    rating: 4.6,
    reviews: 142,
    from: "#475569",
    to: "#334155",
    icon: "mail",
    tags: ["branding", "stationery", "corporate"],
    sizes: [
      { label: "A4 Letterhead", multiplier: 1 },
      { label: "DL Compliment", multiplier: 0.6 },
      { label: "DL Envelope", multiplier: 0.8 },
    ],
    stocks: [
      { label: "100gsm Uncoated", priceAdd: 0 },
      { label: "120gsm Premium", priceAdd: 0.05 },
      { label: "Recycled", priceAdd: 0.02 },
    ],
    finishes: [
      { label: "Standard", priceAdd: 0 },
      { label: "Spot UV", priceAdd: 0.08 },
      { label: "Letterpress", priceAdd: 0.16 },
    ],
    turnaround: [
      { label: "Standard (5 days)", multiplier: 1 },
      { label: "Express (3 days)", multiplier: 1.2 },
    ],
    features: [
      "Matching brand sets",
      "Premium uncoated stock",
      "Bulk business pricing",
      "Free brand colour match",
    ],
    active: true,
    stockCount: 640,
  },
  {
    id: "p-11",
    slug: "rigid-signage",
    name: "Rigid Foamex Signage",
    category: "Signage",
    tagline: "Clean, sturdy signs for offices, retail and events.",
    description:
      "Lightweight yet rigid foamex boards printed edge-to-edge. Ideal for wayfinding, point-of-sale displays, exhibition panels and office branding.",
    basePrice: 22,
    unit: "sign",
    minQty: 1,
    rating: 4.7,
    reviews: 97,
    from: "#1d4ed8",
    to: "#1e40af",
    icon: "signpost",
    tags: ["signage", "retail", "office"],
    sizes: [
      { label: "A3", multiplier: 1 },
      { label: "A2", multiplier: 1.7 },
      { label: "A1", multiplier: 2.8 },
      { label: "Custom", multiplier: 3.5 },
    ],
    stocks: [
      { label: "3mm Foamex", priceAdd: 0 },
      { label: "5mm Foamex", priceAdd: 6 },
      { label: "10mm Foamex", priceAdd: 12 },
    ],
    finishes: [
      { label: "Square Cut", priceAdd: 0 },
      { label: "Rounded Corners", priceAdd: 2 },
      { label: "Drilled Holes", priceAdd: 3 },
    ],
    turnaround: [
      { label: "Standard (5 days)", multiplier: 1 },
      { label: "Express (3 days)", multiplier: 1.2 },
      { label: "Rush (24 hours)", multiplier: 1.5 },
    ],
    features: [
      "Rigid & lightweight",
      "Edge-to-edge print",
      "Indoor & short-term outdoor",
      "Custom shapes available",
    ],
    active: true,
    stockCount: 140,
  },
  {
    id: "p-12",
    slug: "branded-hoodies",
    name: "Branded Heavyweight Hoodies",
    category: "Apparel",
    tagline: "Premium merch your team will actually wear.",
    description:
      "Brushed-back fleece hoodies with a relaxed fit and double-lined hood. Embroidered or printed with your logo for premium corporate merch.",
    basePrice: 32,
    unit: "hoodie",
    minQty: 10,
    rating: 4.9,
    reviews: 208,
    from: "#4338ca",
    to: "#6d28d9",
    icon: "shirt",
    tags: ["apparel", "premium", "merch"],
    sizes: [
      { label: "S", multiplier: 1 },
      { label: "M", multiplier: 1 },
      { label: "L", multiplier: 1 },
      { label: "XL", multiplier: 1.08 },
      { label: "XXL", multiplier: 1.16 },
    ],
    stocks: [
      { label: "320gsm Fleece", priceAdd: 0 },
      { label: "400gsm Heavy", priceAdd: 4 },
      { label: "Organic Blend", priceAdd: 2.5 },
    ],
    finishes: [
      { label: "Embroidery", priceAdd: 0 },
      { label: "Screen Print", priceAdd: 2 },
      { label: "Puff Print", priceAdd: 3.5 },
    ],
    turnaround: [
      { label: "Standard (7 days)", multiplier: 1 },
      { label: "Express (4 days)", multiplier: 1.25 },
    ],
    features: [
      "Brushed-back fleece",
      "Double-lined hood",
      "Relaxed unisex fit",
      "Premium embroidery",
    ],
    featured: true,
    active: true,
    stockCount: 220,
  },
];

export const galleryItems: GalleryItem[] = [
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

export const customers: Customer[] = [
  { id: "c-01", name: "Amara Okafor", email: "amara@auroracoffee.com", company: "Aurora Coffee", orders: 14, spend: 2840, joined: "2025-03-12", status: "VIP", from: "#f97316", to: "#db2777" },
  { id: "c-02", name: "Daniel Reyes", email: "daniel@northline.co", company: "Northline", orders: 9, spend: 6210, joined: "2025-05-08", status: "VIP", from: "#4338ca", to: "#6d28d9" },
  { id: "c-03", name: "Priya Nair", email: "priya@fernandco.com", company: "Fern & Co", orders: 6, spend: 1180, joined: "2025-07-21", status: "Active", from: "#059669", to: "#0d9488" },
  { id: "c-04", name: "Liam Walsh", email: "liam@bluewave.io", company: "Bluewave", orders: 4, spend: 764, joined: "2025-09-02", status: "Active", from: "#0d9488", to: "#0369a1" },
  { id: "c-05", name: "Sofia Marino", email: "sofia@marmalade.studio", company: "Marmalade", orders: 3, spend: 690, joined: "2026-01-14", status: "Active", from: "#f59e0b", to: "#ea580c" },
  { id: "c-06", name: "Noah Bennett", email: "noah@wildworks.com", company: "Wildworks", orders: 11, spend: 4980, joined: "2025-02-19", status: "VIP", from: "#0f766e", to: "#134e4a" },
  { id: "c-07", name: "Emma Clarke", email: "emma@form.studio", company: "Form Studio", orders: 2, spend: 312, joined: "2026-02-03", status: "Active", from: "#475569", to: "#1e293b" },
  { id: "c-08", name: "Oliver Grant", email: "oliver@grantlegal.com", company: "Grant Legal", orders: 1, spend: 98, joined: "2026-03-11", status: "Inactive", from: "#1d4ed8", to: "#1e40af" },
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

export const revenueSeries = [
  { label: "Jun", value: 18200 },
  { label: "Jul", value: 21400 },
  { label: "Aug", value: 19800 },
  { label: "Sep", value: 25600 },
  { label: "Oct", value: 30100 },
  { label: "Nov", value: 34800 },
];

export const categorySplit = [
  { label: "Business Cards", value: 32, color: "#4f46e5" },
  { label: "Apparel", value: 24, color: "#7c3aed" },
  { label: "Flyers", value: 18, color: "#0ea5e9" },
  { label: "Packaging", value: 14, color: "#f59e0b" },
  { label: "Other", value: 12, color: "#94a3b8" },
];

export const adminStats = {
  revenue: 34800,
  orders: 428,
  customers: 1260,
  designs: 892,
};

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getFeaturedProducts(): Product[] {
  return products.filter((p) => p.featured);
}

export function getTrendingProducts(): Product[] {
  return products.filter((p) => p.trending);
}

export const pipelineStages: ProductionStage[] = [
  "Quote",
  "Order",
  "Artwork",
  "Proof",
  "Production",
  "Completed",
];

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

export const pricingRules: PricingRule[] = [
  { id: "PR-01", name: "Volume - 100+", scope: "All products", type: "Volume Discount", value: "4% off", minQty: 100, active: true, description: "Automatic discount applied once quantity reaches 100." },
  { id: "PR-02", name: "Volume - 500+", scope: "All products", type: "Volume Discount", value: "12% off", minQty: 500, active: true, description: "Tiered discount for mid-volume production runs." },
  { id: "PR-03", name: "Volume - 1,000+", scope: "All products", type: "Volume Discount", value: "18% off", minQty: 1000, active: true, description: "Best-rate tier for large production runs." },
  { id: "PR-04", name: "Rush turnaround", scope: "All products", type: "Surcharge", value: "+50%", minQty: 1, active: true, description: "Applied to 24-hour rush production." },
  { id: "PR-05", name: "Apparel minimum", scope: "Apparel", type: "Fixed Price", value: "$14.50 / item", minQty: 10, active: true, description: "Minimum order value enforced for apparel lines." },
  { id: "PR-06", name: "Spring promo", scope: "Flyers & Brochures", type: "Promo", value: "15% off", minQty: 250, active: false, description: "Seasonal campaign - currently disabled." },
];

export const productOptionGroups: ProductOptionGroup[] = [
  { id: "OG-01", name: "Size", type: "Size", appliesTo: "Business Cards", required: true, values: ['3.5" - 2"', '2.5" - 2.5"', '3.7" - 1.6"'] },
  { id: "OG-02", name: "Paper Stock", type: "Material", appliesTo: "Business Cards", required: true, values: ["350gsm Silk", "400gsm Soft Touch", "Recycled Kraft"] },
  { id: "OG-03", name: "Finish", type: "Finish", appliesTo: "All products", required: false, values: ["Matte", "Gloss", "Spot UV", "Foil Stamped"] },
  { id: "OG-04", name: "Flyer Size", type: "Size", appliesTo: "Flyers", required: true, values: ["A6", "A5", "A4", "DL"] },
  { id: "OG-05", name: "Orientation", type: "Orientation", appliesTo: "Posters & Signage", required: true, values: ["Portrait", "Landscape", "Square"] },
  { id: "OG-06", name: "Apparel Size", type: "Size", appliesTo: "Apparel", required: true, values: ["S", "M", "L", "XL", "XXL"] },
  { id: "OG-07", name: "Turnaround", type: "Turnaround", appliesTo: "All products", required: true, values: ["Standard (5 days)", "Express (3 days)", "Rush (24 hours)"] },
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
  { label: "Gross revenue", value: "$34,800", change: "+15.6%", positive: true },
  { label: "Orders shipped", value: "428", change: "+9.2%", positive: true },
  { label: "Avg. order value", value: "$81.31", change: "+4.4%", positive: true },
  { label: "Refund rate", value: "1.8%", change: "-0.3%", positive: true },
];

export function getProofsForCustomer(name: string): Proof[] {
  return proofs.filter((proof) => proof.customer === name);
}

export function getInvoicesForCustomer(): Invoice[] {
  return invoices;
}

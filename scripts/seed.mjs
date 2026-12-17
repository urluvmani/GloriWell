// Seeds demo products + default settings. Run: npm run seed   (safe to run again — it only adds missing products)
import mongoose from "mongoose";
await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB || undefined });
const loose = (name, coll) => mongoose.model(name, new mongoose.Schema({}, { strict: false, timestamps: true }), coll);
const Product = loose("Product", "products");
const Settings = loose("Settings", "settings");

const tryOn = { scale: 1, x: 0, y: 0 };
const m3 = { status: "none", provider: "", taskId: "", url: "", progress: 0, error: "" };
const base = (o) => ({ status: "active", featured: false, tags: [], variants: [], stock: 25, tryOn, model3d: m3, compareAtPrice: undefined, ...o });

const products = [
  base({
    title: "Celeste Starlight Ring", slug: "celeste-starlight-ring", collectionSlug: "rings", price: 2450, compareAtPrice: 3200, featured: true,
    material: "925 sterling silver, rhodium plated · AAA cubic zirconia · open adjustable band",
    description: "A little constellation for your hand. Round lavender stones gather on one side of an open band, with a crescent tip and a single bright crystal trailing like a shooting star. Adjustable, so it fits most fingers.",
    images: ["/demo/ring-purple.webp", "/demo/rings-trio.webp"],
    tryOnImage: "/hero/ring-purple.png",
    tags: ["ring", "lavender", "adjustable", "silver"],
    variants: [
      { name: "Lavender", color: "#b9a3e6", image: "/demo/ring-purple.webp", tryOnImage: "/hero/ring-purple.png", wornImage: "/demo/celeste-worn-lavender.webp", stock: 20 },
      { name: "Onyx", color: "#1d1d1f", image: "/demo/ring-black.webp", tryOnImage: "/hero/ring-black.png", stock: 15 },
      { name: "Champagne", color: "#e8c39a", image: "/demo/ring-champagne.webp", tryOnImage: "/hero/ring-champagne.png", stock: 12 },
    ].map((v) => ({ ...v, _id: new mongoose.Types.ObjectId() })),
  }),
  base({ title: "Lilac Kite Pendant", slug: "lilac-kite-pendant", collectionSlug: "necklaces", price: 3250, compareAtPrice: 3900, featured: true, material: "18k gold plated chain", description: "A kite-cut lilac stone on a fine gold chain with two tiny crystals beside it.", images: ["/demo/necklace-lilac-1.webp", "/demo/necklace-lilac-2.webp"], tryOnImage: "/demo/necklace-lilac-tryon.png", tags: ["necklace", "pendant"] }),
  base({ title: "Pearl Emerald Drop Necklace", slug: "pearl-emerald-drop-necklace", collectionSlug: "necklaces", price: 4950, featured: true, material: "Freshwater-look pearls, gold plated", description: "Graduated pearls with an emerald-green drop at the centre.", images: ["/demo/necklace-pearl-1.webp", "/demo/necklace-pearl-2.webp"], tryOnImage: "/demo/necklace-pearl-tryon.png", tags: ["necklace", "pearl"] }),
  base({ title: "Lavender Teardrop Earrings", slug: "lavender-teardrop-earrings", collectionSlug: "earrings", price: 2150, featured: true, material: "Gold plated brass · crystal", description: "Long teardrops in soft lavender, light enough for a whole evening.", images: ["/demo/earring-drop-1.webp", "/demo/earring-drop-2.webp"], tryOnImage: "/demo/earring-drop-tryon.png", tags: ["earrings", "drop"] }),
  base({ title: "Golden Pearl Hoops", slug: "golden-pearl-hoops", collectionSlug: "earrings", price: 1850, material: "Gold plated", description: "Classic hoops with a pearl at the bottom.", images: ["/demo/earring-hoop-1.webp", "/demo/earring-hoop-2.webp"], tryOnImage: "/demo/earring-hoop-tryon.png", tags: ["earrings", "hoops"] }),
  base({ title: "Crystal Blossom Tops", slug: "crystal-blossom-tops", collectionSlug: "tops", price: 1250, compareAtPrice: 1600, featured: true, material: "Silver plated · crystal", description: "Six clear crystals around a lilac centre. Everyday studs that still catch the light.", images: ["/demo/tops-flower-1.webp", "/demo/tops-flower-2.webp"], tryOnImage: "/demo/tops-flower-tryon.png", tags: ["tops", "studs"] }),
  base({ title: "Solitaire Glow Tops", slug: "solitaire-glow-tops", collectionSlug: "tops", price: 1450, material: "Gold plated · cubic zirconia", description: "One round stone in a four-prong gold setting.", images: ["/demo/tops-solitaire-1.webp", "/demo/tops-solitaire-2.webp"], tryOnImage: "/demo/tops-solitaire-tryon.png", tags: ["tops", "solitaire"] }),
  base({ title: "Starlit Tennis Bracelet", slug: "starlit-tennis-bracelet", collectionSlug: "bracelets", price: 3450, featured: true, material: "Silver plated · crystal", description: "A full row of crystals with lilac accents.", images: ["/demo/bracelet-tennis-1.webp", "/demo/bracelet-tennis-2.webp"], tryOnImage: "/demo/bracelet-tennis-tryon.png", tags: ["bracelet", "tennis"] }),
  base({ title: "Emerald Kada Bangle", slug: "emerald-kada-bangle", collectionSlug: "bracelets", price: 2750, material: "Gold plated", description: "A smooth gold bangle with one emerald-green stone.", images: ["/demo/bracelet-bangle-1.webp", "/demo/bracelet-bangle-2.webp"], tryOnImage: "/demo/bracelet-bangle-tryon.png", tags: ["bracelet", "bangle", "kada"] }),
];

let added = 0;
for (const p of products) {
  if (await Product.exists({ slug: p.slug })) continue;
  await Product.create(p); added++;
}
if (!(await Settings.exists({ key: "main" }))) {
  await Settings.create({
    key: "main", storeName: "GloriWell", whatsapp: "", instagram: "", facebook: "",
    shippingFee: 250, freeShippingOver: 5000, announcement: "Free delivery all over Pakistan on orders above Rs 5,000",
    metaPixelId: "", metaCapiToken: "", metaTestEventCode: "",
    payments: {
      cod: { enabled: true, note: "Pay in cash when your parcel arrives." },
      easypaisa: { enabled: true, accountTitle: "GloriWell", accountNumber: "03XX-XXXXXXX" },
      jazzcash: { enabled: true, accountTitle: "GloriWell", accountNumber: "03XX-XXXXXXX" },
      bank: { enabled: true, bankName: "Meezan Bank", accountTitle: "GloriWell", accountNumber: "XXXXXXXXXXXX", iban: "PK00MEZN0000000000000000" },
    },
  });
}
console.log(`Seed done — ${added} products added.`);
await mongoose.disconnect();

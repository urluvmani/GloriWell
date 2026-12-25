import mongoose, { Schema, models, model, type InferSchemaType } from "mongoose";

const VariantSchema = new Schema(
  {
    name: { type: String, required: true }, // e.g. "Lavender", "Onyx"
    color: { type: String, default: "#c0b4dc" }, // swatch
    image: { type: String, default: "" },
    tryOnImage: { type: String, default: "" }, // (old dummy try-on, no longer shown)
    wornImage: { type: String, default: "" },  // photo of this colour being worn, shown on "Try on"
    price: { type: Number }, // optional override
    stock: { type: Number, default: 10 },
  },
  { _id: true }
);

const ProductSchema = new Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, default: "" },
    collectionSlug: { type: String, required: true, index: true },
    price: { type: Number, required: true },
    compareAtPrice: { type: Number },
    images: { type: [String], default: [] },
    tryOnImage: { type: String, default: "" },
    // "Try on": photos of the piece being worn (hand / neck / ears), uploaded by the admin
    wornImages: { type: [String], default: [] },
    tryOn: {
      scale: { type: Number, default: 1 },
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
    },
    variants: { type: [VariantSchema], default: [] },
    stock: { type: Number, default: 10 },
    material: { type: String, default: "" },
    tags: { type: [String], default: [] },
    featured: { type: Boolean, default: false },
    status: { type: String, enum: ["active", "draft"], default: "active", index: true },
    // 360° spin: frames extracted from a turntable video (admin > product > 360° video)
    spin: {
      frames: { type: [String], default: [] },
      width: { type: Number, default: 0 },
      height: { type: Number, default: 0 },
    },
    model3d: {
      status: { type: String, enum: ["none", "processing", "ready", "failed"], default: "none" },
      provider: { type: String, default: "" },
      taskId: { type: String, default: "" },
      url: { type: String, default: "" },
      progress: { type: Number, default: 0 },
      error: { type: String, default: "" },
    },
  },
  { timestamps: true }
);
ProductSchema.index({ title: "text", description: "text", tags: "text" });

const OrderItemSchema = new Schema(
  {
    productId: String,
    slug: String,
    title: String,
    variant: String,
    image: String,
    price: Number,
    qty: Number,
  },
  { _id: false }
);

const OrderSchema = new Schema(
  {
    number: { type: String, required: true, unique: true, index: true },
    accessKey: { type: String, index: true },
    customer: {
      name: String,
      phone: String,
      email: String,
      address: String,
      city: String,
      notes: String,
    },
    items: [OrderItemSchema],
    subtotal: Number,
    discount: { type: Number, default: 0 },
    discountCode: { type: String, default: "" },
    shipping: Number,
    total: Number,
    paymentMethod: { type: String, required: true }, // cod | easypaisa | jazzcash | bank
    paymentProof: { type: String, default: "" },
    paymentRef: { type: String, default: "" },
    status: { type: String, default: "pending", index: true },
    source: {
      fbclid: String,
      utm_source: String,
      utm_medium: String,
      utm_campaign: String,
      utm_content: String,
      fromAd: { type: Boolean, default: false },
    },
    visitorId: String,
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    timeline: [{ status: String, note: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

const SettingsSchema = new Schema(
  {
    key: { type: String, default: "main", unique: true },
    storeName: { type: String, default: "GloriWell" },
    whatsapp: { type: String, default: "" },
    instagram: { type: String, default: "" },
    facebook: { type: String, default: "" },
    shippingFee: { type: Number, default: 250 },
    freeShippingOver: { type: Number, default: 5000 },
    announcement: { type: String, default: "Free delivery all over Pakistan on orders above Rs 5,000" },
    // hero: frames from a "ring on hand" video, played by scrolling
    heroFrames: { type: [String], default: [] },
    heroWidth: { type: Number, default: 0 },
    heroHeight: { type: Number, default: 0 },
    metaPixelId: { type: String, default: "" },
    metaCapiToken: { type: String, default: "" },
    metaTestEventCode: { type: String, default: "" },
    // Cloudinary (image hosting). Can also come from .env (CLOUDINARY_*), which wins. Secret never goes to the browser.
    cloudinary: {
      cloudName: { type: String, default: "" },
      apiKey: { type: String, default: "" },
      apiSecret: { type: String, default: "" },
    },
    payments: {
      cod: { enabled: { type: Boolean, default: true }, note: { type: String, default: "Pay in cash when your parcel arrives." } },
      easypaisa: {
        enabled: { type: Boolean, default: true },
        accountTitle: { type: String, default: "" },
        accountNumber: { type: String, default: "" },
      },
      jazzcash: {
        enabled: { type: Boolean, default: true },
        accountTitle: { type: String, default: "" },
        accountNumber: { type: String, default: "" },
      },
      bank: {
        enabled: { type: Boolean, default: true },
        bankName: { type: String, default: "" },
        accountTitle: { type: String, default: "" },
        accountNumber: { type: String, default: "" },
        iban: { type: String, default: "" },
      },
    },
  },
  { timestamps: true }
);

// Shop collections (Necklaces, Rings…). Managed in Admin → Collections.
const CollectionSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    tagline: { type: String, default: "" },
    image: { type: String, default: "" }, // cover photo (home page carousel); empty = first product photo
    tryOn: { type: String, enum: ["neck", "ears", "wrist", "finger"], default: "finger" }, // where it is worn
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const DiscountSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ["percent", "fixed"], default: "percent" },
    value: { type: Number, required: true },
    minOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    uses: { type: Number, default: 0 },
    maxUses: { type: Number, default: 0 },
    expiresAt: Date,
  },
  { timestamps: true }
);

// Visitor actions (page views, add to cart, etc.) — used for the "Ad visitors" activity screen.
const EventSchema = new Schema(
  {
    visitorId: { type: String, index: true },
    name: String, // PageView, ViewContent, AddToCart, InitiateCheckout, Purchase, Search, TryOn
    path: String,
    data: Schema.Types.Mixed,
    fromAd: { type: Boolean, default: false, index: true },
    source: Schema.Types.Mixed,
    device: String,
  },
  { timestamps: true }
);
EventSchema.index({ createdAt: -1 });

// Customer reviews on product pages. Anyone can post one (no account needed); it shows once an admin approves it.
const ReviewSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true },
    approved: { type: Boolean, default: false },
    // keyed hash of the sender's IP, only for the spam limit; never sent to the browser
    ipHash: { type: String, default: "", select: false },
  },
  { timestamps: true }
);
ReviewSchema.index({ productId: 1, approved: 1, _id: -1 });
ReviewSchema.index({ approved: 1, _id: -1 });
ReviewSchema.index({ ipHash: 1, createdAt: -1 });

export type ProductDoc = InferSchemaType<typeof ProductSchema> & { _id: mongoose.Types.ObjectId };
export type OrderDoc = InferSchemaType<typeof OrderSchema> & { _id: mongoose.Types.ObjectId };
export type SettingsDoc = InferSchemaType<typeof SettingsSchema>;

// Store accounts. role "admin" opens the admin panel; everyone else is a customer.
const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: "" },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["customer", "admin"], default: "customer", index: true },
    blocked: { type: Boolean, default: false },
    address: { type: String, default: "" },
    city: { type: String, default: "" },
    lastLoginAt: Date,
    // "forgot password": only a hash of the emailed token is stored
    resetTokenHash: { type: String, index: true, sparse: true },
    resetTokenExpires: Date,
  },
  { timestamps: true }
);

// In dev, hot reload keeps old compiled models around; rebuild them so schema changes apply without a restart.
function m(name: string, schema: mongoose.Schema) {
  if (process.env.NODE_ENV !== "production" && models[name]) mongoose.deleteModel(name);
  return models[name] || model(name, schema);
}
export const Product = m("Product", ProductSchema);
export const Order = m("Order", OrderSchema);
export const Settings = m("Settings", SettingsSchema);
export const Discount = m("Discount", DiscountSchema);
export const Collection = m("Collection", CollectionSchema);
export const Event = m("Event", EventSchema);
export const User = m("User", UserSchema);
export const Review = m("Review", ReviewSchema);

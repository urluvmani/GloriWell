// Starting collections. The live list is in the database (Admin → Collections); these are only
// written there the first time, when it is empty. tryOn = where the piece is worn.
export type TryOnKind = "neck" | "ears" | "wrist" | "finger";

export const COLLECTIONS = [
  { slug: "necklaces", name: "Necklaces", tagline: "Grace that rests close to the heart", tryOn: "neck" as TryOnKind },
  { slug: "earrings", name: "Earrings", tagline: "Light that dances with every turn", tryOn: "ears" as TryOnKind },
  { slug: "tops", name: "Tops", tagline: "Everyday studs, quietly brilliant", tryOn: "ears" as TryOnKind },
  { slug: "bracelets", name: "Bracelets", tagline: "A whisper of shine on the wrist", tryOn: "wrist" as TryOnKind },
  { slug: "rings", name: "Rings", tagline: "Stories you wear on your hands", tryOn: "finger" as TryOnKind },
] as const;

export const TRYON_LABEL: Record<TryOnKind, string> = { finger: "Hand / finger", neck: "Neck", ears: "Ears", wrist: "Wrist" };

/** A collection as the store and admin use it. */
export type Col = { _id: string; slug: string; name: string; tagline: string; image: string; tryOn: TryOnKind; order: number; visible: boolean };

export const formatPKR = (n: number) => "Rs " + Math.round(n).toLocaleString("en-PK");

export const ORDER_STATUSES = ["pending", "payment_review", "confirmed", "shipped", "delivered", "cancelled"] as const;
export const STATUS_LABEL: Record<string, string> = {
  pending: "Awaiting payment",
  payment_review: "Payment under review",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

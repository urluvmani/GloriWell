import { dbConnect } from "./db";
import { Discount, Product } from "./models";
import { getSettingsDoc } from "./settings";

export type CartLine = { productId: string; variant?: string; qty: number };

/** Server-side price calculation — never trust prices sent from the browser. */
export async function priceCart(lines: CartLine[], code?: string) {
  await dbConnect();
  const s = await getSettingsDoc();
  const ids = [...new Set(lines.map((l) => l.productId))].filter((id) => /^[a-f0-9]{24}$/.test(id));
  const products: any[] = await Product.find({ _id: { $in: ids }, status: "active" }).lean();
  const items = [] as { productId: string; slug: string; title: string; variant: string; image: string; price: number; qty: number; stock: number }[];
  for (const l of lines) {
    const p = products.find((x) => String(x._id) === l.productId);
    if (!p) continue;
    const v = l.variant ? p.variants?.find((x: any) => x.name === l.variant) : undefined;
    const qty = Math.max(1, Math.min(20, Math.floor(Number(l.qty) || 1)));
    items.push({
      productId: String(p._id), slug: p.slug, title: p.title, variant: v?.name || "",
      image: v?.image || p.images?.[0] || "", price: v?.price || p.price, qty, stock: v ? v.stock : p.stock,
    });
  }
  const subtotal = items.reduce((a, b) => a + b.price * b.qty, 0);
  let discount = 0, discountCode = "", discountError = "";
  if (code) {
    const d: any = await Discount.findOne({ code: code.trim().toUpperCase(), active: true }).lean();
    if (!d) discountError = "Invalid code";
    else if (d.expiresAt && new Date(d.expiresAt) < new Date()) discountError = "This code has expired";
    else if (d.maxUses && d.uses >= d.maxUses) discountError = "This code has been fully used";
    else if (subtotal < (d.minOrder || 0)) discountError = `Minimum order Rs ${d.minOrder}`;
    else {
      discount = d.type === "percent" ? Math.round((subtotal * d.value) / 100) : Math.min(subtotal, d.value);
      discountCode = d.code;
    }
  }
  const after = subtotal - discount;
  const shipping = items.length === 0 ? 0 : s.freeShippingOver && after >= s.freeShippingOver ? 0 : s.shippingFee || 0;
  return { items, subtotal, discount, discountCode, discountError, shipping, total: after + shipping, settings: s };
}

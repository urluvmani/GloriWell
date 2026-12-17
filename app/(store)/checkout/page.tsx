import { getSettings } from "@/lib/settings";
import Checkout from "@/components/store/Checkout";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const s = await getSettings();
  return <Checkout payments={s.payments} />;
}

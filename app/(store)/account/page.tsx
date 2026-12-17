import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { Order, User } from "@/lib/models";
import { formatPKR, STATUS_LABEL } from "@/lib/catalog";
import AccountForm from "@/components/store/AccountForm";

export const metadata = { title: "My account", robots: { index: false } };

export default async function AccountPage() {
  const s = await getSession();
  if (!s) redirect("/login?next=/account");
  if (s.role === "admin") redirect("/admin");
  await dbConnect();
  const u = await User.findById(s.uid).select("name email phone address city").lean<{ name: string; email: string; phone: string; address: string; city: string }>();
  if (!u) redirect("/login");
  const orders = await Order.find({ $or: [{ userId: s.uid }, { "customer.email": u.email }] })
    .sort({ createdAt: -1 }).limit(50).select("number accessKey total status createdAt items").lean<any[]>();

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:py-16">
      <p className="eyebrow mb-2">My account</p>
      <h1 className="font-display text-5xl mb-10">Hi, {u.name.split(" ")[0]}</h1>
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-8">
        <section>
          <h2 className="font-semibold mb-4">My orders</h2>
          {!orders.length ? (
            <div className="card p-8 text-center">
              <p className="text-muted mb-4">No orders yet.</p>
              <Link href="/collections/rings" className="btn btn-dark">Start shopping</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <Link key={o.number} href={`/order/${o.number}?k=${o.accessKey}`} className="card p-4 flex items-center gap-4 hover:shadow-md transition-shadow">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {o.items?.[0]?.image && <img src={o.items[0].image} alt="" className="w-14 h-14 rounded-xl object-cover bg-cream-2" />}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">#{o.number}</p>
                    <p className="text-xs text-muted">{new Date(o.createdAt).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })} · {o.items?.length || 0} item{o.items?.length === 1 ? "" : "s"}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-sm">{formatPKR(o.total)}</p>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-cream-2">{STATUS_LABEL[o.status] || o.status}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
        <AccountForm user={{ name: u.name, email: u.email, phone: u.phone || "", address: u.address || "", city: u.city || "" }} />
      </div>
    </div>
  );
}

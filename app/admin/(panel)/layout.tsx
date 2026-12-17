import { redirect } from "next/navigation";
import { getSession, isAdmin } from "@/lib/auth";
import AdminNav from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) {
    // not signed in → normal login page; signed in as a customer → just the store (the admin area stays invisible)
    redirect((await getSession()) ? "/" : "/login?next=/admin");
  }
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[230px_1fr] bg-[#f8f5f0]">
      <AdminNav />
      <div className="p-4 sm:p-8 pb-24 lg:pb-8 min-w-0">{children}</div>
    </div>
  );
}

import ResetForm from "@/components/store/ResetForm";
export const metadata = { title: "Reset password", robots: { index: false } };
export default async function ResetPassword({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <ResetForm token={token || ""} />;
}

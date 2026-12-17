import { notFound } from "next/navigation";
import { dbConnect } from "@/lib/db";
import { Product } from "@/lib/models";
import { plain } from "@/lib/serialize";
import ProductForm from "@/components/admin/ProductForm";
import { ai3dEnabled } from "@/lib/ai3d";
import { getCollections } from "@/lib/collections";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  await dbConnect();
  const [p, cols] = await Promise.all([Product.findById(id).lean(), getCollections(true)]);
  if (!p) notFound();
  return <ProductForm initial={plain(p)} ai3d={ai3dEnabled()} collections={cols} />;
}

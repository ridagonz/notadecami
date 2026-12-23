import { notFound } from "next/navigation";
import { Article } from "@/components/Article";
import { requireStaff } from "@/lib/auth";
import { dateTime, statusLabel } from "@/lib/posts";
import type { FullPost } from "@/lib/public-data";
import { userClient } from "@/lib/supabase/server";
export const metadata = { title: "Vista previa", robots: { index: false, follow: false } };

/** La misma página que verá el público, con los permisos de quien edita. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data: p } = await (await userClient()).from("posts").select("*, categories!inner (name, slug)").eq("id", id).maybeSingle<FullPost>();
  if (!p) notFound();
  return <><p className="demo">Vista previa. {statusLabel(p)}{p.published_at && `, ${dateTime(p.published_at)}`}. Solo la ve el equipo.</p><Article post={p} related={[]} /></>;
}

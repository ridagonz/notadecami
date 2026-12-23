import { Categories } from "@/components/admin/Categories";
import { requireStaff } from "@/lib/auth";
import type { Category } from "@/lib/posts";
import { userClient } from "@/lib/supabase/server";
export const metadata = { title: "Categorías" };
export default async function Page() {
  await requireStaff("editor");
  const { data } = await (await userClient()).from("categories").select("*, posts (count)").order("position").returns<(Category & { posts: { count: number }[] })[]>();
  return <><h1>Categorías</h1><p>El orden de esta lista es el orden del menú.</p><Categories list={(data ?? []).map((c) => ({ ...c, total: c.posts[0]?.count ?? 0 }))} /></>;
}

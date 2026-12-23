import { PostEditor } from "@/components/admin/PostEditor";
import { requireStaff } from "@/lib/auth";
import type { Category } from "@/lib/posts";
import { userClient } from "@/lib/supabase/server";
export const metadata = { title: "Crear noticia" };
export default async function Page() {
  const staff = await requireStaff();
  const { data } = await (await userClient()).from("categories").select("*").order("position").returns<Category[]>();
  return <><h1>Crear noticia</h1><PostEditor categories={data ?? []} isEditor={staff.isEditor} /></>;
}

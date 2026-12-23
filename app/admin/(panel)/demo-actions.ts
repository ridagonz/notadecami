"use server";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { DEMO, DEMO_BODY } from "@/lib/demo";
import { userClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/texto";
import type { Answer } from "@/app/admin/auth-actions";

export async function demoAction(_: Answer, form: FormData): Promise<Answer> {
  await requireStaff("admin");
  const db = await userClient();
  if (form.get("intent") === "delete") {
    const { data, error } = await db.rpc("delete_demo");
    if (error) { console.error("demo", error); return { error: "No se pudo eliminar. Intenta de nuevo." }; }
    revalidatePath("/", "layout");
    return { ok: `Se eliminaron ${data} publicaciones de demostración.` };
  }
  const { data: categories } = await db.from("categories").select("id, name");
  const rows = DEMO.flatMap((d, i) => {
    const category = categories?.find((c) => c.name === d.category);
    return category ? [{ title: d.title, slug: `${slugify(d.title)}-demo`, dek: d.dek, body_html: DEMO_BODY, category_id: category.id, demo_scene: d.scene, status: "published", published_at: new Date(Date.now() - (i * 67 + 12) * 60_000).toISOString(),
      tags: ["demostración"], department: d.department ?? "", city: d.city ?? "", is_featured: d.featured ?? false, is_breaking: d.breaking ?? false, cami_quote: d.quote ?? "" }] : [];
  });
  const { error } = await db.from("posts").insert(rows);
  if (error) { console.error("demo", error); return { error: error.code === "23505" ? "El contenido de demostración ya está cargado." : "No se pudo cargar. Intenta de nuevo." }; }
  revalidatePath("/", "layout");
  return { ok: `Se cargaron ${rows.length} publicaciones de demostración.` };
}

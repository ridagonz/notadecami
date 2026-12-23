"use server";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { userClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/texto";
import { RESERVED } from "@/lib/brand";
import type { Answer } from "@/app/admin/auth-actions";

export async function categoryAction(_: Answer, form: FormData): Promise<Answer> {
  await requireStaff("editor");
  const db = await userClient();
  const id = String(form.get("id") ?? ""), intent = String(form.get("intent"));
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  const finish = (error: { code?: string; message: string } | null, ok: string): Answer => {
    if (error) { console.error("categoría", error); return { error: error.code === "23505" ? "Ya existe una categoría con ese nombre o dirección." : error.code === "23514" ? "Ese nombre no se puede usar como dirección. Prueba con otro." : error.code === "P0001" ? error.message : "No se pudo guardar el cambio." }; }
    revalidatePath("/", "layout");
    return { ok };
  };
  if (intent === "create" || intent === "rename") {
    if (name.length < 2) return { error: "Escribe un nombre de al menos 2 letras." };
    if (RESERVED.includes(slugify(String((intent === "rename" && form.get("slug")) || name)))) return { error: "Esa dirección la usa una página del sitio. Prueba con otra." };
    if (intent === "rename") return finish((await db.from("categories").update({ name, slug: slugify(String(form.get("slug") || name)) }).eq("id", id)).error, "Categoría actualizada.");
    const { data } = await db.from("categories").select("position").order("position", { ascending: false }).limit(1);
    return finish((await db.from("categories").insert({ name, slug: slugify(name), position: (data?.[0]?.position ?? 0) + 1 })).error, "Categoría creada.");
  }
  if (intent === "up" || intent === "down") {
    const { data } = await db.from("categories").select("id").order("position");
    const ids = data!.map((c) => c.id as string), i = ids.indexOf(id), j = intent === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ids.length) return {};
    [ids[i], ids[j]] = [ids[j], ids[i]];
    return finish((await db.rpc("reorder_categories", { ids })).error, "Orden actualizado.");
  }
  if (intent === "delete") {
    const move_to = String(form.get("move_to") ?? "");
    if (!move_to) return { error: "Elige a qué categoría pasan sus noticias." };
    return finish((await db.rpc("delete_category", { target: id, move_to })).error, "Categoría eliminada. Sus noticias se movieron.");
  }
  return {};
}

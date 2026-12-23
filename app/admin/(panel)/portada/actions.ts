"use server";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { readBlocks } from "@/lib/home";
import { userClient } from "@/lib/supabase/server";
import type { Answer } from "@/app/admin/auth-actions";

const UUID = /^[0-9a-f-]{36}$/;

export async function saveCarousel(ids: string[]): Promise<Answer> {
  await requireStaff("editor");
  if (!Array.isArray(ids) || ids.length > 5 || new Set(ids).size !== ids.length || !ids.every((id) => typeof id === "string" && UUID.test(id))) return { error: "Elige hasta cinco noticias diferentes." };
  const { error } = await (await userClient()).rpc("set_carousel", { ids });
  if (error) { console.error("carrusel", error); return { error: "No se pudo guardar el carrusel. Intenta de nuevo." }; }
  revalidatePath("/", "layout");
  return { ok: ids.length ? "Carrusel guardado." : "Carrusel guardado. Mostrará las cinco noticias más recientes." };
}

export async function saveBlocks(raw: unknown, noteCategory: string): Promise<Answer> {
  await requireStaff("editor");
  const db = await userClient();
  const { data: categories } = await db.from("categories").select("id, name, slug").order("position");
  if (!Array.isArray(raw) || !raw.length || !categories) return { error: "No se pudo leer la distribución. Recarga la página." };
  const home_blocks = readBlocks(raw, categories).map(({ id, size, active, look }) => ({ id, size, active, look }));
  const { data, error } = await db.from("site_settings").update({ home_blocks, note_category: categories.find((c) => c.slug === noteCategory)?.id ?? null }).eq("id", true).select("id");
  if (error || !data?.length) { console.error("portada", error); return { error: "No se pudo guardar la portada. Intenta de nuevo." }; }
  revalidatePath("/", "layout");
  return { ok: "Portada guardada." };
}

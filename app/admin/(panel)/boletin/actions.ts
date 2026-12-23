"use server";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { userClient } from "@/lib/supabase/server";
import type { Answer } from "@/app/admin/auth-actions";

export async function newsletterAction(_: Answer, form: FormData): Promise<Answer> {
  await requireStaff("admin");
  const db = await userClient();
  if (form.get("intent") === "delete") {
    const { data, error } = await db.from("subscribers").delete().eq("id", String(form.get("id"))).select("id");
    if (error || !data?.length) return { error: "No se pudo eliminar. Recarga la página." };
    revalidatePath("/admin/boletin");
    return { ok: "Suscripción eliminada de esta base. Elimínala también en la herramienta que envía los correos." };
  }
  const newsletter_active = form.get("intent") === "on";
  const { data, error } = await db.from("site_settings").update({ newsletter_active }).eq("id", true).select("id");
  if (error || !data?.length) { if (error?.code !== "P0001") console.error("boletín", error); return { error: error?.code === "P0001" ? `${error.message}.` : "No se pudo guardar el cambio." }; }
  revalidatePath("/", "layout");
  return { ok: newsletter_active ? "El formulario ya se ve en la portada y en las noticias." : "El formulario dejó de verse en el sitio." };
}

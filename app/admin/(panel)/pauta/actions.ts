"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { PLACEMENTS } from "@/lib/pauta";
import { userClient } from "@/lib/supabase/server";
import { bogotaToIso } from "@/lib/texto";
import type { Answer } from "@/app/admin/auth-actions";

const IMAGE = /^[0-9a-f-]{36}\/[\w-]+\.(jpg|png|webp|avif)$/;

export async function saveAd(_: Answer, form: FormData): Promise<Answer> {
  await requireStaff("admin");
  const text = (key: string, max = 300) => String(form.get(key) ?? "").trim().slice(0, max);
  const size = (key: string) => { const n = Number(form.get(key)); return Number.isInteger(n) && n > 0 && n <= 6000 ? n : null; };
  const id = text("id"), placement = text("placement");
  if (text("advertiser").length < 2) return { error: "Escribe el nombre del anunciante." };
  if (!Object.hasOwn(PLACEMENTS, placement)) return { error: "Elige un espacio." };
  let link: string;
  try { const url = new URL(text("link", 1000)); if (url.protocol !== "https:") throw 0; link = url.href; } catch { return { error: "El enlace debe empezar por https://" }; }
  if (text("alt").length < 3) return { error: "Describe la pieza para quienes no pueden verla." };
  const image_path = text("image_path"), width = size("image_width"), height = size("image_height");
  if (!IMAGE.test(image_path) || !width || !height) return { error: "Sube la imagen de la pieza." };
  const mobile = text("mobile_path"), mw = size("mobile_width"), mh = size("mobile_height");
  if (mobile && (!IMAGE.test(mobile) || !mw || !mh)) return { error: "La imagen para celular no es válida. Súbela de nuevo." };
  const starts_at = text("starts_at") ? bogotaToIso(text("starts_at")) : new Date().toISOString(), ends_at = bogotaToIso(text("ends_at"));
  if (!starts_at || !ends_at) return { error: "Indica cuándo termina la campaña." };
  if (ends_at <= starts_at) return { error: "La campaña debe terminar después de empezar." };
  const row = { advertiser: text("advertiser", 120), placement, link, alt: text("alt"), image_path, width, height, starts_at, ends_at,
    mobile_path: mobile || null, mobile_width: mobile ? mw : null, mobile_height: mobile ? mh : null };
  const db = await userClient();
  const { data, error } = id ? await db.from("ads").update(row).eq("id", id).select("id") : await db.from("ads").insert(row).select("id");
  if (error || !data?.length) { console.error("pauta", error); return { error: "No se pudo guardar la campaña. Intenta de nuevo." }; }
  revalidatePath("/", "layout");
  redirect("/admin/pauta?aviso=guardada");
}

export async function changeAd(form: FormData) {
  await requireStaff("admin");
  const db = await userClient(), id = String(form.get("id")), intent = form.get("intent");
  const { error } = intent === "delete" ? await db.from("ads").delete().eq("id", id) : await db.from("ads").update({ active: intent === "resume" }).eq("id", id);
  if (error) throw new Error("No se pudo cambiar la campaña");
  revalidatePath("/", "layout");
  redirect(`/admin/pauta?aviso=${intent === "delete" ? "eliminada" : intent === "resume" ? "reanudada" : "pausada"}`);
}

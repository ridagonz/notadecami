"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { mediaUrl } from "@/lib/env";
import { CONTENT_FIELDS, type Status } from "@/lib/posts";
import { cleanBody, isEmptyBody } from "@/lib/sanitize";
import { userClient } from "@/lib/supabase/server";
import { bogotaToIso, parseSources, slugify, videoLink } from "@/lib/texto";

export type SaveResult = { error?: string; ok?: string; updatedAt?: string; slug?: string; publishedAt?: string | null };
const NEXT: Record<string, Status> = { draft: "draft", review: "review", publish: "published", archive: "archived" };

export async function savePost(form: FormData): Promise<SaveResult> {
  const staff = await requireStaff();
  const text = (key: string, max = 400) => String(form.get(key) ?? "").trim().slice(0, max);
  const id = text("id"), intent = text("intent");
  const db = await userClient();
  const { data: current } = id ? await db.from("posts").select("status, slug, published_at").eq("id", id).maybeSingle() : { data: null };
  if (id && !current) return { error: "La noticia ya no existe o no tienes acceso a ella." };

  const status: Status = NEXT[intent] ?? current?.status ?? "draft";
  const title = text("title", 200);
  if (title.length < 5) return { error: "Escribe un titular de al menos 5 caracteres." };
  if (!text("category_id")) return { error: "Elige una categoría." };
  const { sources, bad } = parseSources(text("sources", 5000));
  if (bad) return { error: `Revisa esta fuente, el enlace no es válido: ${bad}` };

  const video_url = videoLink(text("video_url"));
  if (video_url === null) return { error: "El video debe ser el enlace completo de una publicación de Instagram o TikTok." };

  const body_html = cleanBody(String(form.get("body_html") ?? "").slice(0, 300_000), mediaUrl(""));
  const cover_path = text("cover_path") || null;
  if (cover_path && !/^[0-9a-f-]{36}\/[\w-]+\.(jpg|png|webp|avif)$/.test(cover_path)) return { error: "La imagen de portada no es válida. Súbela de nuevo." };
  if (status === "published" || status === "review") {
    if (!text("dek")) return { error: "Falta la entradilla." };
    if (isEmptyBody(body_html)) return { error: "Falta el cuerpo de la noticia." };
    if (cover_path && !text("cover_alt")) return { error: "Describe la imagen de portada para quienes no pueden verla." };
    if (cover_path && !text("cover_credit")) return { error: "Falta el crédito de la imagen de portada." };
  }

  const when = text("published_at");
  const date = when ? bogotaToIso(when) : null;
  if (when && !date) return { error: "La fecha de publicación no es válida." };
  const slug = slugify(text("slug") || title) || `nota-${randomUUID().slice(0, 8)}`;
  const row = {
    title, slug, status, sources, body_html, cover_path, video_url,
    dek: text("dek"), category_id: text("category_id"), byline: text("byline", 120) || "Equipo La Nota de Cami",
    tags: [...new Set(text("tags", 600).split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 12),
    cover_alt: text("cover_alt"), cover_credit: text("cover_credit"), cover_is_ai: form.get("cover_is_ai") === "on",
    correction: text("correction", 2000), seo_title: text("seo_title", 120), seo_description: text("seo_description", 300),
    department: text("department", 60), city: text("city", 60),
    ...(staff.isEditor && {
      is_breaking: form.get("is_breaking") === "on", is_featured: form.get("is_featured") === "on", cami_quote: text("cami_quote", 240), sponsor: text("sponsor", 120),
      published_at: status === "published" ? date ?? (current?.status === "published" ? current.published_at : new Date().toISOString()) : status === "archived" ? current?.published_at ?? null : date,
    }),
  };

  const write = (s: string) => {
    if (!id) return db.from("posts").insert({ ...row, slug: s }).select("id, updated_at, slug, published_at");
    return db.from("posts").update({ ...row, slug: s }).eq("id", id).eq("updated_at", text("updated_at")).select("id, updated_at, slug, published_at");
  };
  let { data, error } = await write(slug);
  if (error?.code === "23505") ({ data, error } = await write(`${slug.slice(0, 84)}-${randomUUID().slice(0, 5)}`));
  if (error) {
    if (error.code === "42501") return { error: "Tu rol no permite este cambio." };
    console.error("guardar noticia", error);
    return { error: "No se pudo guardar. Tu texto sigue aquí: intenta de nuevo." };
  }
  if (!data?.length) return { error: "Otra persona guardó cambios en esta noticia mientras la editabas. Copia tu texto y recarga la página para no perderlo." };

  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/noticias/${data[0].id}?creada=1`);
  const future = row.published_at && new Date(row.published_at) > new Date();
  return { updatedAt: data[0].updated_at, slug: data[0].slug, publishedAt: data[0].published_at, ok: intent === "publish" ? (future ? "Programada" : "Publicada") : intent === "review" ? "Enviada a revisión" : intent === "archive" ? "Archivada" : intent === "draft" ? "Pasó a borrador" : "Cambios guardados" };
}

export async function trashPost(form: FormData) {
  await requireStaff();
  const { data } = await (await userClient()).from("posts").update({ deleted_at: new Date().toISOString() }).eq("id", String(form.get("id"))).select("id");
  revalidatePath("/", "layout");
  redirect(`/admin/noticias?aviso=${data?.length ? "papelera" : "sin-permiso"}`);
}
/** Vuelve como borrador: recuperar algo nunca lo publica por accidente. */
export async function recoverPost(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const { data } = await (await userClient()).from("posts").update({ deleted_at: null, status: "draft" }).eq("id", id).select("id");
  revalidatePath("/", "layout");
  redirect(data?.length ? `/admin/noticias/${id}` : "/admin/noticias?aviso=sin-permiso");
}
export async function deletePost(form: FormData) {
  await requireStaff("admin");
  const { data } = await (await userClient()).from("posts").delete().eq("id", String(form.get("id"))).select("id");
  revalidatePath("/", "layout");
  redirect(`/admin/noticias?aviso=${data?.length ? "eliminada" : "sin-permiso"}`);
}
export async function restoreVersion(form: FormData) {
  await requireStaff();
  const id = String(form.get("id"));
  const db = await userClient();
  const { data: version } = await db.from("post_versions").select("snapshot").eq("id", Number(form.get("version"))).eq("post_id", id).maybeSingle();
  if (!version) redirect("/admin/noticias?aviso=sin-permiso");
  const content = Object.fromEntries(CONTENT_FIELDS.map((f) => [f, version.snapshot[f]]));
  const { data } = await db.from("posts").update(content).eq("id", id).select("id");
  revalidatePath("/", "layout");
  redirect(data?.length ? `/admin/noticias/${id}?restaurada=${Date.now()}` : "/admin/noticias?aviso=sin-permiso");
}

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
/** Entrega un permiso de un solo uso: el navegador sube la imagen directo al almacenamiento. */
export async function uploadTicket(type: string, size: number): Promise<{ error: string } | { url: string; path: string; publicUrl: string }> {
  const staff = await requireStaff();
  if (!EXT[type]) return { error: "Usa una imagen JPG, PNG, WebP o AVIF." };
  if (size > 8 * 1024 * 1024) return { error: "La imagen supera 8 MB." };
  const path = `${staff.id}/${randomUUID()}.${EXT[type]}`;
  const { data, error } = await (await userClient()).storage.from("media").createSignedUploadUrl(path);
  if (error) { console.error("subida", error); return { error: "No se pudo preparar la subida. Intenta de nuevo." }; }
  return { url: data.signedUrl, path, publicUrl: mediaUrl(path) };
}

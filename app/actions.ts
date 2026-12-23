"use server";
import { createHmac, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { isConfigured } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/server";
import { CONSENT_TEXT } from "@/lib/consent";

const SIGNATURES: [string, string, (b: Buffer) => boolean][] = [
  ["image/jpeg", "jpg", (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))],
  ["image/png", "png", (b) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))],
  ["image/webp", "webp", (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP"],
  ["application/pdf", "pdf", (b) => b.toString("latin1", 0, 5) === "%PDF-"],
];

export async function sendTip(form: FormData): Promise<{ ok: boolean; message: string }> {
  const fail = (message: string) => ({ ok: false, message });
  const done = { ok: true, message: "Recibimos tu nota. El equipo la va a revisar." };
  const text = (key: string) => String(form.get(key) ?? "").trim();
  if (text("sitio")) return done; // Campo trampa: solo lo llenan los robots.
  if (!isConfigured || !process.env.SUPABASE_SECRET_KEY) return fail("El buzón todavía no está conectado. Escríbenos por Instagram.");

  const tip = { name: text("nombre"), contact: text("contacto"), message: text("mensaje") };
  if (tip.name.length < 2 || tip.name.length > 120) return fail("Escribe tu nombre.");
  if (tip.contact.length < 5 || tip.contact.length > 160) return fail("Escribe un correo o celular para contactarte.");
  if (tip.message.length < 10 || tip.message.length > 5000) return fail("La nota debe tener entre 10 y 5.000 caracteres.");
  if (form.get("datos") !== "on") return fail("Necesitamos tu autorización de datos para recibir la nota.");

  const file = form.get("archivo");
  let upload: { body: Buffer; type: string; path: string } | null = null;
  if (file instanceof File && file.size) {
    if (file.size > 4e6) return fail("El archivo supera 4 MB. Envía uno más liviano.");
    const body = Buffer.from(await file.arrayBuffer());
    const kind = SIGNATURES.find(([, , match]) => match(body));
    if (!kind) return fail("El archivo debe ser JPG, PNG, WebP o PDF.");
    upload = { body, type: kind[0], path: `${randomUUID()}.${kind[1]}` };
  }

  const db = serviceClient();
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "sin-ip";
  const sender_hash = createHmac("sha256", process.env.SUPABASE_SECRET_KEY).update(ip).digest("hex");
  const { count, error: countError } = await db.from("tips").select("id", { count: "exact", head: true })
    .eq("sender_hash", sender_hash).gte("created_at", new Date(Date.now() - 3.6e6).toISOString());
  if (countError) { console.error("buzón", countError); return fail("No pudimos recibir la nota. Intenta de nuevo en unos minutos."); }
  if ((count ?? 0) >= 5) return fail("Ya recibimos varias notas tuyas. Intenta de nuevo en una hora.");

  if (upload) {
    const { error } = await db.storage.from("buzon").upload(upload.path, upload.body, { contentType: upload.type });
    if (error) { console.error("buzón archivo", error); return fail("No pudimos subir el archivo. Intenta de nuevo o envía la nota sin él."); }
  }
  const { error } = await db.from("tips").insert({ ...tip, sender_hash, file_path: upload?.path ?? null, consent_text: CONSENT_TEXT });
  if (error) { console.error("buzón", error); return fail("No pudimos recibir la nota. Intenta de nuevo en unos minutos."); }
  return done;
}

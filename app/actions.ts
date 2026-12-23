"use server";
import { createHmac, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { deliverEvents, emit } from "@/lib/avisos";
import { isConfigured, SITE_URL } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/server";
import { CONSENT_TEXT, NEWSLETTER_CONSENT } from "@/lib/consent";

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
  const sender_hash = await senderHash();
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
  // El aviso no lleva el contacto: ese dato se consulta en el panel.
  after(async () => { await emit("nota.recibida", { nombre: tip.name, mensaje: tip.message.slice(0, 500), con_archivo: Boolean(upload), panel: `${SITE_URL}/admin/buzon` }); await deliverEvents(); });
  return done;
}

export async function joinNewsletter(form: FormData): Promise<{ ok: boolean; message: string }> {
  const fail = (message: string) => ({ ok: false, message });
  const done = { ok: true, message: "Revisa tu correo y confirma la suscripción con el enlace que te enviamos." };
  if (form.get("sitio")) return done;
  if (!isConfigured || !process.env.SUPABASE_SECRET_KEY) return fail("El boletín todavía no está disponible.");
  const mail = String(form.get("correo") ?? "").trim().toLowerCase();
  if (mail.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return fail("Escribe un correo válido.");
  if (form.get("autorizo") !== "on") return fail("Necesitamos tu autorización para enviarte el boletín.");
  const origin = form.get("origen") === "noticia" ? "noticia" : "portada";
  const { data, error } = await serviceClient().rpc("subscribe", { mail, origin, consent: NEWSLETTER_CONSENT, sender: await senderHash() });
  if (error) { console.error("boletín", error); return fail("No pudimos registrar tu correo. Intenta de nuevo en unos minutos."); }
  if (data === "closed") return fail("El boletín no está recibiendo suscripciones por ahora.");
  if (data === "limited") return fail("Hay varias suscripciones recientes desde tu conexión. Intenta de nuevo en una hora.");
  after(deliverEvents);
  return done;
}

/** Confirmar y darse de baja exigen un clic: abrir el enlace no basta, porque algunos correos lo abren solos para revisarlo. */
export async function answerNewsletter(_: { ok?: boolean }, form: FormData): Promise<{ ok?: boolean }> {
  const tok = String(form.get("t") ?? "");
  if (!process.env.SUPABASE_SECRET_KEY || !/^[0-9a-f-]{36}$/.test(tok)) return { ok: false };
  const { data, error } = await serviceClient().rpc(form.get("accion") === "salir" ? "unsubscribe" : "confirm_subscription", { tok });
  if (error) console.error("boletín", error);
  after(deliverEvents);
  return { ok: data === true };
}

/** Huella de la conexión, para limitar abusos sin guardar la dirección IP. */
async function senderHash() {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "sin-ip";
  return createHmac("sha256", process.env.SUPABASE_SECRET_KEY!).update(ip).digest("hex");
}

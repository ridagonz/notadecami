"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { deliverEvents, emit, isLocal } from "@/lib/avisos";
import { SITE_URL } from "@/lib/env";
import { webhookUrl } from "@/lib/firma";
import { serviceClient } from "@/lib/supabase/server";
import type { Answer } from "@/app/admin/auth-actions";

export async function integrationAction(_: Answer, form: FormData): Promise<Answer> {
  await requireStaff("admin");
  if (!process.env.SUPABASE_SECRET_KEY) return { error: "Falta SUPABASE_SECRET_KEY en el servidor." };
  const db = serviceClient(), intent = form.get("intent");
  // Cada cambio registra la dirección actual del sitio, que usa la tarea de cada minuto.
  const update = async (row: object, ok: string): Promise<Answer> => {
    const { error } = await db.from("integrations").update({ ...row, site_url: SITE_URL }).eq("id", true);
    if (error) { console.error("integraciones", error); return { error: "No se pudo guardar. Intenta de nuevo." }; }
    revalidatePath("/", "layout");
    return { ok };
  };
  if (intent === "connect") {
    const url = webhookUrl(String(form.get("url") ?? "").trim(), isLocal);
    if (!url) return { error: "Escribe una dirección pública que empiece por https://" };
    return update({ webhook_url: url, webhook_active: true }, "Conexión guardada. Envía una prueba para confirmar que llega.");
  }
  if (intent === "disconnect") return update({ webhook_active: false }, "Conexión apagada. El boletín también se apagó.");
  if (intent === "site") return update({}, "La tarea de cada minuto quedó conectada con este sitio.");
  if (intent === "secret") return update({ webhook_secret: randomBytes(32).toString("hex") }, "Clave nueva creada. Cámbiala también en n8n.");
  if (intent === "retry") {
    const { error } = await db.from("events").update({ attempts: 0, next_try_at: new Date().toISOString() }).is("delivered_at", null);
    if (error) return { error: "No se pudo reintentar." };
    await deliverEvents();
    revalidatePath("/admin/integraciones");
    return { ok: "Se reintentó el envío de los avisos pendientes." };
  }
  if (intent === "test") {
    await emit("prueba", { mensaje: "Aviso de prueba de La Nota de Cami" });
    await deliverEvents();
    const { data } = await db.from("events").select("delivered_at, last_error").eq("type", "prueba").order("created_at", { ascending: false }).limit(1).maybeSingle();
    revalidatePath("/admin/integraciones");
    return data?.delivered_at ? { ok: "La prueba llegó." } : { error: `La prueba no llegó. ${data?.last_error ?? "Activa la conexión primero"}.` };
  }
  return {};
}

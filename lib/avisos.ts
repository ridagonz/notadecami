import "server-only";
import { mediaUrl, SITE_URL, SUPABASE_URL } from "./env";
import { sign } from "./firma";
import { serviceClient } from "./supabase/server";

export const isLocal = ["127.0.0.1", "localhost"].includes(SUPABASE_URL && new URL(SUPABASE_URL).hostname);
type Event = { id: string; type: string; payload: Record<string, unknown>; created_at: string };

async function post(url: string, secret: string, event: Event): Promise<string | null> {
  const { imagen } = event.payload;
  const datos = typeof imagen === "string" ? { ...event.payload, imagen: mediaUrl(imagen) } : event.payload;
  const body = JSON.stringify({ id: event.id, evento: event.type, fecha: event.created_at, sitio: SITE_URL, datos });
  const timestamp = String(Math.floor(Date.now() / 1000));
  try {
    const answer = await fetch(url, {
      method: "POST", body, redirect: "manual", signal: AbortSignal.timeout(10_000),
      headers: { "content-type": "application/json", "user-agent": "LaNotaDeCami/1", "x-nota-evento": event.type, "x-nota-id": event.id, "x-nota-fecha": timestamp, "x-nota-firma": sign(secret, timestamp, body) },
    });
    return answer.ok ? null : `Respondió ${answer.status}`;
  } catch (error) { return (error as Error).name === "TimeoutError" ? "No respondió en 10 segundos" : "No se pudo conectar"; }
}

/** Envía los avisos pendientes. Los datos personales del aviso se borran en cuanto llega. */
export async function deliverEvents(): Promise<number> {
  if (!process.env.SUPABASE_SECRET_KEY) return 0;
  const db = serviceClient();
  const { data: config } = await db.from("integrations").select("webhook_url, webhook_secret, webhook_active").single();
  if (!config?.webhook_active) return 0;
  const { data, error } = await db.rpc("claim_events", { total: 20 });
  if (error) { console.error("avisos", error); return 0; }
  const events = (data ?? []) as Event[];
  await Promise.all(events.map(async (event) => {
    const problem = await post(config.webhook_url, config.webhook_secret, event);
    const { error } = await db.from("events").update(problem ? { last_error: problem } : { delivered_at: new Date().toISOString(), last_error: null, payload: {} }).eq("id", event.id);
    if (error) console.error("aviso sin registrar", event.id, error);
  }));
  return events.length;
}

export async function emit(kind: string, data: Record<string, unknown>) {
  const { error } = await serviceClient().rpc("emit_event", { kind, data });
  if (error) console.error("aviso", kind, error);
}

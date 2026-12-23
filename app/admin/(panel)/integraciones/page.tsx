import { Integration } from "@/components/admin/Integration";
import { requireStaff } from "@/lib/auth";
import { SITE_URL } from "@/lib/env";
import { dateTime } from "@/lib/posts";
import { serviceClient, userClient } from "@/lib/supabase/server";
export const metadata = { title: "Integraciones" };
const NAMES: Record<string, string> = { prueba: "Prueba", "noticia.publicada": "Noticia publicada", "noticia.actualizada": "Noticia actualizada", "nota.recibida": "Nota recibida en el buzón", "boletin.por_confirmar": "Boletín: enviar correo de confirmación", "boletin.confirmado": "Boletín: suscripción confirmada", "boletin.baja": "Boletín: baja" };

export default async function Page() {
  await requireStaff("admin");
  if (!process.env.SUPABASE_SECRET_KEY) return <><h1>Integraciones</h1><p className="flash">Falta <code>SUPABASE_SECRET_KEY</code> en las variables del servidor.</p></>;
  const [{ data: config }, { data: events }] = await Promise.all([
    serviceClient().from("integrations").select("webhook_url, webhook_active, webhook_secret, site_url, last_run_at").single(),
    (await userClient()).from("events").select("id, type, created_at, attempts, delivered_at, last_error").order("created_at", { ascending: false }).limit(30),
  ]);
  if (!config) return <><h1>Integraciones</h1><p className="error">No se pudo cargar. Recarga la página.</p></>;
  const working = config.last_run_at && Date.now() - Date.parse(config.last_run_at) < 3 * 60_000;
  return <>
    <h1>Integraciones</h1>
    <p>El sitio avisa a n8n, Braze, HubSpot u otra herramienta cuando se publica o actualiza una noticia, llega una nota al buzón o cambia una suscripción al boletín.</p>
    <Integration key={config.webhook_secret} url={config.webhook_url} active={config.webhook_active} secret={config.webhook_secret} linked={config.site_url === SITE_URL} pendingEvents={Boolean(events?.some((e) => !e.delivered_at))} />
    <h2>Tarea de cada minuto</h2>
    <p>{working ? `Funcionando. Última revisión: ${dateTime(config.last_run_at)}.` : `No se ha ejecutado en los últimos minutos${config.last_run_at ? `. Última revisión: ${dateTime(config.last_run_at)}` : ""}. Las noticias programadas salen igual; se retrasan los avisos.`}</p>
    <h2>Avisos recientes</h2>
    {events?.length ? <ul className="rows">{events.map((e) => <li key={e.id}><div><b>{NAMES[e.type] ?? e.type}</b>{e.last_error && !e.delivered_at && <small>{e.last_error}. Intentos: {e.attempts} de 8</small>}</div><span className={`tag ${e.delivered_at ? "s-published" : e.attempts >= 8 ? "s-trash" : "s-review"}`}>{e.delivered_at ? "Entregado" : e.attempts >= 8 ? "Falló" : "Pendiente"}</span><time>{dateTime(e.created_at)}</time></li>)}</ul> : <p>Aún no hay avisos.</p>}
  </>;
}

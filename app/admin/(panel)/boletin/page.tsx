import { NewsletterAdmin } from "@/components/admin/NewsletterAdmin";
import { requireStaff } from "@/lib/auth";
import { dateTime } from "@/lib/posts";
import { userClient } from "@/lib/supabase/server";
export const metadata = { title: "Boletín" };
const STATE: Record<string, [string, string]> = { confirmed: ["Confirmada", "s-published"], pending: ["Por confirmar", "s-review"], unsubscribed: ["Dada de baja", ""] };

export default async function Page() {
  await requireStaff("admin");
  const db = await userClient();
  const count = (status: string) => db.from("subscribers").select("id", { count: "exact", head: true }).eq("status", status);
  const [{ data: settings }, { data: list }, ...totals] = await Promise.all([
    db.from("site_settings").select("newsletter_active").single(),
    db.from("subscribers").select("id, email, status, source, requested_at, confirmed_at, unsubscribed_at").order("requested_at", { ascending: false }).limit(100),
    count("confirmed"), count("pending"), count("unsubscribed"),
  ]);
  return <>
    <div className="top"><h1>Boletín</h1><a className="btn" href="/admin/boletin/exportar" download>Descargar CSV</a></div>
    <p>Este panel guarda las suscripciones y su autorización. Los correos los envía la herramienta conectada en Integraciones, incluido el de confirmación.</p>
    <ul className="stats">{["Confirmadas", "Por confirmar", "Bajas"].map((name, i) => <li key={name}><div className="stat"><strong>{totals[i].count ?? "–"}</strong>{name}</div></li>)}</ul>
    <NewsletterAdmin active={settings?.newsletter_active ?? false} list={(list ?? []).map((s) => ({ id: s.id, email: s.email, state: STATE[s.status][0], tone: STATE[s.status][1], detail: `Desde la ${s.source}, ${dateTime(s.unsubscribed_at ?? s.confirmed_at ?? s.requested_at)}` }))} />
    {(list?.length ?? 0) === 100 && <p className="hint">Se muestran las 100 más recientes. El CSV las incluye todas.</p>}
  </>;
}

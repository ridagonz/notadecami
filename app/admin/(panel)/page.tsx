import Link from "next/link";
import { DemoControls } from "@/components/admin/DemoControls";
import { requireStaff } from "@/lib/auth";
import { dateTime, statusLabel } from "@/lib/posts";
import { userClient } from "@/lib/supabase/server";
export const metadata = { title: "Inicio" };

export default async function Dashboard() {
  const staff = await requireStaff();
  const db = await userClient();
  const now = new Date().toISOString();
  const today = new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date())}T00:00:00-05:00`).toISOString();
  const count = () => db.from("posts").select("id", { count: "exact", head: true }).is("deleted_at", null);
  const [published, day, review, scheduled, drafts, tips, recent, demo, ranking] = await Promise.all([
    count().eq("status", "published").lte("published_at", now),
    count().eq("status", "published").lte("published_at", now).gte("published_at", today),
    count().eq("status", "review"),
    count().eq("status", "published").gt("published_at", now),
    count().eq("status", "draft"),
    staff.isEditor ? db.from("tips").select("id", { count: "exact", head: true }).eq("handled", false) : null,
    db.from("posts").select("id, title, status, published_at, deleted_at, updated_at").is("deleted_at", null).order("updated_at", { ascending: false }).limit(6),
    count().not("demo_scene", "is", null),
    staff.isEditor ? db.rpc("most_read", { total: 5 }) : null,
  ]);
  const views = (ranking?.data ?? []) as { post_id: string; views: number }[];
  const { data: read } = views.length ? await db.from("posts").select("id, title").in("id", views.map((v) => v.post_id)) : { data: [] };
  const cards: [string, number | null | undefined, string][] = [
    ["Publicadas", published.count, "/admin/noticias?estado=published"], ["Publicadas hoy", day.count, "/admin/noticias?estado=published"],
    ["Por revisar", review.count, "/admin/noticias?estado=review"], ["Programadas", scheduled.count, "/admin/noticias?estado=scheduled"],
    ["Borradores", drafts.count, "/admin/noticias?estado=draft"], ...(tips ? [["Notas sin atender", tips.count, "/admin/buzon"] as [string, number | null, string]] : []),
  ];
  return <>
    <div className="top"><h1>Hola, {staff.name.split(" ")[0]}</h1><Link className="btn main" href="/admin/noticias/nueva">Crear noticia</Link></div>
    <ul className="stats">{cards.map(([name, n, href]) => <li key={name}><Link href={href}><strong>{n ?? "–"}</strong>{name}</Link></li>)}</ul>
    <h2>Cambios recientes</h2>
    {recent.data?.length ? <ul className="rows">{recent.data.map((p) => <li key={p.id}><Link href={`/admin/noticias/${p.id}`}>{p.title}</Link><span>{statusLabel(p)}</span><time>{dateTime(p.updated_at)}</time></li>)}</ul> : <p>Aún no hay noticias. Crea la primera con el botón de arriba.</p>}
    {staff.isEditor && <><h2>Lo más leído en 24 horas</h2>{views.length ? <ul className="rows">{views.map((v) => <li key={v.post_id}><Link href={`/admin/noticias/${v.post_id}`}>{read?.find((p) => p.id === v.post_id)?.title}</Link><span>{v.views} {Number(v.views) === 1 ? "lectura" : "lecturas"}</span></li>)}</ul> : <p>Aún no hay lecturas registradas.</p>}</>}
    {staff.role === "admin" && <DemoControls total={demo.count ?? 0} empty={(published.count ?? 0) + (drafts.count ?? 0) + (review.count ?? 0) + (scheduled.count ?? 0) === 0} />}
  </>;
}

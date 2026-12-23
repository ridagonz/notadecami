import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { dateTime, statusLabel, type Category } from "@/lib/posts";
import { userClient } from "@/lib/supabase/server";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deletePost, recoverPost } from "./actions";
export const metadata = { title: "Noticias" };

const TABS = [["", "Todas"], ["draft", "Borradores"], ["review", "En revisión"], ["scheduled", "Programadas"], ["published", "Publicadas"], ["archived", "Archivadas"], ["trash", "Papelera"]];
const NOTICES: Record<string, string> = { papelera: "La noticia pasó a la papelera.", eliminada: "La noticia se eliminó definitivamente.", "sin-permiso": "No se hizo el cambio: tu rol no lo permite o la noticia ya no existe." };
const SIZE = 25;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const staff = await requireStaff();
  const { estado = "", q = "", categoria = "", pagina = "1", aviso = "" } = await searchParams;
  const page = Math.max(1, Number.parseInt(pagina) || 1);
  const db = await userClient();
  const now = new Date().toISOString();
  let query = db.from("posts").select("id, title, status, published_at, deleted_at, updated_at, is_breaking, is_featured, sponsor, byline, categories (name)", { count: "exact" });
  query = estado === "trash" ? query.not("deleted_at", "is", null) : query.is("deleted_at", null);
  if (estado === "scheduled") query = query.eq("status", "published").gt("published_at", now);
  else if (estado === "published") query = query.eq("status", "published").lte("published_at", now);
  else if (["draft", "review", "archived"].includes(estado)) query = query.eq("status", estado);
  if (q) query = query.ilike("title", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
  if (/^[0-9a-f-]{36}$/.test(categoria)) query = query.eq("category_id", categoria);
  const [{ data, count, error }, { data: categories }] = await Promise.all([
    (estado === "scheduled" ? query.order("published_at") : query.order("updated_at", { ascending: false })).range((page - 1) * SIZE, page * SIZE - 1),
    db.from("categories").select("*").order("position").returns<Category[]>(),
  ]);
  const link = (change: Record<string, string>) => `/admin/noticias?${new URLSearchParams(Object.entries({ estado, q, categoria, ...change }).filter(([, v]) => v))}`;
  const pages = Math.ceil((count ?? 0) / SIZE);
  return <>
    <div className="top"><h1>Noticias</h1><Link className="btn main" href="/admin/noticias/nueva">Crear noticia</Link></div>
    {NOTICES[aviso] && <p role="status" className="flash">{NOTICES[aviso]}</p>}
    <nav className="tabs" aria-label="Estado">{TABS.map(([key, name]) => <Link key={key} href={link({ estado: key })} aria-current={estado === key ? "page" : undefined}>{name}</Link>)}</nav>
    <form className="filters">
      {estado && <input type="hidden" name="estado" value={estado} />}
      <label>Buscar por titular<input type="search" name="q" defaultValue={q} /></label>
      <label>Categoría<select name="categoria" defaultValue={categoria}><option value="">Todas</option>{categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <button className="btn">Filtrar</button>
    </form>
    {error ? <p className="error">No se pudo cargar la lista. Recarga la página.</p> : data!.length === 0 ? <p>No hay noticias con estos filtros.</p> : (
      <ul className="rows">{data!.map((p) => (
        <li key={p.id}>
          <div><Link href={`/admin/noticias/${p.id}`}>{p.title}</Link><small>{(p.categories as unknown as { name: string }).name}, {p.byline}{p.is_breaking && <b className="tag red">Última hora</b>}{p.is_featured && <b className="tag amber">Destacada</b>}{p.sponsor && <b className="tag amber">Patrocinada</b>}</small></div>
          <span className={`tag s-${p.deleted_at ? "trash" : p.status}`}>{statusLabel(p)}</span>
          <time>{p.status === "published" ? dateTime(p.published_at) : dateTime(p.updated_at)}</time>
          {p.deleted_at && <div className="inline">
            <form action={recoverPost}><input type="hidden" name="id" value={p.id} /><button className="btn">Recuperar</button></form>
            {staff.role === "admin" && <form action={deletePost}><input type="hidden" name="id" value={p.id} /><ConfirmButton question="¿Eliminar para siempre? No se puede deshacer.">Eliminar</ConfirmButton></form>}
          </div>}
        </li>))}</ul>
    )}
    {pages > 1 && <nav className="tabs" aria-label="Páginas">{page > 1 && <Link href={link({ pagina: String(page - 1) })}>Anterior</Link>}<span>Página {page} de {pages}</span>{page < pages && <Link href={link({ pagina: String(page + 1) })}>Siguiente</Link>}</nav>}
  </>;
}

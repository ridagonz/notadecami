import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PostEditor } from "@/components/admin/PostEditor";
import { requireStaff } from "@/lib/auth";
import { dateTime, statusLabel, type Category, type PostRow } from "@/lib/posts";
import { userClient } from "@/lib/supabase/server";
import { recoverPost, restoreVersion, trashPost } from "../actions";
export const metadata = { title: "Editar noticia" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const staff = await requireStaff();
  const { id } = await params;
  const { creada, restaurada } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await userClient();
  const [{ data: post }, { data: categories }, { data: versions }] = await Promise.all([
    db.from("posts").select("*").eq("id", id).maybeSingle<PostRow>(),
    db.from("categories").select("*").order("position").returns<Category[]>(),
    db.from("post_versions").select("id, saved_at, title:snapshot->>title, status:snapshot->>status, profiles (full_name, email)").eq("post_id", id).order("id", { ascending: false }).limit(20),
  ]);
  if (!post) notFound();
  const canEdit = !post.deleted_at && (staff.isEditor || (post.status === "draft" && post.author_id === staff.id));
  const names: Record<string, string> = { draft: "Borrador", review: "En revisión", published: "Publicada", archived: "Archivada" };
  return <>
    <div className="top"><h1>Editar noticia</h1><span className={`tag s-${post.deleted_at ? "trash" : post.status}`}>{statusLabel(post)}{post.status === "published" && `, ${dateTime(post.published_at)}`}</span><Link className="btn" href={`/vista-previa/${id}`} target="_blank">Vista previa</Link></div>
    {creada && <p role="status" className="flash">Noticia creada.</p>}
    {restaurada && <p role="status" className="flash">Se restauró la versión elegida. La anterior sigue en el historial.</p>}
    {post.deleted_at ? <form action={recoverPost} className="flash"><input type="hidden" name="id" value={id} />Está en la papelera. <button className="btn">Recuperar como borrador</button></form>
      : !canEdit && <p className="flash">{post.status === "review" ? "Está en revisión. Si necesitas cambiarla, pide a edición que la devuelva a borrador." : "Solo edición puede cambiar esta noticia."}</p>}
    <PostEditor key={`${restaurada}-${post.deleted_at}`} post={post} categories={categories ?? []} isEditor={staff.isEditor} readOnly={!canEdit} />
    {canEdit && <form action={trashPost} className="zone"><input type="hidden" name="id" value={id} /><ConfirmButton question="¿Mover a la papelera? Dejará de verse en el sitio.">Mover a la papelera</ConfirmButton></form>}
    <details className="history"><summary>Historial de cambios ({versions?.length ?? 0})</summary>
      <ul className="rows">{versions?.map((v, i) => { const who = v.profiles as unknown as { full_name: string; email: string } | null; return <li key={v.id}>
        <div><b>{String(v.title)}</b><small>{who?.full_name || who?.email || "Sistema"}, {names[String(v.status)]}</small></div><time>{dateTime(v.saved_at)}</time>
        {i === 0 ? <span>Versión actual</span> : canEdit && <form action={restoreVersion}><input type="hidden" name="id" value={id} /><input type="hidden" name="version" value={v.id} /><ConfirmButton question="¿Restaurar el contenido de esta versión?">Restaurar</ConfirmButton></form>}
      </li>; })}</ul>
    </details>
  </>;
}

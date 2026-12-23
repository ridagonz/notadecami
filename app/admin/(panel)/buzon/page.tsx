import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { requireStaff } from "@/lib/auth";
import { dateTime } from "@/lib/posts";
import { userClient } from "@/lib/supabase/server";
import { deleteTip, toggleTip } from "./actions";
export const metadata = { title: "Buzón" };
export default async function Page() {
  const staff = await requireStaff("editor");
  const db = await userClient();
  const { data } = await db.from("tips").select("id, name, contact, message, file_path, handled, created_at").order("handled").order("created_at", { ascending: false }).limit(100);
  const paths = (data ?? []).flatMap((t) => t.file_path ?? []);
  const { data: signed } = paths.length ? await db.storage.from("buzon").createSignedUrls(paths, 600, { download: true }) : { data: [] };
  const url = (path: string) => signed?.find((s) => s.path === path)?.signedUrl ?? undefined;
  return <><h1>Buzón</h1><p>Notas que llegan desde el formulario del sitio. Contienen datos personales: úsalos solo para verificar la historia.</p>
    {!data?.length ? <p>No han llegado notas.</p> : <ul className="tips">{data.map((t) => <li key={t.id} data-handled={t.handled || undefined}>
      <p><b>{t.name}</b>, {t.contact}<br /><time>{dateTime(t.created_at)}</time></p><p className="msg">{t.message}</p>
      <div className="inline">{t.file_path && url(t.file_path) && <a className="btn" href={url(t.file_path)}>Descargar archivo</a>}
        <form action={toggleTip}><input type="hidden" name="id" value={t.id} /><button className="btn" name="handled" value={String(!t.handled)}>{t.handled ? "Marcar sin atender" : "Marcar atendida"}</button></form>
        {staff.role === "admin" && <form action={deleteTip}><input type="hidden" name="id" value={t.id} /><ConfirmButton question="¿Eliminar la nota y sus datos?">Eliminar</ConfirmButton></form>}</div></li>)}</ul>}
  </>;
}

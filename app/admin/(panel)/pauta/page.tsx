import Link from "next/link";
import { AdForm } from "@/components/admin/AdForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { requireStaff } from "@/lib/auth";
import { mediaUrl } from "@/lib/env";
import { adState, PLACEMENTS, type Ad } from "@/lib/pauta";
import { dateTime } from "@/lib/posts";
import { userClient } from "@/lib/supabase/server";
import { changeAd } from "./actions";
export const metadata = { title: "Pauta" };
const NOTICES: Record<string, string> = { guardada: "Campaña guardada.", eliminada: "Campaña eliminada.", pausada: "Campaña pausada.", reanudada: "Campaña reanudada." };
const TONE: Record<string, string> = { "Al aire": "s-published", Programada: "s-review" };

export default async function Page({ searchParams }: { searchParams: Promise<{ editar?: string; aviso?: string }> }) {
  await requireStaff("admin");
  const { editar, aviso = "" } = await searchParams;
  const { data, error } = await (await userClient()).from("ads").select("*").order("ends_at", { ascending: false }).returns<Ad[]>();
  const current = data?.find((a) => a.id === editar);
  if (editar === "nueva" || current) return <><div className="top"><h1>{current ? "Editar campaña" : "Campaña nueva"}</h1><Link className="btn" href="/admin/pauta">Volver</Link></div><AdForm key={editar} ad={current} /></>;
  return <>
    <div className="top"><h1>Pauta</h1><Link className="btn main" href="/admin/pauta?editar=nueva">Crear campaña</Link></div>
    {NOTICES[aviso] && <p role="status" className="flash">{NOTICES[aviso]}</p>}
    <p>Cada pieza sale etiquetada como “Publicidad” entre sus fechas. Si varias comparten espacio, se turnan. Para una noticia pagada, escribe el patrocinador en el editor de la noticia.</p>
    {error ? <p className="error">No se pudo cargar la pauta. Recarga la página.</p> : !data!.length ? <p>No hay campañas. Los espacios vacíos no se ven en el sitio.</p> : <ul className="rows">{data!.map((a) => { const state = adState(a); return <li key={a.id}>
      <div className="ad-row"><img src={mediaUrl(a.image_path)} alt="" /><div><Link href={`/admin/pauta?editar=${a.id}`}>{a.advertiser}</Link><small>{PLACEMENTS[a.placement].name}. {dateTime(a.starts_at)} a {dateTime(a.ends_at)}</small></div></div>
      <span className={`tag ${TONE[state] ?? ""}`}>{state}</span>
      <div className="inline">{state !== "Terminada" && <form action={changeAd}><input type="hidden" name="id" value={a.id} /><button className="btn" name="intent" value={a.active ? "pause" : "resume"}>{a.active ? "Pausar" : "Reanudar"}</button></form>}
        <form action={changeAd}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="intent" value="delete" /><ConfirmButton question="¿Eliminar la campaña?">Eliminar</ConfirmButton></form></div>
    </li>; })}</ul>}
  </>;
}

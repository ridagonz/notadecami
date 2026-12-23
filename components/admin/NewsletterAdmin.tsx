"use client";
import { useActionState } from "react";
import { newsletterAction } from "@/app/admin/(panel)/boletin/actions";
import { ConfirmButton } from "./ConfirmButton";
type Sub = { id: string; email: string; state: string; tone: string; detail: string };
export function NewsletterAdmin({ active, list }: { active: boolean; list: Sub[] }) {
  const [state, action, pending] = useActionState(newsletterAction, {});
  return <>
    <p role="status" className={state.error ? "error" : "good"}>{state.error ?? state.ok}</p>
    <form action={action} className="inline"><p>{active ? "El formulario está visible en el sitio." : "El formulario está oculto."}</p><button className={`btn ${active ? "" : "main"}`} name="intent" value={active ? "off" : "on"} disabled={pending}>{active ? "Desactivar" : "Activar"}</button></form>
    <h2>Suscripciones</h2>
    {list.length ? <ul className="rows">{list.map((s) => <li key={s.id}><div><b>{s.email}</b><small>{s.detail}</small></div><span className={`tag ${s.tone}`}>{s.state}</span><form action={action}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="intent" value="delete" /><ConfirmButton question="¿Eliminar este correo y su registro?">Eliminar</ConfirmButton></form></li>)}</ul> : <p>Aún no hay suscripciones.</p>}
  </>;
}

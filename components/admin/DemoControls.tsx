"use client";
import { useActionState } from "react";
import { demoAction } from "@/app/admin/(panel)/demo-actions";
import { ConfirmButton } from "./ConfirmButton";
/** Se ofrece cargar solo con el sitio vacío; eliminar, mientras quede contenido de demostración. */
export function DemoControls({ total, empty }: { total: number; empty: boolean }) {
  const [state, action, pending] = useActionState(demoAction, {});
  if (!total && !empty && !state.ok) return null;
  return <section><h2>Contenido de demostración</h2><p role="status" className={state.error ? "error" : "good"}>{state.error ?? state.ok}</p>
    {total > 0 ? <form action={action} className="inline"><p>Hay {total} publicaciones de ejemplo visibles en el sitio.</p><input type="hidden" name="intent" value="delete" /><ConfirmButton question="¿Eliminar todas las de ejemplo? Las reales no se tocan.">Eliminar demostración</ConfirmButton></form>
      : empty && <form action={action} className="inline"><p>El sitio está vacío. Puedes llenarlo con ejemplos para revisar el diseño.</p><button className="btn" name="intent" value="load" disabled={pending}>{pending ? "Cargando…" : "Cargar demostración"}</button></form>}
  </section>;
}

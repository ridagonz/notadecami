"use client";
import { useActionState, useState } from "react";
import { integrationAction } from "@/app/admin/(panel)/integraciones/actions";
import { ConfirmButton } from "./ConfirmButton";

export function Integration({ url: saved, active, secret, linked, pendingEvents }: { url: string; active: boolean; secret: string; linked: boolean; pendingEvents: boolean }) {
  const [state, action, pending] = useActionState(integrationAction, {});
  const [url, setUrl] = useState(saved);
  const [shown, setShown] = useState(false);
  const Do = ({ intent, children }: { intent: string; children: string }) => <button className="btn" name="intent" value={intent} disabled={pending}>{children}</button>;
  return <>
    <p role="status" className={state.error ? "error" : "good"}>{pending ? "Un momento…" : state.error ?? state.ok}</p>
    {!linked && <form action={action} className="flash inline">La base aún no sabe la dirección de este sitio. <Do intent="site">Conectar la tarea</Do></form>}
    <form action={action} className="stack narrow">
      <label>Dirección del webhook<input type="url" name="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://tu-n8n.com/webhook/la-nota" required /><small>En n8n: nodo Webhook, método POST, dirección de producción.</small></label>
      <div className="inline"><button className="btn main" name="intent" value="connect" disabled={pending}>{active ? "Guardar dirección" : "Conectar"}</button></div>
    </form>
    {active && <div className="inline gap"><form action={action}><Do intent="test">Enviar prueba</Do></form>{pendingEvents && <form action={action}><Do intent="retry">Reintentar pendientes</Do></form>}<form action={action}><input type="hidden" name="intent" value="disconnect" /><ConfirmButton question="¿Apagar la conexión? El boletín también se apaga.">Apagar</ConfirmButton></form></div>}
    <h2>Clave de firma</h2>
    <p>Cada aviso va firmado con esta clave. En n8n comprueba la firma antes de usar los datos.</p>
    <div className="inline"><code className="secret">{shown ? secret : "•".repeat(24)}</code><button type="button" className="btn" onClick={() => setShown(!shown)}>{shown ? "Ocultar" : "Mostrar"}</button><form action={action}><input type="hidden" name="intent" value="secret" /><ConfirmButton question="¿Crear otra clave? La actual deja de servir.">Cambiar clave</ConfirmButton></form></div>
  </>;
}

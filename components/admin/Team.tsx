"use client";
import { useActionState, useState } from "react";
import { teamAction } from "@/app/admin/(panel)/usuarios/actions";

type Person = { id: string; full_name: string; email: string; role: string | null; active: boolean };
const Roles = ({ value }: { value: string }) => <select name="role" defaultValue={value} required><option value="" disabled>Sin rol</option><option value="writer">Redacción</option><option value="editor">Edición</option><option value="admin">Administración</option></select>;

export function Team({ people }: { people: Person[] }) {
  const [state, action, pending] = useActionState(teamAction, {});
  const [copied, setCopied] = useState("");
  return <>
    <div role="status" className={state.error ? "error" : "good"}>{state.error ?? state.ok}
      {state.link && <div className="mini"><input readOnly aria-label="Enlace" value={state.link} onFocus={(e) => e.target.select()} /><button type="button" className="btn" onClick={() => navigator.clipboard.writeText(state.link!).then(() => setCopied(state.link!), () => {})}>{copied === state.link ? "Copiado" : "Copiar"}</button></div>}
    </div>
    <form action={action} className="filters"><label>Nombre<input name="name" maxLength={120} required /></label><label>Correo<input name="email" type="email" required /></label><label>Rol<Roles value="writer" /></label><button className="btn main" name="intent" value="invite" disabled={pending}>Crear invitación</button></form>
    <ul className="rows">{people.map((p) => (
      <li key={p.id + p.role + p.active}><div><b>{p.full_name || p.email}</b><small>{p.email}</small></div>
        <form action={action} className="inline"><input type="hidden" name="id" value={p.id} /><label className="sr">Rol de {p.full_name || p.email}<Roles value={p.role ?? ""} /></label>
          <label className="tick"><input type="checkbox" name="active" defaultChecked={p.active} />Con acceso</label>
          <button className="btn" name="intent" value="save" disabled={pending}>Guardar</button><button className="btn" name="intent" value="link" formNoValidate disabled={pending}>Enlace de contraseña</button></form></li>))}</ul>
  </>;
}

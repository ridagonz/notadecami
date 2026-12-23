"use client";
import { useActionState } from "react";
import { activate, signIn } from "@/app/admin/auth-actions";

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, {});
  return (
    <form action={action} className="stack">
      <label>Correo<input name="email" type="email" autoComplete="username" required /></label>
      <label>Contraseña<input name="password" type="password" autoComplete="current-password" required /></label>
      <p role="alert" className="error">{state.error}</p>
      <button className="btn main" disabled={pending}>{pending ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}
export function ActivateForm({ token, type }: { token: string; type: string }) {
  const [state, action, pending] = useActionState(activate, {});
  return (
    <form action={action} className="stack">
      <input type="hidden" name="token" value={token} /><input type="hidden" name="tipo" value={type} />
      <label>Contraseña nueva<input name="password" type="password" autoComplete="new-password" minLength={12} required /><small>Mínimo 12 caracteres.</small></label>
      <label>Repite la contraseña<input name="repeat" type="password" autoComplete="new-password" minLength={12} required /></label>
      <p role="alert" className="error">{state.error}</p>
      <button className="btn main" disabled={pending}>{pending ? "Guardando…" : "Guardar y entrar"}</button>
    </form>
  );
}

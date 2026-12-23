"use client";
import { useActionState, useId, useRef, useState, useTransition } from "react";
import { answerNewsletter, joinNewsletter } from "@/app/actions";
import { NEWSLETTER_CONSENT } from "@/lib/consent";

export function Newsletter({ origin }: { origin: "portada" | "noticia" }) {
  const form = useRef<HTMLFormElement>(null), id = useId();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  return (
    <form ref={form} className="join" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      start(async () => {
        const answer = await joinNewsletter(data).catch(() => ({ ok: false, message: "No hay conexión con el servidor. Intenta de nuevo." }));
        setResult(answer);
        if (answer.ok) form.current?.reset();
      });
    }}>
      <div><h2>Recibe el boletín</h2><p>Las notas de Cami en tu correo.</p></div>
      <div className="fields">
        <input type="hidden" name="origen" value={origin} />
        <label htmlFor={`${id}c`}>Correo<input id={`${id}c`} type="email" name="correo" autoComplete="email" maxLength={254} required /></label>
        <label className="trap" aria-hidden="true">Sitio<input name="sitio" tabIndex={-1} autoComplete="off" /></label>
        <button className="button" disabled={pending}>{pending ? "Enviando…" : "Suscribirme"}</button>
        <label htmlFor={`${id}a`} className="check wide"><input id={`${id}a`} type="checkbox" name="autorizo" required /><span>{NEWSLETTER_CONSENT}</span></label>
        <p className="wide" role="status">{result?.message}</p>
      </div>
    </form>
  );
}

export function NewsletterAnswer({ token, leave }: { token: string; leave?: boolean }) {
  const [state, action, pending] = useActionState(answerNewsletter, {});
  if (state.ok) return <p role="status">{leave ? "Listo. No recibirás más correos del boletín." : "Listo. Tu suscripción quedó confirmada."}</p>;
  return <form action={action}><input type="hidden" name="t" value={token} /><input type="hidden" name="accion" value={leave ? "salir" : "confirmar"} />
    <p role="alert">{state.ok === false && (leave ? "Este enlace no es válido. Usa el que viene al final de tu último correo." : "Este enlace no es válido o venció. Suscríbete de nuevo para recibir otro.")}</p>
    <button className="button" disabled={pending}>{leave ? "Darme de baja" : "Confirmar suscripción"}</button></form>;
}

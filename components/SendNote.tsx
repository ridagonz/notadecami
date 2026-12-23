"use client";
import { useRef, useState, useTransition } from "react";
import { sendTip } from "@/app/actions";
import { CONSENT_TEXT } from "@/lib/consent";

export function SendNote() {
  const form = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  return (
    <form ref={form} className="send" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      start(async () => {
        const answer = await sendTip(data).catch(() => ({ ok: false, message: "No hay conexión con el servidor. Tu texto sigue aquí: intenta de nuevo." }));
        setResult(answer);
        if (answer.ok) form.current?.reset();
      });
    }}>
      <div>
        <h2>Envíale una nota a Cami</h2>
        <p>¿Pasó algo en tu barrio o conoces una historia que valga la pena contar? Escríbela aquí. El equipo la verifica antes de publicar.</p>
      </div>
      <div className="fields">
        <label htmlFor="nombre">Nombre<input id="nombre" name="nombre" autoComplete="name" minLength={2} maxLength={120} required /></label>
        <label htmlFor="contacto">Correo o celular<input id="contacto" name="contacto" minLength={5} maxLength={160} required /></label>
        <label htmlFor="mensaje" className="wide">Tu nota<textarea id="mensaje" name="mensaje" rows={3} minLength={10} maxLength={5000} required /></label>
        <label htmlFor="archivo" className="wide">Foto o PDF, hasta 4 MB (opcional)<input id="archivo" name="archivo" type="file" accept="image/jpeg,image/png,image/webp,.pdf" /></label>
        <label className="trap" aria-hidden="true">Sitio<input name="sitio" tabIndex={-1} autoComplete="off" /></label>
        <label htmlFor="datos" className="check"><input id="datos" name="datos" type="checkbox" required /><span>{CONSENT_TEXT}</span></label>
        <button className="button" disabled={pending}>{pending ? "Enviando…" : "Enviar nota"}</button>
        <p className="wide" role="status">{result?.message}</p>
      </div>
    </form>
  );
}

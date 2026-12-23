"use client";
import { say } from "./Notice";
import { Icon } from "./Icon";

export function ShareBar({ url, title }: { url: string; title: string }) {
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  const nets = [["whatsapp", "WhatsApp", `https://wa.me/?text=${t}%20${u}`], ["facebook", "Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`], ["x", "X", `https://twitter.com/intent/tweet?text=${t}&url=${u}`], ["telegram", "Telegram", `https://t.me/share/url?url=${u}&text=${t}`]] as const;
  return (
    <ul className="share" aria-label="Compartir esta noticia">
      {nets.map(([icon, name, href]) => <li key={name}><a href={href} target="_blank" rel="noopener" aria-label={`Compartir en ${name}`}><Icon name={icon} /></a></li>)}
      <li><button aria-label="Copiar enlace" onClick={() => navigator.clipboard.writeText(url).then(() => say("Enlace copiado"), () => say("No se pudo copiar. Usa la barra del navegador."))}><Icon name="link" /></button></li>
    </ul>
  );
}

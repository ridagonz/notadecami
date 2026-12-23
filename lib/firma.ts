import { createHmac, timingSafeEqual } from "node:crypto";

/** Firma "fecha.cuerpo": quien recibe comprueba que el aviso es nuestro y que no es una copia vieja. */
export const sign = (secret: string, timestamp: string, body: string) => `sha256=${createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex")}`;

export function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Solo direcciones públicas con https. `local` permite probar contra este mismo equipo. */
export function webhookUrl(raw: string, local = false): string | null {
  let url: URL;
  try { url = new URL(raw); } catch { return null; }
  if (local && ["127.0.0.1", "localhost"].includes(url.hostname)) return url.href;
  if (url.protocol !== "https:" || url.username || url.password) return null;
  if (!url.hostname.includes(".") || /^[\d.]+$|^\[|\.(local|internal|localhost)$/i.test(url.hostname)) return null;
  return url.href;
}

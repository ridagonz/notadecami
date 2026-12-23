export function slugify(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 90).replace(/^-+|-+$/g, "");
}

/** Bogotá no tiene horario de verano: siempre es UTC-5. */
export const bogotaToIso = (local: string): string | null => {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  const date = new Date(`${local}:00-05:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};
export const isoToBogota = (iso: string | null): string => (iso ? new Date(new Date(iso).getTime() - 5 * 3.6e6).toISOString().slice(0, 16) : "");

export type Source = { title: string; url: string };

/** Una fuente por línea: "Nombre | https://enlace". Devuelve la primera línea inválida en `bad`. */
export function parseSources(text: string): { sources: Source[]; bad?: string } {
  const sources: Source[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const cut = line.lastIndexOf("|");
    const raw = line.slice(cut + 1).trim();
    try {
      const url = new URL(raw);
      if (!/^https?:$/.test(url.protocol)) return { sources, bad: line };
      sources.push({ title: (cut > 0 ? line.slice(0, cut).trim() : "") || url.hostname, url: url.href });
    } catch { return { sources, bad: line }; }
  }
  return { sources };
}
/** Deja solo el enlace canónico de la publicación, sin parámetros de rastreo. `null` si no es de Instagram o TikTok. */
export function videoLink(raw: string): string | null {
  if (!raw) return "";
  const m = /^(?:https?:\/\/)?(?:www\.|m\.)?(instagram\.com\/(?:[\w.]+\/)?(?:reel|reels|p|tv)\/[\w-]+|tiktok\.com\/@[\w.-]+\/video\/\d+)\/?(?:[?#].*)?$/i.exec(raw);
  return m ? `https://www.${m[1]}/` : null;
}
export const formatSources = (sources: Source[]) => sources.map((s) => `${s.title} | ${s.url}`).join("\n");
export const readingMinutes = (html: string) => Math.max(1, Math.round(html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length / 220));

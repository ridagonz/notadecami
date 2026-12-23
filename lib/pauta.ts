export const PLACEMENTS = {
  superior: { name: "Banner superior", hint: "Arriba de todas las páginas. 1360 × 170 px; para celular, 640 × 200 px.", wide: true },
  carrusel: { name: "Debajo del carrusel", hint: "En la portada. 1360 × 170 px; para celular, 640 × 200 px.", wide: true },
  bloques: { name: "Entre bloques", hint: "En la portada. 1360 × 170 px; para celular, 640 × 200 px.", wide: true },
  noticia: { name: "Dentro de las noticias", hint: "Después del tercer párrafo. 650 × 325 px, o el doble para pantallas nítidas.", wide: false },
  lateral: { name: "Lateral de las noticias", hint: "Solo en pantallas de 1340 px o más. 300 × 600 px o 300 × 250 px.", wide: false },
} as const;
export type Placement = keyof typeof PLACEMENTS;
export type Ad = {
  id: string; advertiser: string; placement: Placement; link: string; alt: string; image_path: string; width: number; height: number;
  mobile_path: string | null; mobile_width: number | null; mobile_height: number | null; starts_at: string; ends_at: string; active: boolean;
};
export function adState(ad: Pick<Ad, "active" | "starts_at" | "ends_at">, now = Date.now()): "Pausada" | "Programada" | "Terminada" | "Al aire" {
  if (now > Date.parse(ad.ends_at)) return "Terminada";
  if (!ad.active) return "Pausada";
  return now < Date.parse(ad.starts_at) ? "Programada" : "Al aire";
}
/** Si varias campañas comparten espacio, se turnan cada 30 segundos. */
export const pickAd = <T extends { placement: Placement }>(ads: T[], placement: Placement, now = Date.now()): T | undefined => {
  const mine = ads.filter((a) => a.placement === placement);
  return mine[Math.floor(now / 30_000) % (mine.length || 1)];
};

/** Parte el cuerpo después del párrafo indicado, sin cortar listas ni citas. Si la nota es corta, todo queda en la primera parte. */
export function splitBody(html: string, after = 3): [string, string] {
  let depth = 0, seen = 0;
  for (const tag of html.matchAll(/<(\/?)([a-z][a-z0-9]*)[^>]*>/gi)) {
    const name = tag[2].toLowerCase();
    if (["br", "hr", "img"].includes(name)) continue;
    depth += tag[1] ? -1 : 1;
    if (tag[1] && name === "p" && depth === 0 && ++seen === after) {
      const cut = tag.index + tag[0].length;
      return html.slice(cut).includes("<p") ? [html.slice(0, cut), html.slice(cut)] : [html, ""];
    }
  }
  return [html, ""];
}

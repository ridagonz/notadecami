import type { Block, Size } from "./bento.ts";

/** Diseño de los bloques que muestran una categoría. */
export const LOOKS = { foto: "Foto grande", vidrio: "Texto sobre vidrio", ambar: "Texto sobre ámbar", claro: "Texto sobre blanco", partida: "Foto y texto", regiones: "Por departamento" } as const;
export type Look = keyof typeof LOOKS;
export type HomeBlock = Block & { name: string; look?: Look };
type Known = { name: string; size: Size; sizes: Size[]; tall?: boolean };

export const SIZE_NAMES: Record<Size, string> = { S: "Pequeño, 3 columnas", M: "Mediano, 4 columnas", L: "Grande, 6 columnas", XL: "Muy grande, 8 columnas", FULL: "Ancho completo" };
const ALL: Size[] = ["S", "M", "L", "XL", "FULL"];
/** Bloques propios de la portada. `sizes` evita tamaños en los que el contenido no cabe. */
const FIXED: Record<string, Known> = {
  carrusel: { name: "Carrusel principal", size: "XL", sizes: ["L", "XL", "FULL"], tall: true },
  ultimas: { name: "Últimas noticias", size: "M", sizes: ALL, tall: true },
  "pauta-carrusel": { name: "Publicidad, debajo del carrusel", size: "FULL", sizes: ["FULL"] },
  video: { name: "En video", size: "S", sizes: ["S", "M"], tall: true },
  nota: { name: "La nota del día", size: "L", sizes: ["L", "XL", "FULL"], tall: true },
  leido: { name: "Lo más leído", size: "S", sizes: ALL, tall: true },
  "pauta-bloques": { name: "Publicidad, entre bloques", size: "FULL", sizes: ["FULL"] },
  instagram: { name: "Instagram", size: "S", sizes: ["S", "M", "L"] },
  tiktok: { name: "TikTok", size: "S", sizes: ["S", "M", "L"] },
  boletin: { name: "Boletín", size: "FULL", sizes: ["L", "XL", "FULL"] },
  enviar: { name: "Envíale una nota a Cami", size: "FULL", sizes: ["XL", "FULL"] },
};
/** Orden y tamaño iniciales. "c:" identifica una categoría por su dirección. */
const INITIAL: [string, Size?, Look?][] = [
  ["carrusel"], ["ultimas"], ["pauta-carrusel"], ["video"], ["nota"], ["leido"],
  ["c:colombia", "M", "foto"], ["c:politica", "M", "vidrio"], ["c:economia", "M", "ambar"], ["pauta-bloques"],
  ["c:caribe", "L", "regiones"], ["c:internacional", "S", "foto"], ["c:deportes", "S", "claro"],
  ["instagram"], ["tiktok"], ["c:resumen-semanal", "L", "partida"], ["boletin"], ["enviar"],
];
export const sizesFor = (id: string): Size[] => FIXED[id]?.sizes ?? ALL;
export const categoryOf = (id: string) => (id.startsWith("c:") ? id.slice(2) : null);

/**
 * Convierte lo guardado en una lista completa y válida: descarta lo desconocido o repetido y
 * agrega al final, apagados, los bloques que falten, como los de una categoría recién creada.
 */
export function readBlocks(saved: unknown, categories: { name: string; slug: string }[]): HomeBlock[] {
  const names = new Map(categories.map((c) => [`c:${c.slug}`, c.name]));
  const make = (id: string, size?: unknown, active = true, look?: unknown): HomeBlock | null => {
    const fixed = Object.hasOwn(FIXED, id) ? FIXED[id] : undefined, name = fixed?.name ?? names.get(id);
    if (!name) return null;
    const allowed = sizesFor(id).includes(size as Size) ? size as Size : fixed?.size ?? "M";
    return { id, name, size: allowed, active, tall: fixed?.tall, ...(!fixed && { look: typeof look === "string" && Object.hasOwn(LOOKS, look) ? look as Look : "vidrio" }) };
  };
  const custom = Array.isArray(saved) && saved.length > 0;
  const list = custom
    ? saved.map((b) => (b && typeof b.id === "string" ? make(b.id, b.size, b.active === true, b.look) : null))
    : INITIAL.map(([id, size, look]) => make(id, size, true, look));
  const unique = new Map<string, HomeBlock>();
  for (const b of list) if (b && !unique.has(b.id)) unique.set(b.id, b);
  for (const id of [...Object.keys(FIXED), ...names.keys()]) if (!unique.has(id)) unique.set(id, make(id, undefined, false)!);
  return [...unique.values()];
}

/** Las destacadas, completadas con las más recientes y sin repetir. */
export function pickFeatured<T extends { id: string }>(latest: T[], featured: T[], total = 5): T[] {
  return [...new Map([...featured, ...latest].map((p) => [p.id, p])).values()].slice(0, total);
}
/** Respeta el orden elegido en el panel. Una destacada desde el editor, que aún no está en la lista, va primero. */
export function sortFeatured<T extends { id: string }>(featured: T[], order: string[]): T[] {
  const place = (p: T) => order.indexOf(p.id);
  return [...featured].sort((a, b) => place(a) - place(b));
}

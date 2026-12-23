import type { Block } from "./bento.ts";

/** Orden y tamaño iniciales. En la fase 4 esto se lee desde el administrador. */
export const HOME_BLOCKS: Block[] = [
  { id: "carrusel", size: "XL", tall: true, active: true },
  { id: "ultimas", size: "M", tall: true, active: true },
  { id: "video", size: "S", tall: true, active: true },
  { id: "nota", size: "L", tall: true, active: true },
  { id: "leido", size: "S", tall: true, active: true },
  { id: "colombia", size: "M", active: true },
  { id: "politica", size: "M", active: true },
  { id: "economia", size: "M", active: true },
  { id: "caribe", size: "L", active: true },
  { id: "internacional", size: "S", active: true },
  { id: "deportes", size: "S", active: true },
  { id: "instagram", size: "S", active: true },
  { id: "tiktok", size: "S", active: true },
  { id: "resumen", size: "L", active: true },
  { id: "enviar", size: "FULL", active: true },
];

/** Las destacadas, completadas con las más recientes y sin repetir. */
export function pickFeatured<T extends { id: string }>(latest: T[], featured: T[], total = 5): T[] {
  return [...new Map([...featured, ...latest].map((p) => [p.id, p])).values()].slice(0, total);
}

export type Size = "S" | "M" | "L" | "XL" | "FULL";

export type Block = { id: string; size: Size; tall?: boolean; active: boolean };
export type PlacedBlock = Block & { desktop: number; tablet: number; mobile: number };

const DESKTOP: Record<Size, number> = { S: 3, M: 4, L: 6, XL: 8, FULL: 12 };
const TABLET: Record<Size, number> = { S: 3, M: 3, L: 6, XL: 6, FULL: 6 };

/**
 * Reparte anchos en filas completas. Cuando a una fila le sobran columnas,
 * las entrega de a una a sus tarjetas, empezando por la más ancha.
 */
export function fillRows(widths: number[], columns: number): number[] {
  const result: number[] = [];
  let row: number[] = [];

  const closeRow = () => {
    let free = columns - row.reduce((a, b) => a + b, 0);
    const order = row.map((_, i) => i).sort((a, b) => row[b] - row[a]);
    for (let i = 0; free > 0 && order.length; i++, free--) row[order[i % order.length]]++;
    result.push(...row);
    row = [];
  };

  for (const width of widths) {
    if (row.reduce((a, b) => a + b, 0) + width > columns) closeRow();
    row.push(width);
  }
  if (row.length) closeRow();
  return result;
}

/** Quita los bloques inactivos o vacíos y recompone la retícula sin huecos. */
export function layoutBento(blocks: Block[], hasContent: (id: string) => boolean = () => true): PlacedBlock[] {
  const visible = blocks.filter((b) => b.active && hasContent(b.id));
  const desktop = fillRows(visible.map((b) => DESKTOP[b.size]), 12);
  const tablet = fillRows(visible.map((b) => TABLET[b.size]), 6);
  const mobile = fillRows(visible.map((b) => (b.id === "instagram" || b.id === "tiktok" ? 1 : 2)), 2);
  return visible.map((b, i) => ({ ...b, desktop: desktop[i], tablet: tablet[i], mobile: mobile[i] }));
}

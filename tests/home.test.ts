import test from "node:test";
import assert from "node:assert/strict";
import { fillRows, layoutBento } from "../lib/bento.ts";
import { HOME_BLOCKS, pickFeatured } from "../lib/home.ts";
import { DEMO } from "../lib/demo.ts";
import { embedUrl } from "../lib/cards.ts";

/** Recorre los anchos en orden y exige que toda fila cierre exacta. */
function assertNoGaps(widths: number[], columns: number, label: string) {
  let sum = 0;
  for (const w of widths) {
    sum += w;
    assert.ok(sum <= columns, `${label}: una fila se desborda`);
    if (sum === columns) sum = 0;
  }
  assert.equal(sum, 0, `${label}: queda un hueco`);
}

test("la distribución inicial respeta los tamaños pedidos", () => {
  assert.deepEqual(layoutBento(HOME_BLOCKS).map((b) => b.desktop), [8, 4, 3, 6, 3, 4, 4, 4, 6, 3, 3, 3, 3, 6, 12]);
});

test("ninguna combinación de bloques activos deja huecos", () => {
  for (let mask = 0; mask < 2 ** HOME_BLOCKS.length; mask++) {
    const placed = layoutBento(HOME_BLOCKS.map((b, i) => ({ ...b, active: Boolean(mask & (1 << i)) })));
    assertNoGaps(placed.map((b) => b.desktop), 12, `escritorio ${mask}`);
    assertNoGaps(placed.map((b) => b.tablet), 6, `tablet ${mask}`);
    assertNoGaps(placed.map((b) => b.mobile), 2, `móvil ${mask}`);
  }
});

test("un bloque sin contenido desaparece", () => {
  assert.ok(!layoutBento(HOME_BLOCKS, (id) => id !== "video").some((b) => b.id === "video"));
  assert.deepEqual(fillRows([], 12), []);
});

test("el carrusel se completa hasta cinco sin duplicados", () => {
  const latest = [1, 2, 3, 4, 5, 6].map((n) => ({ id: String(n) }));
  assert.deepEqual(pickFeatured(latest, [{ id: "4" }, { id: "9" }]).map((p) => p.id), ["4", "9", "1", "2", "3"]);
  assert.equal(pickFeatured(latest.slice(0, 2), []).length, 2);
});

test("la demostración cumple el mínimo: 20 publicaciones y 5 destacadas", () => {
  assert.ok(DEMO.length >= 20);
  assert.equal(DEMO.filter((p) => p.featured).length, 5);
  assert.equal(new Set(DEMO.map((p) => p.title)).size, DEMO.length);
});

test("inserciones oficiales de video", () => {
  assert.equal(embedUrl("https://www.instagram.com/lanotadecami/reels/Ab_1-c/")?.src, "https://www.instagram.com/reel/Ab_1-c/embed/");
  assert.equal(embedUrl("https://www.tiktok.com/@lanotadecami/video/741/")?.src, "https://www.tiktok.com/player/v1/741?autoplay=1");
  assert.equal(embedUrl("https://youtube.com/watch?v=1"), null);
});

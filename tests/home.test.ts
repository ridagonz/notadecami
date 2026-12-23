import test from "node:test";
import assert from "node:assert/strict";
import { fillRows, layoutBento } from "../lib/bento.ts";
import { pickFeatured, readBlocks, sortFeatured } from "../lib/home.ts";
import { adState, pickAd, splitBody } from "../lib/pauta.ts";
import { sign, webhookUrl } from "../lib/firma.ts";
import { DEMO } from "../lib/demo.ts";
import { embedUrl } from "../lib/cards.ts";

const CATEGORIES = [["Política", "politica"], ["Economía", "economia"], ["Colombia", "colombia"], ["Caribe", "caribe"], ["Bogotá", "bogota"], ["Internacional", "internacional"], ["Deportes", "deportes"], ["Análisis", "analisis"], ["Resumen semanal", "resumen-semanal"], ["Videos", "videos"]].map(([name, slug]) => ({ name, slug }));
const HOME_BLOCKS = readBlocks([], CATEGORIES).filter((b) => b.active);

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
  assert.deepEqual(layoutBento(HOME_BLOCKS, (id) => !id.startsWith("pauta") && id !== "boletin").map((b) => b.desktop), [8, 4, 3, 6, 3, 4, 4, 4, 6, 3, 3, 3, 3, 6, 12]);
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

test("ningún tamaño deja huecos, ni siquiera mezclados al azar", () => {
  let seed = 7;
  const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  for (let i = 0; i < 20_000; i++) {
    const placed = layoutBento(HOME_BLOCKS.map((b) => ({ ...b, size: (["S", "M", "L", "XL", "FULL"] as const)[random(5)], active: random(3) > 0 })).sort(() => random(3) - 1));
    assertNoGaps(placed.map((b) => b.desktop), 12, "escritorio"); assertNoGaps(placed.map((b) => b.tablet), 6, "tablet"); assertNoGaps(placed.map((b) => b.mobile), 2, "móvil");
  }
});

test("la portada guardada se repara: descarta lo desconocido y agrega apagado lo que falta", () => {
  const blocks = readBlocks([{ id: "enviar", size: "S", active: true }, { id: "c:borrada", size: "M", active: true }, { id: "enviar", size: "FULL", active: false }, null, { id: "c:bogota", size: "XL", active: true, look: "constructor" }], CATEGORIES);
  assert.deepEqual(blocks.slice(0, 2).map((b) => [b.id, b.size, b.active, b.look]), [["enviar", "FULL", true, undefined], ["c:bogota", "XL", true, "vidrio"]]);
  assert.ok(blocks.slice(2).every((b) => !b.active));
  assert.equal(new Set(blocks.map((b) => b.id)).size, 11 + CATEGORIES.length);
  assert.deepEqual(readBlocks({ x: 1 }, CATEGORIES), readBlocks([], CATEGORIES));
});

test("el orden del carrusel es el elegido y una destacada nueva va primero", () => {
  assert.deepEqual(sortFeatured([{ id: "a" }, { id: "b" }, { id: "nueva" }], ["b", "a"]).map((p) => p.id), ["nueva", "b", "a"]);
});

test("la pauta se turna y conoce su estado", () => {
  const ads = [{ placement: "superior" as const, n: 1 }, { placement: "superior" as const, n: 2 }, { placement: "lateral" as const, n: 3 }];
  assert.deepEqual([0, 30_000, 60_000].map((t) => pickAd(ads, "superior", t)?.n), [1, 2, 1]);
  assert.equal(pickAd(ads, "noticia"), undefined);
  const ad = { active: true, starts_at: "2026-01-02T00:00:00Z", ends_at: "2026-01-03T00:00:00Z" };
  assert.deepEqual(["2026-01-01", "2026-01-02T12:00Z", "2026-01-04"].map((d) => adState(ad, Date.parse(d))), ["Programada", "Al aire", "Terminada"]);
});

test("el anuncio entra entre párrafos y no corta listas ni citas", () => {
  const body = "<p>1</p><blockquote><p>cita</p></blockquote><p>2<br></p><ul><li><p>x</p></li></ul><p>3</p><p>4</p>";
  assert.deepEqual(splitBody(body), [body.slice(0, -8), "<p>4</p>"]);
  assert.deepEqual(splitBody("<p>1</p><p>2</p><p>3</p>"), ["<p>1</p><p>2</p><p>3</p>", ""]);
});

test("el webhook solo acepta direcciones públicas y la firma es estable", () => {
  for (const bad of ["http://n8n.com/x", "https://127.0.0.1/x", "https://localhost/x", "https://[::1]/x", "https://a:b@n8n.com", "https://red.internal/x", "ftp://n8n.com", "x"]) assert.equal(webhookUrl(bad), null, bad);
  assert.equal(webhookUrl("https://n8n.ejemplo.com/webhook/a"), "https://n8n.ejemplo.com/webhook/a");
  assert.equal(webhookUrl("http://127.0.0.1:9/x", true), "http://127.0.0.1:9/x");
  assert.equal(sign("clave", "1", "{}"), "sha256=e9e82d178f249416e07ca1dca1f4aaba78dd29784a14c40f9fcf57d376914f22");
});

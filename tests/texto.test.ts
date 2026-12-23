import test from "node:test";
import assert from "node:assert/strict";
import { bogotaToIso, formatSources, isoToBogota, parseSources, slugify, videoLink } from "../lib/texto.ts";
import { cleanBody, isEmptyBody } from "../lib/sanitize.ts";

test("slug en español", () => {
  assert.equal(slugify("¿Qué pasó en Bogotá? Año 2026: ¡Así fue!"), "que-paso-en-bogota-ano-2026-asi-fue");
  assert.equal(slugify("¿¡!?"), "");
  assert.ok(!slugify("palabra ".repeat(40)).endsWith("-"));
});
test("la hora de Bogotá va y vuelve, incluso al cambiar de día", () => {
  assert.equal(bogotaToIso("2026-12-31T20:30"), "2027-01-01T01:30:00.000Z");
  assert.equal(isoToBogota("2027-01-01T01:30:00.000Z"), "2026-12-31T20:30");
  assert.equal(bogotaToIso("mañana"), null);
});
test("fuentes", () => {
  const { sources } = parseSources("DANE | https://www.dane.gov.co/\n\nhttps://ejemplo.co/a");
  assert.deepEqual(sources, [{ title: "DANE", url: "https://www.dane.gov.co/" }, { title: "ejemplo.co", url: "https://ejemplo.co/a" }]);
  assert.deepEqual(parseSources(formatSources(sources)).sources, sources);
  assert.equal(parseSources("Malo | javascript:alert(1)").bad, "Malo | javascript:alert(1)");
});
test("enlaces de video", () => {
  assert.equal(videoLink("https://www.instagram.com/reel/DAbc_1-x/?igsh=abc"), "https://www.instagram.com/reel/DAbc_1-x/");
  assert.equal(videoLink("https://www.tiktok.com/@lanotadecami/video/7412345678901234567?is_from_webapp=1"), "https://www.tiktok.com/@lanotadecami/video/7412345678901234567/");
  for (const bad of ["https://youtube.com/watch?v=1", "https://evil.com/instagram.com/reel/a", "javascript:alert(1)", "https://vm.tiktok.com/abc"]) assert.equal(videoLink(bad), null);
});
test("el cuerpo elimina código e imágenes ajenas", () => {
  const base = "https://x.supabase.co/storage/v1/object/public/media/";
  const out = cleanBody(`<p onclick="x()">Hola<script>alert(1)</script></p><a href="javascript:alert(1)">a</a><img src="https://otro.com/a.jpg"><img src="${base}a.webp" onerror="x()" alt="b"><iframe src="https://x"></iframe>`, base);
  assert.doesNotMatch(out, /script|onclick|onerror|otro\.com|iframe/);
  assert.match(out, /a\.webp/);
  assert.ok(isEmptyBody("<p>&nbsp;</p>") && !isEmptyBody("<p>a</p>"));
});

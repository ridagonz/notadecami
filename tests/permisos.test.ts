// Requiere el Supabase local. Uso: npm run test:permisos
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
assert.match(url, /127\.0\.0\.1|localhost/, "Estas pruebas solo corren contra la base local");
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, process.env.SUPABASE_SECRET_KEY!, opts);
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, opts);
const run = Date.now().toString(36);
const ids: Record<string, string> = {};
const as: Record<string, SupabaseClient> = {};
let category = "", other = "";

async function person(key: string, role: string | null) {
  const email = `${key}-${run}@prueba.local`, password = `Clave-${run}-larga`;
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: key, role: "admin" } });
  assert.ifError(error);
  ids[key] = data.user!.id;
  assert.ifError((await service.from("profiles").update({ role }).eq("id", ids[key])).error);
  as[key] = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, opts);
  assert.ifError((await as[key].auth.signInWithPassword({ email, password })).error);
}
const post = (n: string, extra = {}) => ({ title: `Prueba ${n} ${run}`, slug: `prueba-${n}-${run}`, category_id: category, ...extra });
async function insert(who: string, row: object) {
  const { data, error } = await as[who].from("posts").insert(row).select().single();
  assert.ifError(error);
  return data!;
}

before(async () => {
  await person("admin", "admin"); await person("editor", "editor"); await person("ana", "writer"); await person("leo", "writer"); await person("nadie", null);
  const { data } = await service.from("categories").insert([{ name: `Cat ${run}`, slug: `cat-${run}` }, { name: `Otra ${run}`, slug: `otra-${run}` }]).select();
  category = data!.find((c) => c.slug.startsWith("cat"))!.id; other = data!.find((c) => c.slug.startsWith("otra"))!.id;
});
after(async () => {
  await service.from("posts").delete().like("slug", `%${run}%`);
  await service.from("categories").delete().like("slug", `%${run}%`);
  for (const [k, id] of Object.entries(ids)) if (k !== "admin") await service.auth.admin.deleteUser(id);
  await service.auth.admin.deleteUser(ids.admin); // Falla si es la única administración: es lo esperado.
});

test("nadie se registra por su cuenta y el metadato no concede rol", async () => {
  assert.ok((await anon.auth.signUp({ email: `x-${run}@prueba.local`, password: "Clave-larga-123" })).error);
  assert.ok((await as.nadie.from("posts").insert(post("nadie"))).error);
  assert.equal((await as.nadie.from("profiles").select()).data!.length, 1);
});

test("redacción crea borradores, pero no publica ni toca los ajenos", async () => {
  const mine = await insert("ana", post("ana"));
  assert.equal(mine.author_id, ids.ana);
  assert.ok((await as.ana.from("posts").insert(post("directo", { status: "published" }))).error, "insertar publicada");
  assert.ok((await as.ana.from("posts").update({ status: "published" }).eq("id", mine.id)).error, "publicar por API");
  assert.equal((await as.leo.from("posts").select().eq("id", mine.id)).data!.length, 0, "leer ajena");
  assert.equal((await as.leo.from("posts").update({ title: "Cambiada por otro" }).eq("id", mine.id).select()).data!.length, 0, "editar ajena");
  const tricky = await as.ana.from("posts").update({ is_breaking: true, is_featured: true, published_at: "2020-01-01", author_id: ids.leo }).eq("id", mine.id).select().single();
  assert.deepEqual([tricky.data!.is_breaking || tricky.data!.is_featured, tricky.data!.published_at, tricky.data!.author_id], [false, null, ids.ana]);
  assert.ifError((await as.ana.from("posts").update({ status: "review" }).eq("id", mine.id)).error);
  assert.equal((await as.ana.from("posts").update({ title: "Editada en revisión" }).eq("id", mine.id).select()).data!.length, 0, "editar en revisión");
});

test("el público solo ve lo publicado, vigente y fuera de la papelera", async () => {
  const seen = async (id: string) => (await anon.from("posts").select("id").eq("id", id)).data!.length;
  const p = await insert("editor", post("pub"));
  assert.equal(await seen(p.id), 0, "borrador");
  await as.editor.from("posts").update({ status: "published" }).eq("id", p.id);
  assert.equal(await seen(p.id), 1, "publicada");
  await as.editor.from("posts").update({ published_at: new Date(Date.now() + 3.6e6).toISOString() }).eq("id", p.id);
  assert.equal(await seen(p.id), 0, "programada");
  await as.editor.from("posts").update({ published_at: new Date(Date.now() - 1000).toISOString(), deleted_at: new Date().toISOString() }).eq("id", p.id);
  assert.equal(await seen(p.id), 0, "papelera");
});

test("una noticia programada aparece sola cuando llega su hora", async () => {
  const p = await insert("editor", post("hora", { status: "published", published_at: new Date(Date.now() + 2500).toISOString() }));
  const seen = async () => (await anon.from("posts").select("id").eq("id", p.id)).data!.length;
  assert.equal(await seen(), 0);
  await new Promise((r) => setTimeout(r, 3000));
  assert.equal(await seen(), 1);
});

test("solo administración elimina, y solo desde la papelera", async () => {
  const p = await insert("editor", post("del"));
  const del = async (who: string) => (await as[who].from("posts").delete().eq("id", p.id).select()).data!.length;
  assert.equal(await del("admin"), 0, "sin pasar por papelera");
  await as.editor.from("posts").update({ deleted_at: new Date().toISOString() }).eq("id", p.id);
  assert.equal(await del("editor"), 0, "edición");
  assert.equal(await del("admin"), 1);
});

test("historial: se guarda, no se falsifica y respeta quién puede leer", async () => {
  const p = await insert("ana", post("hist"));
  await as.ana.from("posts").update({ title: `Segundo título ${run}` }).eq("id", p.id);
  const mine = (await as.ana.from("post_versions").select("snapshot").eq("post_id", p.id).order("id")).data!;
  assert.deepEqual(mine.map((v) => v.snapshot.title), [p.title, `Segundo título ${run}`]);
  assert.equal((await as.leo.from("post_versions").select().eq("post_id", p.id)).data!.length, 0);
  assert.ok((await as.admin.from("post_versions").insert({ post_id: p.id, snapshot: {} })).error);
});

test("cambiar slug o categoría de una publicada deja redirección", async () => {
  const p = await insert("editor", post("url", { status: "published" }));
  assert.ifError((await as.editor.from("posts").update({ slug: `nueva-${run}`, category_id: other }).eq("id", p.id)).error);
  const { data } = await anon.from("post_redirects").select().eq("post_id", p.id);
  assert.deepEqual(data!.map((r) => r.old_path), [`cat-${run}/prueba-url-${run}`]);
});

test("eliminar una categoría obliga a mover sus noticias", async () => {
  const { data: c } = await service.from("categories").insert({ name: `Tmp ${run}`, slug: `tmp-${run}` }).select().single();
  const p = await insert("editor", post("cat", { category_id: c!.id }));
  assert.ok((await as.admin.from("categories").delete().eq("id", c!.id)).error, "borrado directo");
  assert.ok((await as.ana.rpc("delete_category", { target: c!.id, move_to: other })).error, "redacción");
  assert.ifError((await as.editor.rpc("delete_category", { target: c!.id, move_to: other })).error);
  assert.equal((await service.from("posts").select("category_id").eq("id", p.id).single()).data!.category_id, other);
});

test("roles: solo administración los cambia y desactivar corta el acceso", async () => {
  assert.equal((await as.editor.from("profiles").update({ role: "admin" }).eq("id", ids.editor).select()).data!.length, 0);
  assert.ok((await as.admin.from("profiles").update({ email: "otro@x.co" }).eq("id", ids.leo)).error, "columna protegida");
  assert.ifError((await as.admin.from("profiles").update({ active: false }).eq("id", ids.leo)).error);
  assert.ok((await as.leo.from("posts").insert(post("leo"))).error, "desactivado con sesión abierta");
  const admins = (await service.from("profiles").select("id").eq("role", "admin").eq("active", true)).data!;
  if (admins.length === 1) assert.ok((await as.admin.from("profiles").update({ role: "writer" }).eq("id", ids.admin)).error, "última administración");
});

test("el buzón es privado y no acepta inserciones directas", async () => {
  const tip = { name: "Prueba", contact: "3000000000", message: "Mensaje de prueba", consent_text: "x", sender_hash: run };
  assert.ok((await anon.from("tips").insert(tip)).error);
  assert.ifError((await service.from("tips").insert(tip)).error);
  assert.ok((await anon.from("tips").select()).error);
  assert.equal((await as.ana.from("tips").select()).data!.length, 0);
  assert.ok((await as.editor.from("tips").select().eq("sender_hash", run)).data!.length > 0);
  await service.from("tips").delete().eq("sender_hash", run);
});

test("archivos: cada persona sube a su carpeta y el tipo se valida", async () => {
  const png = new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" });
  const up = (who: SupabaseClient, path: string, file = png) => who.storage.from("media").upload(path, file, { contentType: file.type });
  assert.ifError((await up(as.ana, `${ids.ana}/${run}.png`)).error);
  assert.ok((await up(as.ana, `${ids.editor}/${run}.png`)).error, "carpeta ajena");
  assert.ok((await up(as.nadie, `${ids.nadie}/${run}.png`)).error, "sin rol");
  assert.ok((await up(anon, `${ids.ana}/anon.png`)).error, "anónimo");
  assert.ok((await up(as.ana, `${ids.ana}/${run}.svg`, new Blob(["<svg/>"], { type: "image/svg+xml" }))).error, "tipo no permitido");
  await service.storage.from("media").remove([`${ids.ana}/${run}.png`]);
});

test("redacción no puede firmar la nota del día con una frase de Cami", async () => {
  assert.equal((await insert("ana", post("frase", { cami_quote: "Frase" }))).cami_quote, "");
});

test("el buscador ignora tildes, entiende plurales y no muestra borradores ni programadas", async () => {
  await insert("editor", post("busca", { title: `Educación rural ${run}`, status: "published" }));
  await insert("editor", post("oculta", { title: `Educación oculta ${run}` }));
  await insert("editor", post("futura", { title: `Educación futura ${run}`, status: "published", published_at: new Date(Date.now() + 36e5).toISOString() }));
  for (const who of [anon, as.admin]) {
    const { data, error } = await who.rpc("search_posts", { q: `educacion rurales ${run}` });
    assert.ifError(error);
    assert.deepEqual(data.map((p: { slug: string }) => p.slug), [`prueba-busca-${run}`]);
  }
  assert.equal((await anon.rpc("search_posts", { q: `educacion ${run}` })).data.length, 1);
});

test("las lecturas solo las registra el servidor y no se repiten", async () => {
  const seen = await insert("editor", post("vista", { status: "published" })), draft = await insert("editor", post("sinver"));
  assert.ok((await anon.rpc("register_view", { target: seen.id, who: "x" })).error);
  assert.ok((await as.admin.rpc("register_view", { target: seen.id, who: "x" })).error);
  assert.ok((await anon.from("post_views").select()).error);
  for (const who of ["a", "a", "b"]) assert.ifError((await service.rpc("register_view", { target: seen.id, who })).error);
  assert.ifError((await service.rpc("register_view", { target: draft.id, who: "a" })).error);
  const { count } = await service.from("post_views").select("*", { count: "exact", head: true }).in("post_id", [seen.id, draft.id]);
  assert.equal(count, 2);
  await service.from("post_views").update({ viewed_at: new Date(Date.now() - 25 * 36e5).toISOString() }).eq("post_id", seen.id);
  assert.ok(!(await service.rpc("most_read", { total: 20 })).data.some((r: { post_id: string }) => r.post_id === seen.id));
});

test("solo administración elimina la demostración, y las reales se conservan", async () => {
  await insert("editor", post("demo", { demo_scene: "andes", status: "published" }));
  const real = await insert("editor", post("real", { status: "published" }));
  for (const who of [anon, as.ana, as.editor]) assert.ok((await who.rpc("delete_demo")).error);
  assert.equal((await as.admin.rpc("delete_demo")).data, 1);
  assert.equal((await service.from("posts").select("id").eq("id", real.id)).data!.length, 1);
});

test("una categoría no puede ocupar la dirección de una página", async () => {
  for (const slug of ["contacto", "buscar", "privacidad"]) assert.ok((await as.admin.from("categories").insert({ name: `R ${slug} ${run}`, slug })).error);
});

test("la fecha de actualización solo cambia con el contenido", async () => {
  const p = await insert("editor", post("fecha", { status: "published" }));
  const tagged = (await as.editor.from("posts").update({ is_featured: true, tags: ["x"] }).eq("id", p.id).select().single()).data;
  assert.equal(tagged.edited_at, p.edited_at);
  const edited = (await as.editor.from("posts").update({ dek: "Otra entradilla" }).eq("id", p.id).select().single()).data;
  assert.ok(edited.edited_at > p.edited_at);
});

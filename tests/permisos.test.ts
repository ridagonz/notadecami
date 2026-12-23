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
  const { count } = await service.from("posts").select("id", { count: "exact", head: true }).not("demo_scene", "is", null);
  assert.equal((await as.admin.rpc("delete_demo")).data, count);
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

// ── Fase 4 ──
const piece = { advertiser: `Marca ${run}`, placement: "superior", link: "https://ejemplo.com/", alt: "Pieza de prueba", image_path: "x/y.png", width: 100, height: 20 };
const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString();

test("la portada la cambia edición; redacción y público no", async () => {
  const { data: before } = await service.from("site_settings").select("*").single();
  for (const who of [anon, as.ana, as.nadie]) {
    assert.equal((await who.from("site_settings").select("id")).data?.length, 1, "lectura pública");
    const answer = await who.from("site_settings").update({ home_blocks: [{ id: "x" }] }).eq("id", true).select();
    assert.ok(answer.error || !answer.data!.length);
    assert.ok((await who.rpc("set_carousel", { ids: [] })).error, "carrusel");
  }
  assert.equal((await as.editor.from("site_settings").update({ home_blocks: [] }).eq("id", true).select("id")).data!.length, 1);
  assert.ok((await as.editor.from("site_settings").update({ newsletter_active: !before!.newsletter_active }).eq("id", true)).error, "edición no cambia el boletín");
  await service.from("site_settings").update({ home_blocks: before!.home_blocks }).eq("id", true);
});

test("el carrusel marca las elegidas y respeta las programadas", async () => {
  const { data: previous } = await service.from("site_settings").select("carousel").single();
  const { data: marked } = await service.from("posts").select("id").eq("is_featured", true);
  const a = await insert("editor", post("car-a", { status: "published" })), b = await insert("editor", post("car-b", { status: "published", is_featured: true }));
  const later = await insert("editor", post("car-c", { status: "published", is_featured: true, published_at: day(1) }));
  assert.ifError((await as.editor.rpc("set_carousel", { ids: [a.id] })).error);
  const { data } = await service.from("posts").select("id, is_featured").in("id", [a.id, b.id, later.id]);
  assert.deepEqual([a, b, later].map((p) => data!.find((d) => d.id === p.id)!.is_featured), [true, false, true]);
  await service.from("site_settings").update({ carousel: previous!.carousel }).eq("id", true);
  if (marked!.length) await service.from("posts").update({ is_featured: true }).in("id", marked!.map((m) => m.id));
});

test("la pauta solo la maneja administración y el público ve solo la vigente", async () => {
  for (const who of ["editor", "ana", "nadie"]) assert.ok((await as[who].from("ads").insert({ ...piece, ends_at: day(1) })).error, who);
  const rows = [{ starts_at: day(-1), ends_at: day(1), active: true }, { starts_at: day(-1), ends_at: day(1), active: false }, { starts_at: day(1), ends_at: day(2), active: true }, { starts_at: day(-3), ends_at: day(-1), active: true }];
  const { data, error } = await as.admin.from("ads").insert(rows.map((r) => ({ ...piece, ...r }))).select();
  assert.ifError(error);
  assert.deepEqual((await anon.from("ads").select("id").eq("advertiser", piece.advertiser)).data!.map((x) => x.id), [data![0].id]);
  assert.ok((await as.admin.from("ads").insert({ ...piece, link: "javascript:alert(1)", ends_at: day(1) })).error, "enlace");
  assert.equal((await as.admin.from("ads").delete().eq("advertiser", piece.advertiser).select()).data!.length, 4);
});

test("redacción no puede declarar ni quitar un patrocinio", async () => {
  const p = await insert("ana", post("pat", { sponsor: "Marca" }));
  assert.equal(p.sponsor, "");
  await as.editor.from("posts").update({ sponsor: "Marca real" }).eq("id", p.id);
  await as.ana.from("posts").update({ sponsor: "" }).eq("id", p.id);
  assert.equal((await service.from("posts").select("sponsor").eq("id", p.id).single()).data!.sponsor, "Marca real");
});

test("claves, avisos y suscripciones no salen del servidor", async () => {
  for (const [name, who] of Object.entries({ anon, ...as })) {
    assert.ok((await who.from("integrations").select("*")).error, `${name}: claves`);
    assert.ok((await who.from("post_announcements").select("*")).error, `${name}: anuncios`);
    assert.ok((await who.from("events").select("payload")).error, `${name}: contenido de avisos`);
    assert.ok((await who.from("subscribers").select("token")).error, `${name}: token`);
    for (const [fn, args] of [["emit_event", { kind: "x", data: {} }], ["claim_events", { total: 1 }], ["subscribe", { mail: "a@b.co", origin: "portada", consent: "x", sender: "x" }], ["confirm_subscription", { tok: crypto.randomUUID() }], ["unsubscribe", { tok: crypto.randomUUID() }]] as const)
      assert.ok((await who.rpc(fn, args)).error, `${name}: ${fn}`);
    if (name !== "admin") { const { data } = await who.from("subscribers").select("email"); assert.equal(data?.length ?? 0, 0, `${name}: correos`); }
  }
});

test("boletín: doble confirmación, baja, límite y apagado sin canal", async () => {
  const { data: config } = await service.from("integrations").select("webhook_url, webhook_active, site_url").single();
  const { data: settings } = await service.from("site_settings").select("newsletter_active").single();
  const join = (mail: string, sender = `h-${run}`) => service.rpc("subscribe", { mail, origin: "portada", consent: "Autorizo", sender }).then((r) => { assert.ifError(r.error); return r.data; });
  const row = async (mail: string) => (await service.from("subscribers").select("*").eq("email", mail).maybeSingle()).data;
  try {
    await service.from("integrations").update({ webhook_active: false }).eq("id", true);
    assert.equal((await service.from("site_settings").select("newsletter_active").single()).data!.newsletter_active, false);
    assert.ok((await as.admin.from("site_settings").update({ newsletter_active: true }).eq("id", true)).error, "sin canal no se activa");
    assert.equal(await join(`cerrado-${run}@prueba.local`), "closed");
    await service.from("integrations").update({ webhook_url: "http://127.0.0.1:9/x", webhook_active: true, site_url: "http://127.0.0.1:3000" }).eq("id", true);
    assert.ifError((await as.admin.from("site_settings").update({ newsletter_active: true }).eq("id", true)).error);
    const mail = `uno-${run}@prueba.local`;
    assert.equal(await join(mail.toUpperCase()), "ok");
    const first = await row(mail);
    assert.deepEqual([first.status, first.consent_text, first.source], ["pending", "Autorizo", "portada"]);
    assert.equal(await join(mail), "ok"); // Repetir de inmediato no manda otro correo.
    const events = async (type: string) => (await service.from("events").select("payload").eq("type", type)).data!.filter((e) => e.payload.correo === mail);
    assert.equal((await events("boletin.por_confirmar")).length, 1);
    assert.equal((await service.rpc("confirm_subscription", { tok: crypto.randomUUID() })).data, false);
    for (let i = 0; i < 2; i++) assert.equal((await service.rpc("confirm_subscription", { tok: first.token })).data, true);
    assert.equal((await events("boletin.confirmado")).length, 1);
    assert.equal(await join(mail), "ok");
    assert.equal((await row(mail)).status, "confirmed", "suscribirse otra vez no deshace la confirmación");
    assert.equal((await service.rpc("unsubscribe", { tok: first.token })).data, true);
    assert.equal(await join(mail), "ok");
    const again = await row(mail);
    assert.equal(again.status, "pending"); assert.notEqual(again.token, first.token, "el enlace viejo no reactiva");
    for (let i = 0; i < 4; i++) await join(`n${i}-${run}@prueba.local`);
    assert.equal(await join(`n9-${run}@prueba.local`), "limited");
    assert.equal((await as.admin.from("subscribers").delete().eq("email", mail).select("id")).data!.length, 1);
    await service.from("integrations").update({ webhook_active: false }).eq("id", true);
    assert.equal((await service.from("site_settings").select("newsletter_active").single()).data!.newsletter_active, false, "se apaga con la conexión");
  } finally {
    await service.from("subscribers").delete().like("email", `%${run}%`);
    await service.from("events").delete().gte("created_at", new Date(Date.now() - 6e4).toISOString());
    await service.from("integrations").update(config!).eq("id", true);
    await service.from("site_settings").update(settings!).eq("id", true);
  }
});

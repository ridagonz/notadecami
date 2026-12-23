"use client";
import { unstable_rethrow } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { savePost, type SaveResult } from "@/app/admin/(panel)/noticias/actions";
import { mediaUrl } from "@/lib/env";
import type { Category, PostRow } from "@/lib/posts";
import { formatSources, isoToBogota, slugify } from "@/lib/texto";
import { RichText } from "./RichText";
import { uploadImage } from "./upload";

type Props = { post?: PostRow; categories: Category[]; isEditor: boolean; readOnly?: boolean };

export function PostEditor({ post, categories, isEditor, readOnly }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const body = useRef(post?.body_html ?? "");
  const [cover, setCover] = useState(post?.cover_path ?? "");
  const [coverNote, setCoverNote] = useState("");
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [when, setWhen] = useState(isoToBogota(post?.published_at ?? null));
  const [version, setVersion] = useState(post?.updated_at ?? ""); // La versión que esta pantalla conoce: detecta ediciones cruzadas.
  const [result, setResult] = useState<SaveResult>({});
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const status = post?.status ?? "draft";

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = (intent: string) => {
    const data = new FormData(form.current!);
    data.set("intent", intent); data.set("body_html", body.current); data.set("cover_path", cover);
    setResult({});
    start(async () => {
      try {
        const answer = await savePost(data);
        setResult(answer);
        if (answer.error) return;
        setDirty(false);
        setCoverNote("");
        if (answer.updatedAt) setVersion(answer.updatedAt);
        if (answer.slug) setSlug(answer.slug);
        setWhen(isoToBogota(answer.publishedAt ?? null));
      } catch (error) {
        unstable_rethrow(error);
        setResult({ error: "No hay conexión con el servidor. Tu texto sigue aquí: intenta de nuevo." });
      }
    });
  };
  const future = when !== "" && new Date(`${when}:00-05:00`) > new Date();
  const B = ({ intent, main, children }: { intent: string; main?: boolean; children: string }) => <button type="button" className={`btn ${main ? "main" : ""}`} disabled={pending} onClick={() => save(intent)}>{children}</button>;

  return (
    <form ref={form} className="editor" onSubmit={(e) => { e.preventDefault(); save("save"); }} onChange={() => setDirty(true)}>
      <input type="hidden" name="id" value={post?.id ?? ""} /><input type="hidden" name="updated_at" value={version} />
      <fieldset disabled={readOnly} className="col">
        <label>Titular<textarea name="title" className="big" rows={2} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value.replace(/\n/g, " "))} required /></label>
        <label>Entradilla<textarea name="dek" rows={3} maxLength={400} defaultValue={post?.dek} /><small>Dos frases que resumen la noticia.</small></label>
        <div className="field"><span>Cuerpo</span><RichText initial={post?.body_html ?? ""} readOnly={readOnly} onChange={(html) => { body.current = html; setDirty(true); }} /></div>
        <label>Fuentes<textarea name="sources" rows={3} defaultValue={formatSources(post?.sources ?? [])} placeholder="DANE | https://www.dane.gov.co/" /><small>Una por línea: nombre, barra vertical y enlace.</small></label>
        <label>Corrección<textarea name="correction" rows={2} maxLength={2000} defaultValue={post?.correction} /><small>Se muestra al lector. Explica qué se corrigió y cuándo.</small></label>
      </fieldset>
      <fieldset disabled={readOnly} className="col aside">
        <label>Categoría<select name="category_id" defaultValue={post?.category_id ?? ""} required><option value="" disabled>Elige una</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Firma<input name="byline" maxLength={120} list="firmas" defaultValue={post?.byline ?? "Equipo La Nota de Cami"} /></label><datalist id="firmas"><option value="Cami" /><option value="Equipo La Nota de Cami" /></datalist>
        <div className="field"><span>Imagen de portada</span>
          {cover && <img className="cover" src={mediaUrl(cover)} alt="Portada actual" />}
          <input type="file" aria-label="Elegir imagen de portada" accept="image/jpeg,image/png,image/webp,image/avif" onChange={async (e) => {
            const file = e.target.files?.[0]; if (!file) return;
            setCoverNote("Subiendo imagen…");
            try { setCover((await uploadImage(file)).path); setCoverNote("Imagen lista. Guarda la noticia para conservarla."); } catch (error) { setCoverNote((error as Error).message); }
          }} />
          {cover && <button type="button" className="link" onClick={() => { setCover(""); setDirty(true); }}>Quitar imagen</button>}
          <small role="status">{coverNote || "Mínimo 1200 px de ancho para Google Discover. Hasta 8 MB."}</small>
        </div>
        <label>Descripción de la imagen<input name="cover_alt" maxLength={400} defaultValue={post?.cover_alt} /></label>
        <label>Crédito de la imagen<input name="cover_credit" maxLength={400} defaultValue={post?.cover_credit} /></label>
        <label className="tick"><input type="checkbox" name="cover_is_ai" defaultChecked={post?.cover_is_ai} />La imagen se creó o alteró con inteligencia artificial</label>
        <label>Video<input name="video_url" maxLength={400} defaultValue={post?.video_url} placeholder="https://www.instagram.com/reel/…" /><small>Enlace completo de Instagram o TikTok.</small></label>
        <label>Etiquetas<input name="tags" defaultValue={post?.tags.join(", ")} /><small>Separadas por comas.</small></label>
        <div className="two"><label>Departamento<input name="department" maxLength={60} defaultValue={post?.department} /></label><label>Ciudad<input name="city" maxLength={60} defaultValue={post?.city} /></label></div>
        {isEditor && <>
          <label>Fecha de publicación<input type="datetime-local" name="published_at" value={when} onChange={(e) => setWhen(e.target.value)} /><small>Hora de Bogotá. Vacía: se publica de inmediato. Futura: queda programada.</small></label>
          <label className="tick"><input type="checkbox" name="is_breaking" defaultChecked={post?.is_breaking} />Marcar como última hora</label>
          <label className="tick"><input type="checkbox" name="is_featured" defaultChecked={post?.is_featured} />Destacar en el carrusel del Home</label>
          <label>Patrocinador<input name="sponsor" maxLength={120} defaultValue={post?.sponsor} /><small>Solo si es contenido pagado. La noticia queda marcada como patrocinada en todo el sitio.</small></label>
          <label>Frase de Cami<textarea name="cami_quote" rows={2} maxLength={240} defaultValue={post?.cami_quote} /><small>La noticia más reciente con frase ocupa “La nota del día”, firmada por Cami. Solo con una frase que Cami haya aprobado.</small></label>
        </>}
        <details><summary>Dirección y Google</summary>
          <label>Dirección<input name="slug" value={slug} placeholder={slugify(title)} onChange={(e) => setSlug(e.target.value)} onBlur={() => setSlug(slugify(slug))} /><small>Si la cambias después de publicar, la anterior redirige a la nueva.</small></label>
          <label>Título para Google<input name="seo_title" maxLength={120} defaultValue={post?.seo_title} placeholder={title} /></label>
          <label>Descripción para Google<textarea name="seo_description" rows={3} maxLength={300} defaultValue={post?.seo_description} /></label>
        </details>
      </fieldset>
      {!readOnly && <div className="bar">
        <p role="status" className={result.error ? "error" : "good"}>{pending ? "Guardando…" : result.error ?? result.ok ?? (dirty ? "Hay cambios sin guardar" : "")}</p>
        <div className="inline">
          {isEditor && status !== "draft" && <B intent="draft">{status === "published" ? "Despublicar" : "Pasar a borrador"}</B>}
          {isEditor && post && status !== "archived" && <B intent="archive">Archivar</B>}
          <B intent="save" main={isEditor && status === "published"}>{status === "published" ? "Guardar cambios" : status === "draft" ? "Guardar borrador" : "Guardar"}</B>
          {!isEditor && <B intent="review" main>Enviar a revisión</B>}
          {isEditor && status !== "published" && <B intent="publish" main>{future ? "Programar" : "Publicar"}</B>}
        </div>
      </div>}
    </form>
  );
}

import Link from "next/link";
import { SOCIAL } from "@/lib/brand";
import { pickAd, splitBody, type Ad } from "@/lib/pauta";
import { postPath, type Card } from "@/lib/cards";
import { SITE_URL } from "@/lib/env";
import { dateTime } from "@/lib/posts";
import type { FullPost } from "@/lib/public-data";
import { readingMinutes } from "@/lib/texto";
import { Cover } from "./Cover";
import { Headline } from "./Headline";
import { Icon } from "./Icon";
import { Newsletter } from "./Newsletter";
import { PautaBanner } from "./PautaBanner";
import { ShareBar } from "./ShareBar";
import { StoryCard } from "./StoryCard";
import { VideoPlayer } from "./VideoPlayer";

export function Article({ post: p, related, ads = [], newsletter }: { post: FullPost; related: Card[]; ads?: Ad[]; newsletter?: boolean }) {
  const published = p.published_at ?? p.updated_at;
  const updated = new Date(p.edited_at).getTime() - Math.max(new Date(published).getTime(), new Date(p.created_at).getTime()) > 10 * 60_000;
  // Una nota patrocinada no compite con otros anuncios y sus enlaces se declaran como pagados.
  const inside = p.sponsor ? undefined : pickAd(ads, "noticia"), side = p.sponsor ? undefined : pickAd(ads, "lateral");
  const html = p.sponsor ? p.body_html.replaceAll('rel="noopener"', 'rel="sponsored noopener"') : p.body_html;
  const [start, rest] = inside ? splitBody(html) : [html, ""];
  return <>
    <div className="progress" aria-hidden="true" />
    <article className="sheet">
      <header className="column">
        <p className="kicker"><Link href={`/${p.categories.slug}`} prefetch={false}>{p.categories.name}</Link>{[p.city, p.department].filter(Boolean).length > 0 && <span>{[p.city, p.department].filter(Boolean).join(", ")}</span>}</p>
        {p.sponsor && <p className="paid-note"><b>Contenido patrocinado</b> por {p.sponsor}. No lo elaboró la redacción.</p>}
        <h1 className="sheet-title headline"><Headline text={p.title} /></h1>
        {p.dek && <p className="sheet-dek">{p.dek}</p>}
        <div className="byline"><p><b>{p.byline}</b><br /><time dateTime={published}>{dateTime(published)}</time>, {readingMinutes(p.body_html)} min de lectura{updated && <><br />Actualizada: <time dateTime={p.edited_at}>{dateTime(p.edited_at)}</time></>}</p><ShareBar url={SITE_URL + postPath(p)} title={p.title} /></div>
      </header>
      <figure className="hero"><div><Cover post={p} sizes="(min-width: 1100px) 1040px, 100vw" first /></div>
        {p.cover_path && <figcaption>{p.cover_credit && `Imagen: ${p.cover_credit}. `}{p.cover_is_ai && "Creada o alterada con inteligencia artificial."}</figcaption>}
      </figure>
      <div className="column body" style={side && { "--side": `${Math.round(300 * side.height / side.width) + 60}px` } as React.CSSProperties} data-side={side ? "" : undefined}>
        {side && <div className="side-slot"><PautaBanner ad={side} /></div>}
        {p.cami_quote && <p className="voice quote">{p.cami_quote} <span className="signed">Cami</span></p>}
        <div className="prose" dangerouslySetInnerHTML={{ __html: start }} />
        {inside && <PautaBanner ad={inside} className="inside" />}
        {rest && <div className="prose" dangerouslySetInnerHTML={{ __html: rest }} />}
        {p.video_url && <div className="article-video"><VideoPlayer url={p.video_url} title={p.title}><Cover post={p} sizes="360px" /></VideoPlayer></div>}
        {p.correction && <aside className="correction"><h2>Corrección</h2><p>{p.correction}</p></aside>}
        {p.sources.length > 0 && <section className="sources"><h2>Fuentes</h2><ul>{p.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener">{s.title}</a></li>)}</ul></section>}
        {p.tags.length > 0 && <ul className="tags" aria-label="Etiquetas">{p.tags.map((t) => <li key={t}><Link href={`/buscar?q=${encodeURIComponent(t)}`} prefetch={false}>{t}</Link></li>)}</ul>}
      </div>
    </article>
    <aside className="follow-strip glass"><p>Sigue a La Nota de Cami</p><a className="button" href={SOCIAL.instagram} target="_blank" rel="noopener"><span><Icon name="instagram" /> Instagram</span></a><a className="button" href={SOCIAL.tiktok} target="_blank" rel="noopener"><span><Icon name="tiktok" /> TikTok</span></a></aside>
    {newsletter && <section className="card amber pad article-join"><Newsletter origin="noticia" /></section>}
    {related.length > 0 && <section aria-labelledby="relacionadas"><h2 id="relacionadas" className="page-title small">Más para leer</h2><div className="stories">{related.map((r) => <StoryCard key={r.id} post={r} showCategory />)}</div></section>}
  </>;
}

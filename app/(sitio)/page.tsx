import Link from "next/link";
import type { ReactNode } from "react";
import { Carousel } from "@/components/Carousel";
import { Cover } from "@/components/Cover";
import { Headline } from "@/components/Headline";
import { Icon } from "@/components/Icon";
import { LiveRefresh } from "@/components/LiveRefresh";
import { PostLink } from "@/components/PostLink";
import { PostTime } from "@/components/PostTime";
import { Regions } from "@/components/Regions";
import { Scene } from "@/components/Scene";
import { SendNote } from "@/components/SendNote";
import { VideoPlayer } from "@/components/VideoPlayer";
import { layoutBento } from "@/lib/bento";
import { SOCIAL } from "@/lib/brand";
import type { Card } from "@/lib/cards";
import { HOME_BLOCKS } from "@/lib/home";
import { getHome } from "@/lib/public-data";

export const revalidate = 30; // Una noticia programada aparece sola, sin que nadie toque el panel.

const Section = ({ post }: { post: Card }) => <h2><Link href={`/${post.categories.slug}`} prefetch={false}>{post.categories.name}</Link></h2>;
const More = ({ posts }: { posts: Card[] }) => posts.length > 0 && <ul className="more">{posts.map((p) => <li key={p.id}><h3><PostLink post={p} /></h3></li>)}</ul>;

/** Tarjeta con imagen dominante y panel de vidrio. */
const photo = (posts: Card[]) => posts[0] && <><Cover post={posts[0]} sizes="(min-width: 1024px) 440px, 100vw" /><div className="photo-panel glass"><Section post={posts[0]} /><h3 className="lead"><PostLink post={posts[0]} /></h3>{posts.length > 2 && <More posts={posts.slice(1, 2)} />}</div></>;
/** Tarjeta de solo texto. */
const text = (posts: Card[]) => posts[0] && <><Section post={posts[0]} /><h3 className="lead"><PostLink post={posts[0]} /></h3><p className="dek">{posts[0].dek}</p><More posts={posts.slice(1, 3)} /></>;
const follow = (icon: "instagram" | "tiktok", name: string) => <><Icon name={icon} size={44} /><h2>{name}</h2><p>@lanotadecami</p><a className="button" href={SOCIAL[icon]} target="_blank" rel="noopener" aria-label={`Seguir en ${name}`}>Seguir</a></>;

export default async function Home() {
  const home = await getHome();
  const s = home?.sections ?? {};
  const note = home?.note, video = home?.video, week = s["resumen-semanal"] ?? [];
  const cards: Record<string, { look: string; body: ReactNode }> = {
    carrusel: { look: "bare", body: home?.carousel.length ? <Carousel posts={home.carousel} /> : null },
    ultimas: { look: "glass pad latest", body: home?.latest.length ? <>
      <h2><Link href="/ultimas" prefetch={false}>Últimas noticias</Link></h2>
      <ol>{home.latest.slice(0, 7).map((p) => <li key={p.id}><PostTime date={p.published_at} short /><h3><PostLink post={p} /></h3></li>)}</ol>
    </> : null },
    video: { look: "video", body: video ? <>
      <VideoPlayer url={video.video_url} title={video.title}><Cover post={video} sizes="(min-width: 1024px) 330px, 100vw" /></VideoPlayer>
      <div className="video-foot"><h2>En video</h2><h3><PostLink post={video} /></h3></div>
    </> : <>
      <img src="/img/portada-video.webp" alt="Portada de La Nota de Cami: Distrital lanza la programación oficial del Festival de Verano, Bogotá 2026" width={720} height={1243} loading="lazy" />
      <div className="video-foot"><h2>En video</h2><a className="button" href={SOCIAL.instagram} target="_blank" rel="noopener">Ver en Instagram</a></div>
    </> },
    nota: { look: "blue note", body: note ? <>
      <div className="note-photo">{note.cover_path ? <Cover post={note} sizes="(min-width: 1024px) 680px, 100vw" /> : <img src="/img/cami-estudio.webp" alt="Cami en el estudio de La Nota de Cami" width={728} height={487} loading="lazy" />}</div>
      <div className="note-text">
        <div className="globe-rule" aria-hidden="true"><Icon name="globe" size={36} /></div>
        <h2>La nota del día</h2>
        <h3 className="headline"><PostLink post={note}><Headline text={note.title} /></PostLink></h3>
        {note.cami_quote ? <p className="voice">{note.cami_quote} <span className="signed">Cami</span></p> : <p className="dek">{note.dek}</p>}
      </div>
    </> : null },
    leido: { look: "glass pad read", body: (home?.mostRead.length ?? 0) >= 3 ? <>
      <h2>Lo más leído</h2><ol>{home!.mostRead.map((p) => <li key={p.id}><h3><PostLink post={p} /></h3></li>)}</ol>
    </> : null },
    colombia: { look: "photo", body: photo(s.colombia ?? []) },
    politica: { look: "glass pad", body: text(s.politica ?? []) },
    economia: { look: "amber pad", body: text(s.economia ?? []) },
    caribe: { look: "glass pad", body: home?.caribe.length ? <Regions posts={home.caribe} /> : null },
    internacional: { look: "photo", body: photo(s.internacional ?? []) },
    deportes: { look: "paper pad", body: text(s.deportes ?? []) },
    instagram: { look: "blue follow", body: follow("instagram", "Instagram") },
    tiktok: { look: "night follow", body: follow("tiktok", "TikTok") },
    resumen: { look: "glass split", body: week[0] ? <>
      {week[0].cover_path ? <Cover post={week[0]} sizes="(min-width: 640px) 330px, 100vw" /> : <Scene name="microfono" />}
      <div className="pad"><Section post={week[0]} /><h3 className="lead"><PostLink post={week[0]} /></h3><p className="dek">{week[0].dek}</p><More posts={week.slice(1, 4)} /></div>
    </> : null },
    enviar: { look: "glass pad", body: <SendNote /> },
  };
  return <>
    <h1 className="sr-only">La Nota de Cami: noticias de Colombia</h1>
    {!home?.latest.length && <p className="empty">Estamos preparando las primeras notas. Mientras tanto, síguenos en Instagram y TikTok.</p>}
    <div className="bento">
      {layoutBento(HOME_BLOCKS, (id) => Boolean(cards[id].body)).map((b) => (
        <section key={b.id} id={b.id} className={`card ${cards[b.id].look} ${b.tall ? "tall" : ""}`}
          style={{ "--d": b.desktop, "--t": b.tablet, "--m": b.mobile } as React.CSSProperties}>
          {cards[b.id].body}
        </section>
      ))}
    </div>
    <LiveRefresh />
  </>;
}

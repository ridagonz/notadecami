import Link from "next/link";
import type { ReactNode } from "react";
import { Carousel } from "@/components/Carousel";
import { Cover } from "@/components/Cover";
import { Headline } from "@/components/Headline";
import { Icon } from "@/components/Icon";
import { LiveRefresh } from "@/components/LiveRefresh";
import { Newsletter } from "@/components/Newsletter";
import { PautaBanner } from "@/components/PautaBanner";
import { PostLink } from "@/components/PostLink";
import { PostTime } from "@/components/PostTime";
import { Regions } from "@/components/Regions";
import { Scene } from "@/components/Scene";
import { SendNote } from "@/components/SendNote";
import { VideoPlayer } from "@/components/VideoPlayer";
import { layoutBento } from "@/lib/bento";
import { SOCIAL } from "@/lib/brand";
import type { Card } from "@/lib/cards";
import { categoryOf, type Look } from "@/lib/home";
import { pickAd } from "@/lib/pauta";
import { getAds, getHome, type HomeSettings } from "@/lib/public-data";

const Section = ({ post }: { post: Card }) => <h2><Link href={`/${post.categories.slug}`} prefetch={false}>{post.categories.name}</Link></h2>;
const More = ({ posts }: { posts: Card[] }) => posts.length > 0 && <ul className="more">{posts.map((p) => <li key={p.id}><h3><PostLink post={p} /></h3></li>)}</ul>;

/** Tarjeta con imagen dominante y panel de vidrio. */
const photo = (posts: Card[]) => posts[0] && <><Cover post={posts[0]} sizes="(min-width: 1024px) 440px, 100vw" /><div className="photo-panel glass"><Section post={posts[0]} /><h3 className="lead"><PostLink post={posts[0]} /></h3>{posts.length > 2 && <More posts={posts.slice(1, 2)} />}</div></>;
/** Tarjeta de solo texto. */
const text = (posts: Card[]) => posts[0] && <><Section post={posts[0]} /><h3 className="lead"><PostLink post={posts[0]} /></h3><p className="dek">{posts[0].dek}</p><More posts={posts.slice(1, 3)} /></>;
const follow = (icon: "instagram" | "tiktok", name: string) => <><Icon name={icon} size={44} /><h2>{name}</h2><p>@lanotadecami</p><a className="button" href={SOCIAL[icon]} target="_blank" rel="noopener" aria-label={`Seguir en ${name}`}>Seguir</a></>;

const split = (posts: Card[]) => posts[0] && <>
  {posts[0].cover_path ? <Cover post={posts[0]} sizes="(min-width: 640px) 330px, 100vw" /> : <Scene name="microfono" />}
  <div className="pad"><Section post={posts[0]} /><h3 className="lead"><PostLink post={posts[0]} /></h3><p className="dek">{posts[0].dek}</p><More posts={posts.slice(1, 4)} /></div>
</>;
const SECTION: Record<Look, [string, (posts: Card[]) => ReactNode]> = {
  foto: ["photo", photo], vidrio: ["glass pad", text], ambar: ["amber pad", text], claro: ["paper pad", text], partida: ["glass split", split],
  regiones: ["glass pad", (posts) => posts.length > 0 && <Regions posts={posts} />],
};

export async function HomeView({ settings }: { settings: HomeSettings }) {
  const [home, ads] = await Promise.all([getHome(settings), getAds()]);
  const note = home?.note, video = home?.video;
  const banner = (place: "carrusel" | "bloques") => { const ad = pickAd(ads, place); return { look: "banner", body: ad && <PautaBanner ad={ad} /> }; };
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
    instagram: { look: "blue follow", body: follow("instagram", "Instagram") },
    tiktok: { look: "night follow", body: follow("tiktok", "TikTok") },
    "pauta-carrusel": banner("carrusel"),
    "pauta-bloques": banner("bloques"),
    boletin: { look: "amber pad", body: settings.newsletter && <Newsletter origin="portada" /> },
    enviar: { look: "glass pad", body: <SendNote /> },
  };
  for (const b of settings.blocks) if (categoryOf(b.id)) { const [look, body] = SECTION[b.look ?? "vidrio"]; cards[b.id] = { look, body: body(home?.sections[b.id] ?? []) }; }
  return <>
    <h1 className="sr-only">La Nota de Cami: noticias de Colombia</h1>
    {!home?.latest.length && <p className="empty">Estamos preparando las primeras notas. Mientras tanto, síguenos en Instagram y TikTok.</p>}
    <div className="bento">
      {layoutBento(settings.blocks, (id) => Boolean(cards[id].body)).map((b) => (
        <section key={b.id} id={b.id.replace("c:", "seccion-")} className={`card ${cards[b.id].look} ${b.tall ? "tall" : ""}`}
          style={{ "--d": b.desktop, "--t": b.tablet, "--m": b.mobile } as React.CSSProperties}>
          {cards[b.id].body}
        </section>
      ))}
    </div>
    <LiveRefresh />
  </>;
}

"use client";
import { useEffect, useRef, useState } from "react";
import type { Card } from "@/lib/cards";
import { Cover } from "./Cover";
import { Headline } from "./Headline";
import { Icon } from "./Icon";
import { PostTime } from "./PostTime";
import { PostLink } from "./PostLink";

export function Carousel({ posts }: { posts: Card[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);

  const go = (to: number) => {
    const el = track.current;
    if (!el) return;
    const next = (to + posts.length) % posts.length;
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: next * el.clientWidth, behavior: smooth ? "smooth" : "instant" });
  };

  useEffect(() => {
    if (paused || held) return;
    const timer = setTimeout(() => !document.hidden && go(index + 1), 6000);
    return () => clearTimeout(timer);
  });

  return (
    <section className="carousel" aria-roledescription="carrusel" aria-label="Noticias principales"
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setHeld(true)} onBlur={() => setHeld(false)}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(index + 1); if (e.key === "ArrowLeft") go(index - 1); }}>
      <div className="track" ref={track}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {posts.map((post, i) => (
          <article key={post.id} className="slide" aria-roledescription="diapositiva" aria-label={`${i + 1} de ${posts.length}`} inert={i !== index}>
            <Cover post={post} sizes="(min-width: 1024px) 900px, 100vw" first={i === 0} />
            <div className="slide-panel glass">
              <p className="meta"><b>{post.categories.name}</b> <PostTime date={post.published_at} full /></p>
              <h2 className="headline"><PostLink post={post}><Headline text={post.title} /></PostLink></h2>
              <p className="dek">{post.dek}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="controls">
        <button className="round" onClick={() => go(index - 1)} aria-label="Noticia anterior"><Icon name="prev" /></button>
        <div className="dots">
          {posts.map((post, i) => (
            <button key={post.id} onClick={() => go(i)} aria-label={`Ver noticia ${i + 1}`} aria-current={i === index || undefined}><span>{i + 1}</span></button>
          ))}
        </div>
        <button className="round" onClick={() => go(index + 1)} aria-label="Noticia siguiente"><Icon name="next" /></button>
        <button className="round" onClick={() => setPaused(!paused)} aria-label={paused ? "Reanudar rotación" : "Pausar rotación"}><Icon name={paused ? "play" : "pause"} size={18} /></button>
      </div>
    </section>
  );
}

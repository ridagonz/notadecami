"use client";
import { useState } from "react";
import type { Card } from "@/lib/cards";
import { Icon } from "./Icon";
import { PostLink } from "./PostLink";

export function Breaking({ items }: { items: Card[] }) {
  const [paused, setPaused] = useState(false);
  if (!items.length) return null;
  const list = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} inert={copy}>{items.map((p) => <li key={p.id}><PostLink post={p} /></li>)}</ul>
  );
  return (
    <section className="breaking" aria-label="Última hora">
      <div className="wrap">
        <strong>Última hora</strong>
        <div className="ticker" data-paused={paused || undefined}><div>{list(false)}{list(true)}</div></div>
        <button onClick={() => setPaused(!paused)} aria-label={paused ? "Reanudar titulares" : "Pausar titulares"}><Icon name={paused ? "play" : "pause"} size={18} /></button>
      </div>
    </section>
  );
}

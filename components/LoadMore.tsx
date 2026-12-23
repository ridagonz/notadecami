"use client";
import { useState } from "react";
import type { Card } from "@/lib/cards";
import { StoryCard } from "./StoryCard";

/** Agrega noticias debajo de las que ya vienen en la página. */
export function LoadMore({ category, start, size, shown }: { category?: string; start: number; size: number; shown: string[] }) {
  const [posts, setPosts] = useState<Card[]>([]);
  const [from, setFrom] = useState(start);
  const [state, setState] = useState<"ready" | "loading" | "error" | "end">("ready");
  const load = async () => {
    setState("loading");
    try {
      const answer = await fetch(`/api/noticias?${new URLSearchParams({ desde: String(from), ...(category && { categoria: category }) })}`);
      if (!answer.ok) throw new Error();
      const next: Card[] = await answer.json();
      // Si entró una noticia nueva mientras tanto, la lista se corre: se descartan las repetidas.
      setPosts((was) => [...was, ...next.filter((p) => !shown.includes(p.id) && !was.some((w) => w.id === p.id))]);
      setFrom(from + next.length);
      setState(next.length < size ? "end" : "ready");
    } catch { setState("error"); }
  };
  return <>
    {posts.map((p) => <StoryCard key={p.id} post={p} showCategory={!category} />)}
    <div className="load-more">
      {state !== "end" && <button className="button" onClick={load} disabled={state === "loading"}>{state === "loading" ? "Cargando…" : "Cargar más"}</button>}
      <p role="status">{state === "error" ? "No se pudieron cargar. Revisa tu conexión e intenta de nuevo." : state === "end" ? "No hay más noticias." : ""}</p>
    </div>
  </>;
}

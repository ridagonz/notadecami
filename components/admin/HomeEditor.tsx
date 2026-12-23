"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveBlocks, saveCarousel } from "@/app/admin/(panel)/portada/actions";
import type { Answer } from "@/app/admin/auth-actions";
import type { Size } from "@/lib/bento";
import { LOOKS, SIZE_NAMES, sizesFor, type HomeBlock, type Look } from "@/lib/home";
import { SortableList } from "./SortableList";

function useSave() {
  const [state, setState] = useState<Answer>({});
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);
  const save = (action: () => Promise<Answer>) => start(async () => {
    const answer = await action().catch(() => ({ error: "No hay conexión con el servidor. Tus cambios siguen aquí: intenta de nuevo." }));
    setState(answer);
    if (!("error" in answer && answer.error)) setDirty(false);
  });
  const status = <p role="status" className={state.error ? "error" : "good"}>{pending ? "Guardando…" : dirty && !state.error ? "Hay cambios sin guardar" : state.error ?? state.ok}</p>;
  return { save, pending, dirty, status, touch: () => { setDirty(true); setState({}); } };
}

type Story = { id: string; name: string };
export function CarouselEditor({ chosen, recent }: { chosen: Story[]; recent: Story[] }) {
  const [list, setList] = useState(chosen);
  const [q, setQ] = useState("");
  const { save, pending, status, touch } = useSave();
  const change = (next: Story[]) => { setList(next); touch(); };
  const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const options = recent.filter((r) => !list.some((l) => l.id === r.id) && plain(r.name).includes(plain(q))).slice(0, 6);
  return <section className="panel" aria-labelledby="t-carrusel">
    <h2 id="t-carrusel">Carrusel principal</h2>
    <p>Elige hasta cinco noticias y arrástralas para ordenarlas. Si eliges menos, se completa con las más recientes.</p>
    {list.length ? <SortableList items={list} onChange={change} render={(p, i) => <><b className="num">{i + 1}</b><Link href={`/admin/noticias/${p.id}`} className="grow">{p.name}</Link><button type="button" className="btn" onClick={() => change(list.filter((x) => x.id !== p.id))} aria-label={`Quitar ${p.name}`}>Quitar</button></>} />
      : <p className="flash">No has elegido noticias: el carrusel muestra las cinco más recientes.</p>}
    {list.length < 5 && <div className="open">
      <label>Agregar una noticia<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca entre las 100 más recientes" /></label>
      {options.length ? <ul className="pick">{options.map((p) => <li key={p.id}><button type="button" onClick={() => { change([...list, p]); setQ(""); }}><b aria-hidden="true">+</b> {p.name}</button></li>)}</ul> : <p>{recent.length ? "Ninguna noticia publicada coincide." : "Aún no hay noticias publicadas."}</p>}
    </div>}
    <div className="inline end">{status}<button type="button" className="btn main" disabled={pending} onClick={() => save(() => saveCarousel(list.map((p) => p.id)))}>Guardar carrusel</button></div>
  </section>;
}

const VIEWS = { escritorio: [1280, 900], celular: [390, 780] } as const;
export function HomeEditor({ initial, standard, categories, note: savedNote }: { initial: HomeBlock[]; standard: HomeBlock[]; categories: { name: string; slug: string }[]; note: string }) {
  const [blocks, setBlocks] = useState(initial);
  const [note, setNote] = useState(savedNote);
  const [view, setView] = useState<keyof typeof VIEWS>("escritorio");
  const { save, pending, status, touch } = useSave();
  const change = (next: HomeBlock[]) => { setBlocks(next); touch(); };
  const edit = (id: string, part: Partial<HomeBlock>) => change(blocks.map((b) => (b.id === id ? { ...b, ...part } : b)));
  const data = blocks.map(({ id, size, active, look }) => ({ id, size, active, look }));

  // La vista previa espera a que termines de mover antes de recargar.
  const wanted = `/vista-previa/portada?${new URLSearchParams({ nota: note, b: JSON.stringify(data) })}`;
  const [src, setSrc] = useState(wanted);
  useEffect(() => { const timer = setTimeout(() => setSrc(wanted), 600); return () => clearTimeout(timer); }, [wanted]);
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  const [w, h] = VIEWS[view], scale = Math.min(1, room / w);

  return <section className="panel" aria-labelledby="t-bloques">
    <h2 id="t-bloques">Bloques</h2>
    <p>Enciende, ordena y cambia el tamaño de cada bloque. Si a una fila le sobra espacio, sus bloques se ensanchan para llenarla.</p>
    <div className="home-editor">
      <div>
        <SortableList items={blocks} onChange={change} isOff={(b) => !b.active} render={(b) => <>
          <label className="tick grow"><input type="checkbox" checked={b.active} onChange={(e) => edit(b.id, { active: e.target.checked })} />{b.name}</label>
          {b.active && <span className="opts">
            {sizesFor(b.id).length > 1 && <select aria-label={`Tamaño de ${b.name}`} value={b.size} onChange={(e) => edit(b.id, { size: e.target.value as Size })}>{sizesFor(b.id).map((s) => <option key={s} value={s}>{SIZE_NAMES[s]}</option>)}</select>}
            {b.look && <select aria-label={`Diseño de ${b.name}`} value={b.look} onChange={(e) => edit(b.id, { look: e.target.value as Look })}>{Object.entries(LOOKS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}
          </span>}
        </>} />
        <label>Categoría de respaldo para “La nota del día”<select value={note} onChange={(e) => { setNote(e.target.value); touch(); }}>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select><small>Se usa cuando ninguna noticia tiene frase de Cami. En ese caso el bloque no lleva su firma.</small></label>
        <p className="hint">Un bloque encendido no aparece si no tiene contenido: por ejemplo, publicidad sin campaña vigente o una categoría sin noticias.</p>
      </div>
      <div className="look">
        <div className="tabs" role="group" aria-label="Tamaño de la vista previa">{(Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map((v) => <button type="button" key={v} className="btn" aria-pressed={view === v} onClick={() => setView(v)}>{v === "escritorio" ? "Escritorio" : "Celular"}</button>)}</div>
        <div ref={box} className="stage" style={{ height: h * scale }}>
          {room > 0 && <iframe src={src} title={`Vista previa en ${view}`} style={{ width: w, height: h, transform: `scale(${scale})`, left: (room - w * scale) / 2 }} />}
        </div>
      </div>
    </div>
    <div className="bar">{status}<div className="inline"><button type="button" className="btn" onClick={() => change(standard)}>Volver a la distribución inicial</button><button type="button" className="btn main" disabled={pending} onClick={() => save(() => saveBlocks(data, note))}>Guardar portada</button></div></div>
  </section>;
}

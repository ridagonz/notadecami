"use client";
import { useActionState, useState } from "react";
import { categoryAction } from "@/app/admin/(panel)/categorias/actions";
import type { Category } from "@/lib/posts";

export function Categories({ list }: { list: (Category & { total: number })[] }) {
  const [state, action, pending] = useActionState(categoryAction, {});
  const [open, setOpen] = useState("");
  return <>
    <p role="status" className={state.error ? "error" : "good"}>{state.error ?? state.ok}</p>
    <form action={action} className="filters"><label>Categoría nueva<input name="name" maxLength={60} required /></label><button className="btn main" name="intent" value="create" disabled={pending}>Crear</button></form>
    <ul className="rows">{list.map((c, i) => (
      <li key={c.id + c.name + c.slug}>
        <div><b>{c.name}</b><small>/{c.slug}, {c.total} {c.total === 1 ? "noticia" : "noticias"}</small></div>
        <form action={action} className="inline"><input type="hidden" name="id" value={c.id} />
          <button className="btn" name="intent" value="up" disabled={pending || i === 0} aria-label={`Subir ${c.name}`}>Subir</button>
          <button className="btn" name="intent" value="down" disabled={pending || i === list.length - 1} aria-label={`Bajar ${c.name}`}>Bajar</button>
          <button type="button" className="btn" aria-expanded={open === c.id} aria-label={`Editar ${c.name}`} onClick={() => setOpen(open === c.id ? "" : c.id)}>Editar</button>
        </form>
        {open === c.id && <div className="open">
          <form action={action} className="filters"><input type="hidden" name="id" value={c.id} /><label>Nombre<input name="name" defaultValue={c.name} maxLength={60} required /></label><label>Dirección<input name="slug" defaultValue={c.slug} required /></label><button className="btn main" name="intent" value="rename" disabled={pending}>Guardar</button></form>
          {list.length > 1 && <form action={action} className="filters"><input type="hidden" name="id" value={c.id} /><label>Al eliminarla, mover sus noticias a<select name="move_to" defaultValue="" required><option value="" disabled>Elige una</option>{list.filter((x) => x.id !== c.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label><button className="btn danger" name="intent" value="delete" disabled={pending}>Eliminar categoría</button></form>}
        </div>}
      </li>))}</ul>
  </>;
}

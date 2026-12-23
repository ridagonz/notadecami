import Link from "next/link";
import { SearchForm } from "@/components/SearchForm";
import { StoryCard } from "@/components/StoryCard";
import { PAGE_SIZE, searchPosts } from "@/lib/public-data";
export const metadata = { title: "Buscar", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const q = one(raw.q).trim().slice(0, 100), page = Math.min(200, Math.max(1, Number.parseInt(one(raw.pagina)) || 1));
  const { results, total } = q ? await searchPosts(q, page) : { results: [], total: 0 };
  const link = (n: number) => `/buscar?${new URLSearchParams({ q, pagina: String(n) })}`;
  return <>
    <h1 className="page-title">Buscar</h1>
    <SearchForm q={q} focus={!q} />
    {q && <p className="empty" role="status">{total === 0 ? <>No encontramos noticias sobre “{q}”. Prueba con menos palabras o revisa la <Link href="/ultimas">lista completa</Link>.</> : `${total} ${total === 1 ? "resultado" : "resultados"} para “${q}”`}</p>}
    <div className="stories">{results.map((p) => <StoryCard key={p.id} post={p} showCategory />)}</div>
    {total > PAGE_SIZE && <nav className="pager" aria-label="Páginas de resultados">{page > 1 && <Link className="button" href={link(page - 1)}>Anterior</Link>}<span>Página {page} de {Math.ceil(total / PAGE_SIZE)}</span>{page * PAGE_SIZE < total && <Link className="button" href={link(page + 1)}>Siguiente</Link>}</nav>}
  </>;
}

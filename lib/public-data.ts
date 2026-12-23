import "server-only";
import { cache } from "react";
import { CARD_FIELDS, type Card, type MenuItem } from "./cards";
import { isConfigured } from "./env";
import { pickFeatured } from "./home";
import type { PostRow } from "./posts";
import { publicClient } from "./supabase/public";
import { serviceClient } from "./supabase/server";

export const PAGE_SIZE = 12;
export type FullPost = PostRow & Card;

/** Si la base falla, lanza: la página muestra el aviso de error y no una portada vacía que quedaría guardada. */
function must<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(`Base de datos: ${error.message}`);
  return data as T;
}
const cards = () => publicClient().from("posts").select(CARD_FIELDS).eq("status", "published").lte("published_at", new Date().toISOString()).is("deleted_at", null)
  .order("published_at", { ascending: false }).order("id");

export const getSite = cache(async () => {
  if (!isConfigured) return { menu: [] as MenuItem[], breaking: [] as Card[], hasDemo: false };
  const [menu, breaking, demo] = await Promise.all([
    publicClient().from("categories").select("name, slug").order("position"),
    cards().eq("is_breaking", true).limit(6).returns<Card[]>(),
    cards().not("demo_scene", "is", null).limit(1),
  ]);
  return { menu: must(menu) as MenuItem[], breaking: must(breaking), hasDemo: must(demo).length > 0 };
});

export async function getList({ category, from = 0, size = PAGE_SIZE }: { category?: string; from?: number; size?: number } = {}): Promise<Card[]> {
  if (!isConfigured) return [];
  const query = cards().range(from, from + size - 1);
  return must(await (category ? query.eq("categories.slug", category) : query).returns<Card[]>());
}

async function getMostRead(): Promise<Card[]> {
  if (!process.env.SUPABASE_SECRET_KEY) return [];
  const ranking = must(await serviceClient().rpc("most_read", { total: 5 })) as { post_id: string }[];
  if (!ranking.length) return [];
  const found = must(await cards().in("id", ranking.map((r) => r.post_id)).returns<Card[]>());
  return ranking.flatMap((r) => found.find((p) => p.id === r.post_id) ?? []);
}

export async function getHome() {
  if (!isConfigured) return null;
  const names = ["colombia", "politica", "economia", "internacional", "deportes", "resumen-semanal"];
  const [latest, featured, quoted, videos, mostRead, caribe, ...lists] = await Promise.all([
    getList({ size: 12 }),
    cards().eq("is_featured", true).limit(5).returns<Card[]>().then(must),
    cards().neq("cami_quote", "").limit(1).returns<Card[]>().then(must),
    cards().neq("video_url", "").limit(1).returns<Card[]>().then(must),
    getMostRead(),
    getList({ category: "caribe", size: 24 }),
    ...names.map((category) => getList({ category, size: 8 })),
  ]);
  const carousel = pickFeatured(latest as Card[], featured as Card[]);
  // Sin frase de Cami, el bloque muestra la noticia más reciente de Colombia y no lleva su firma.
  const note: Card | undefined = (quoted as Card[])[0] ?? (lists[0] as Card[]).find((p) => !carousel.includes(p)) ?? (lists[0] as Card[])[0];
  const used = new Set([...carousel, note].map((p) => p?.id));
  const sections = Object.fromEntries(names.map((name, i) => {
    const all = lists[i] as Card[];
    return [name, [...all.filter((p) => !used.has(p.id)), ...all.filter((p) => used.has(p.id))]];
  }));
  return { latest, carousel, note, video: (videos as Card[])[0], mostRead, caribe, sections };
}

export const getCategory = cache(async (slug: string) => {
  if (!isConfigured) return null;
  return must(await publicClient().from("categories").select("id, name, slug").eq("slug", slug).maybeSingle<MenuItem & { id: string }>()) as (MenuItem & { id: string }) | null;
});
export async function getMovedCategory(slug: string): Promise<string | null> {
  if (!isConfigured) return null;
  const row = must(await publicClient().from("category_slugs").select("categories!inner (slug)").eq("old_slug", slug).maybeSingle()) as unknown as { categories: MenuItem } | null;
  return row?.categories.slug ?? null;
}

const FULL = `*, categories!inner (name, slug)`;
export const getPost = cache(async (slug: string): Promise<FullPost | null> => {
  if (!isConfigured) return null;
  return must(await publicClient().from("posts").select(FULL).eq("slug", slug).eq("status", "published").lte("published_at", new Date().toISOString()).is("deleted_at", null).maybeSingle<FullPost>());
});
export async function getMovedPost(path: string): Promise<Card | null> {
  if (!isConfigured) return null;
  const row = must(await publicClient().from("post_redirects").select("posts!inner (slug, categories!inner (name, slug))").eq("old_path", path).maybeSingle()) as unknown as { posts: Card } | null;
  return row?.posts ?? null;
}

/** Primero las que comparten etiqueta; se completa con la misma categoría. */
export async function getRelated(post: FullPost): Promise<Card[]> {
  const [tagged, same] = await Promise.all([
    post.tags.length ? cards().overlaps("tags", post.tags).neq("id", post.id).limit(3).returns<Card[]>().then(must) : [],
    cards().eq("categories.slug", post.categories.slug).neq("id", post.id).limit(6).returns<Card[]>().then(must),
  ]);
  return [...new Map([...(tagged as Card[]), ...(same as Card[])].map((p) => [p.id, p])).values()].slice(0, 3);
}

export async function searchPosts(q: string, page: number) {
  if (!isConfigured) return { results: [] as Card[], total: 0 };
  const { data, error, count } = await publicClient().rpc("search_posts", { q }, { count: "exact" }).select(CARD_FIELDS).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error?.code === "PGRST103") return { results: [] as Card[], total: 0 }; // Página fuera de rango.
  return { results: must({ data, error }) as unknown as Card[], total: count ?? 0 };
}

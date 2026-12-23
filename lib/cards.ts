export type SceneName = "andes" | "costa" | "cable" | "estadio" | "mercado" | "microfono" | "capitolio" | "mundo" | "teatro" | "ciudad";
export type Card = {
  id: string; title: string; slug: string; dek: string; published_at: string;
  cover_path: string | null; cover_alt: string; demo_scene: string | null;
  department: string; city: string; video_url: string; cami_quote: string; sponsor: string;
  categories: { name: string; slug: string };
};
export type MenuItem = { name: string; slug: string };
export const CARD_FIELDS = "id, title, slug, dek, published_at, cover_path, cover_alt, demo_scene, department, city, video_url, cami_quote, sponsor, categories!inner (name, slug)";
export const postPath = (p: Pick<Card, "slug" | "categories">) => `/${p.categories.slug}/${p.slug}`;

const BY_CATEGORY: Record<string, SceneName> = { politica: "capitolio", economia: "mercado", colombia: "andes", caribe: "costa", bogota: "ciudad", internacional: "mundo", deportes: "estadio" };
/** Ilustración de la marca para las noticias sin fotografía. */
export const sceneFor = (p: Pick<Card, "demo_scene" | "categories">) => (p.demo_scene as SceneName | null) ?? BY_CATEGORY[p.categories.slug] ?? "microfono";

/** Convierte el enlace de la publicación en la inserción oficial de cada red. */
export function embedUrl(url: string): { network: "Instagram" | "TikTok"; src: string } | null {
  const ig = /instagram\.com\/(?:[\w.]+\/)?(reel|reels|p|tv)\/([\w-]+)/i.exec(url);
  if (ig) return { network: "Instagram", src: `https://www.instagram.com/${ig[1].toLowerCase() === "reels" ? "reel" : ig[1].toLowerCase()}/${ig[2]}/embed/` };
  const tt = /tiktok\.com\/@[\w.-]+\/video\/(\d+)/i.exec(url);
  return tt ? { network: "TikTok", src: `https://www.tiktok.com/player/v1/${tt[1]}?autoplay=1` } : null;
}

import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";
import { isPending, PAGES } from "@/lib/pages";
import { getSitemapPosts } from "@/lib/public-data";

export const revalidate = 30;

/** Solo páginas con contenido: sin categorías vacías ni textos institucionales por completar. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getSitemapPosts();
  const newest = new Map<string, string>();
  for (const p of posts) if (p.changed > (newest.get(p.category) ?? "")) newest.set(p.category, p.changed);
  const latest = [...newest.values()].sort().at(-1);
  return [
    { url: `${SITE_URL}/`, lastModified: latest },
    ...(posts.length ? [{ url: `${SITE_URL}/ultimas`, lastModified: latest }] : []),
    ...[...newest].map(([slug, lastModified]) => ({ url: `${SITE_URL}/${slug}`, lastModified })),
    ...posts.map((p) => ({ url: `${SITE_URL}/${p.category}/${p.slug}`, lastModified: p.changed })),
    ...Object.keys(PAGES).filter((slug) => !isPending(slug)).map((slug) => ({ url: `${SITE_URL}/${slug}` })),
  ];
}

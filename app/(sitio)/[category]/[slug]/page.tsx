import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Article } from "@/components/Article";
import { CountView } from "@/components/CountView";
import { postPath } from "@/lib/cards";
import { mediaUrl } from "@/lib/env";
import { getAds, getMovedPost, getPost, getRelated, getSettings } from "@/lib/public-data";

export const revalidate = 30;
export const generateStaticParams = () => []; // Cada noticia se genera con su primera visita y queda en caché.
type Props = { params: Promise<{ category: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPost((await params).slug);
  if (!p) return {};
  const title = p.seo_title || p.title, description = p.seo_description || p.dek;
  return {
    title, description, alternates: { canonical: postPath(p) },
    openGraph: { type: "article", locale: "es_CO", siteName: "La Nota de Cami", title, description, url: postPath(p), publishedTime: p.published_at, modifiedTime: p.edited_at, images: p.cover_path ? [{ url: mediaUrl(p.cover_path), alt: p.cover_alt }] : ["/img/cami-estudio.webp"] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function Page({ params }: Props) {
  const { category, slug } = await params;
  const post = await getPost(slug);
  if (!post) {
    const moved = await getMovedPost(`${category}/${slug}`);
    if (moved) permanentRedirect(postPath(moved));
    notFound();
  }
  if (post.categories.slug !== category) permanentRedirect(postPath(post));
  const [related, ads, { newsletter }] = await Promise.all([getRelated(post), getAds(), getSettings()]);
  return <><Article post={post} related={related} ads={ads} newsletter={newsletter} /><CountView id={post.id} /></>;
}

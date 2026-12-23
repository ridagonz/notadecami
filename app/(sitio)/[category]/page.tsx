import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { PostList } from "@/components/PostList";
import { isPending, PAGES } from "@/lib/pages";
import { getCategory, getList, getMovedCategory } from "@/lib/public-data";

export const revalidate = 30;
export const generateStaticParams = () => Object.keys(PAGES).map((category) => ({ category }));
type Props = { params: Promise<{ category: string }> };
const page = (slug: string) => (Object.hasOwn(PAGES, slug) ? PAGES[slug] : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: slug } = await params;
  const info = page(slug);
  if (info) return { title: info.title, description: info.description, alternates: { canonical: `/${slug}` }, ...(isPending(slug) && { robots: { index: false } }) };
  const category = await getCategory(slug);
  if (!category) return {};
  const empty = !(await getList({ category: slug, size: 1 })).length;
  return { title: category.name, description: `Noticias de ${category.name} en La Nota de Cami.`, alternates: { canonical: `/${slug}` }, ...(empty && { robots: { index: false } }) };
}

export default async function Page({ params }: Props) {
  const { category: slug } = await params;
  const info = page(slug);
  if (info) return <article className="sheet"><div className="column"><h1 className="sheet-title">{info.title}</h1><div className="prose" dangerouslySetInnerHTML={{ __html: info.html }} /></div></article>;
  const category = await getCategory(slug);
  if (!category) {
    const moved = await getMovedCategory(slug);
    if (moved) permanentRedirect(`/${moved}`);
    notFound();
  }
  return <><h1 className="page-title">{category.name}</h1><PostList posts={await getList({ category: slug })} category={slug} /></>;
}

import { LiveRefresh } from "@/components/LiveRefresh";
import { PostList } from "@/components/PostList";
import { getList } from "@/lib/public-data";
export const revalidate = 30;
export const metadata = { title: "Últimas noticias", description: "Todas las noticias de La Nota de Cami, de la más reciente a la más antigua.", alternates: { canonical: "/ultimas" } };
export default async function Page() {
  return <><h1 className="page-title">Últimas noticias</h1><PostList posts={await getList()} /><LiveRefresh /></>;
}

import { HomeView } from "@/components/HomeView";
import { getSettings } from "@/lib/public-data";

export const metadata = { alternates: { canonical: "/" } };
export const revalidate = 30; // Una noticia programada aparece sola, sin que nadie toque el panel.
export default async function Home() {
  return <HomeView settings={await getSettings()} />;
}

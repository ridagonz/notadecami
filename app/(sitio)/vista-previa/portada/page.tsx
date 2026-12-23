import { HomeView } from "@/components/HomeView";
import { requireStaff } from "@/lib/auth";
import { readBlocks } from "@/lib/home";
import { getSettings, getSite } from "@/lib/public-data";
export const metadata = { title: "Vista previa de la portada", robots: { index: false, follow: false } };

/** La portada real con la distribución que se está editando, sin guardarla. */
export default async function Page({ searchParams }: { searchParams: Promise<{ b?: string; nota?: string }> }) {
  await requireStaff("editor");
  const { b = "[]", nota } = await searchParams;
  const [settings, { menu }] = await Promise.all([getSettings(), getSite()]);
  let saved: unknown = [];
  try { saved = JSON.parse(b); } catch { /* Una lista ilegible muestra la distribución inicial. */ }
  return <><style>{"a, button, form { pointer-events: none; }"}</style><HomeView settings={{ ...settings, blocks: readBlocks(saved, menu), noteCategory: menu.find((c) => c.slug === nota)?.slug ?? settings.noteCategory }} /></>;
}

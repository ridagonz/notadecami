import { CarouselEditor, HomeEditor } from "@/components/admin/HomeEditor";
import { requireStaff } from "@/lib/auth";
import { readBlocks, sortFeatured } from "@/lib/home";
import { userClient } from "@/lib/supabase/server";
export const metadata = { title: "Portada" };

export default async function Page() {
  await requireStaff("editor");
  const db = await userClient();
  const live = () => db.from("posts").select("id, name:title, published_at").eq("status", "published").lte("published_at", new Date().toISOString()).is("deleted_at", null).order("published_at", { ascending: false });
  const [{ data: settings }, { data: categories }, { data: featured }, { data: recent }] = await Promise.all([
    db.from("site_settings").select("home_blocks, carousel, note_category").single(),
    db.from("categories").select("id, name, slug").order("position"),
    live().eq("is_featured", true).limit(30),
    live().limit(100),
  ]);
  if (!settings || !categories) return <><h1>Portada</h1><p className="error">No se pudo cargar la portada. Recarga la página.</p></>;
  return <>
    <h1>Portada</h1>
    <CarouselEditor chosen={sortFeatured(featured ?? [], settings.carousel).slice(0, 5)} recent={recent ?? []} />
    <HomeEditor initial={readBlocks(settings.home_blocks, categories)} standard={readBlocks([], categories)} categories={categories} note={categories.find((c) => c.id === settings.note_category)?.slug ?? "colombia"} />
  </>;
}

import type { Source } from "./texto";
export type Status = "draft" | "review" | "published" | "archived";
export type PostRow = {
  id: string; title: string; slug: string; dek: string; body_html: string; category_id: string; author_id: string | null; byline: string;
  tags: string[]; cover_path: string | null; cover_alt: string; cover_credit: string; cover_is_ai: boolean; sources: Source[]; correction: string;
  seo_title: string; seo_description: string; department: string; city: string; is_breaking: boolean; is_featured: boolean; video_url: string; cami_quote: string; sponsor: string; demo_scene: string | null;
  status: Status; published_at: string | null; deleted_at: string | null; created_at: string; updated_at: string; edited_at: string;
};
export type Category = { id: string; name: string; slug: string; position: number };

export function statusLabel(p: Pick<PostRow, "status" | "published_at" | "deleted_at">): string {
  if (p.deleted_at) return "En papelera";
  if (p.status === "published") return p.published_at && new Date(p.published_at) > new Date() ? "Programada" : "Publicada";
  return { draft: "Borrador", review: "En revisión", archived: "Archivada" }[p.status];
}
const format = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
export const dateTime = (iso: string | null) => (iso ? format.format(new Date(iso)).replace(/\s/g, " ") : "");
/** Campos que se recuperan al restaurar una versión. */
export const CONTENT_FIELDS = ["title", "dek", "body_html", "byline", "tags", "cover_path", "cover_alt", "cover_credit", "cover_is_ai", "sources", "correction", "video_url", "seo_title", "seo_description", "department", "city"] as const;

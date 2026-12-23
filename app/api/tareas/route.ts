import { revalidatePath } from "next/cache";
import { deliverEvents } from "@/lib/avisos";
import { sameText } from "@/lib/firma";
import { serviceClient } from "@/lib/supabase/server";

export const maxDuration = 60;

/** La llama la base cuando una noticia programada sale al aire o quedan avisos por enviar. */
export async function POST(request: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return Response.json({ error: "Sin configurar" }, { status: 503 });
  const { data } = await serviceClient().from("integrations").select("task_token").single();
  if (!data || !sameText(request.headers.get("authorization") ?? "", `Bearer ${data.task_token}`)) return Response.json({ error: "Sin permiso" }, { status: 401 });
  const { cambios } = await request.json().catch(() => ({ cambios: 1 }));
  if (cambios) revalidatePath("/", "layout");
  return Response.json({ enviados: await deliverEvents() });
}

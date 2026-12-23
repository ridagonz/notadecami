"use server";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { serviceClient, userClient } from "@/lib/supabase/server";

export async function toggleTip(form: FormData) {
  await requireStaff("editor");
  const { error } = await (await userClient()).from("tips").update({ handled: form.get("handled") === "true" }).eq("id", String(form.get("id")));
  if (error) throw new Error("No se pudo actualizar la nota");
  revalidatePath("/admin", "layout");
}
/** Borra también el archivo: atiende solicitudes de eliminación de datos personales. */
export async function deleteTip(form: FormData) {
  await requireStaff("admin");
  const { data, error } = await (await userClient()).from("tips").delete().eq("id", String(form.get("id"))).select("file_path");
  if (error) throw new Error("No se pudo eliminar la nota");
  if (data?.[0]?.file_path) {
    const removed = await serviceClient().storage.from("buzon").remove([data[0].file_path]);
    if (removed.error) console.error("archivo del buzón sin borrar", data[0].file_path, removed.error);
  }
  revalidatePath("/admin", "layout");
}

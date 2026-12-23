"use server";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { SITE_URL } from "@/lib/env";
import { serviceClient, userClient } from "@/lib/supabase/server";
import type { Answer } from "@/app/admin/auth-actions";

export type TeamAnswer = Answer & { link?: string };
const ROLES = ["admin", "editor", "writer"];
const link = (type: string, token: string) => `${SITE_URL}/admin/activar?tipo=${type}&token=${token}`;

export async function teamAction(_: TeamAnswer, form: FormData): Promise<TeamAnswer> {
  await requireStaff("admin");
  const text = (k: string) => String(form.get(k) ?? "").trim();
  const intent = text("intent"), role = text("role"), id = text("id");
  if (intent === "invite") {
    if (!ROLES.includes(role) || text("name").length < 2) return { error: "Completa nombre, correo y rol." };
    const db = serviceClient();
    const { data, error } = await db.auth.admin.generateLink({ type: "invite", email: text("email"), options: { data: { full_name: text("name").slice(0, 120) } } });
    if (error) return { error: error.code === "email_exists" ? "Ese correo ya tiene una cuenta." : "No se pudo crear la invitación. Revisa el correo." };
    // Con la sesión de administración, para que la base valide el permiso.
    const { data: saved } = await (await userClient()).from("profiles").update({ role, active: true }).eq("id", data.user.id).select("id");
    if (!saved?.length) return { error: "La cuenta se creó, pero quedó sin rol. Asígnalo en la lista." };
    revalidatePath("/admin/usuarios");
    return { ok: `Invitación lista para ${text("name")}. Envíale este enlace, que vence en 1 hora:`, link: link("invite", data.properties.hashed_token) };
  }
  if (intent === "link") {
    const { data: person } = await (await userClient()).from("profiles").select("email, active").eq("id", id).maybeSingle();
    if (!person?.active) return { error: "Activa la cuenta antes de generar un enlace." };
    const { data, error } = await serviceClient().auth.admin.generateLink({ type: "recovery", email: person.email });
    if (error) return { error: "No se pudo generar el enlace." };
    return { ok: `Enlace para que ${person.email} cree una contraseña nueva. Vence en 1 hora:`, link: link("recovery", data.properties.hashed_token) };
  }
  if (intent === "save") {
    if (!ROLES.includes(role)) return { error: "Elige un rol." };
    const { data, error } = await (await userClient()).from("profiles").update({ role, active: form.get("active") === "on" }).eq("id", id).select("id");
    if (error || !data?.length) return { error: error?.code === "P0001" ? error.message + "." : "No se pudo guardar el cambio." };
    revalidatePath("/admin/usuarios");
    return { ok: "Cambios guardados." };
  }
  return {};
}

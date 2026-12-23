"use server";
import { redirect } from "next/navigation";
import { getStaff } from "@/lib/auth";
import { userClient } from "@/lib/supabase/server";

export type Answer = { error?: string; ok?: string };

export async function signIn(_: Answer, form: FormData): Promise<Answer> {
  const db = await userClient();
  const { error } = await db.auth.signInWithPassword({ email: String(form.get("email")).trim(), password: String(form.get("password")) });
  if (error) return { error: error.status === 429 ? "Demasiados intentos. Espera unos minutos." : error.status && error.status < 500 ? "El correo o la contraseña no coinciden." : "No hay conexión con el servidor. Intenta de nuevo." };
  if (!(await getStaff())) { await db.auth.signOut(); return { error: "Tu cuenta no tiene acceso al panel. Pídele a administración que la active." }; }
  redirect("/admin");
}

export async function signOut() {
  await (await userClient()).auth.signOut({ scope: "local" });
  redirect("/admin/entrar");
}

/** El enlace se consume al enviar el formulario, no al abrirlo: así la vista previa de WhatsApp no lo gasta. */
export async function activate(_: Answer, form: FormData): Promise<Answer> {
  const password = String(form.get("password") ?? "");
  const type = form.get("tipo") === "recovery" ? "recovery" as const : "invite" as const;
  if (password.length < 12) return { error: "La contraseña debe tener al menos 12 caracteres." };
  if (password !== form.get("repeat")) return { error: "Las contraseñas no coinciden." };
  const db = await userClient();
  const { error } = await db.auth.verifyOtp({ type, token_hash: String(form.get("token") ?? "") });
  if (error) return { error: "El enlace venció o ya se usó. Pide uno nuevo a administración." };
  const { error: saveError } = await db.auth.updateUser({ password });
  if (saveError) { await db.auth.signOut(); return { error: "No se pudo guardar la contraseña. Pide un enlace nuevo e intenta con otra diferente." }; }
  redirect("/admin");
}

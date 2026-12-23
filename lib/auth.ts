import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { userClient } from "./supabase/server";

export type Role = "admin" | "editor" | "writer";
export type Staff = { id: string; name: string; email: string; role: Role; isEditor: boolean };
export const ROLE_NAMES: Record<Role, string> = { admin: "Administración", editor: "Edición", writer: "Redacción" };

/** Consulta la sesión contra el servidor de autenticación, no solo la cookie. */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const db = await userClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return null;
  const { data } = await db.from("profiles").select("full_name, email, role, active").eq("id", user.id).maybeSingle();
  if (!data?.role || !data.active) return null;
  return { id: user.id, name: data.full_name || data.email, email: data.email, role: data.role, isEditor: data.role !== "writer" };
});

export async function requireStaff(level: "any" | "editor" | "admin" = "any"): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect("/admin/entrar");
  if ((level === "editor" && !staff.isEditor) || (level === "admin" && staff.role !== "admin")) redirect("/admin");
  return staff;
}

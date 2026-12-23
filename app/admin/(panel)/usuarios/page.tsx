import { Team } from "@/components/admin/Team";
import { requireStaff } from "@/lib/auth";
import { userClient } from "@/lib/supabase/server";
export const metadata = { title: "Equipo" };
export default async function Page() {
  await requireStaff("admin");
  const { data } = await (await userClient()).from("profiles").select("id, full_name, email, role, active").order("created_at");
  return <><h1>Equipo</h1><p>Redacción escribe sus borradores y los envía a revisión. Edición revisa y publica. Administración también gestiona el equipo y elimina de forma definitiva.</p><Team people={data ?? []} /></>;
}

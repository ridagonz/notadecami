import { redirect } from "next/navigation";
import { SignInForm } from "@/components/admin/AuthForms";
import { Wordmark } from "@/components/Header";
import { getStaff } from "@/lib/auth";
export const metadata = { title: "Entrar" };
export default async function Page() {
  if (await getStaff()) redirect("/admin");
  return <main className="gate"><Wordmark /><h1>Entrar al panel</h1><SignInForm /><p className="hint">¿Olvidaste la contraseña? Administración puede generarte un enlace nuevo desde Equipo.</p></main>;
}

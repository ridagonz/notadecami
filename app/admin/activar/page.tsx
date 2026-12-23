import { ActivateForm } from "@/components/admin/AuthForms";
import { Wordmark } from "@/components/Header";
export const metadata = { title: "Crear contraseña" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { token = "", tipo = "invite" } = await searchParams;
  return <main className="gate"><Wordmark /><h1>Crea tu contraseña</h1>{token ? <ActivateForm token={token} type={tipo} /> : <p>El enlace está incompleto. Cópialo otra vez o pide uno nuevo.</p>}</main>;
}

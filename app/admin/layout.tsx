import type { Metadata } from "next";
import { isConfigured } from "@/lib/env";
import "./admin.css";

export const metadata: Metadata = { title: { template: "%s | Panel La Nota de Cami", absolute: "Panel La Nota de Cami" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin">{isConfigured ? children : (
    <main className="gate"><h1>Falta conectar la base de datos</h1><p>Agrega las variables de Supabase que están en <code>.env.example</code> y vuelve a iniciar el proyecto.</p></main>
  )}</div>;
}

import { signOut } from "@/app/admin/auth-actions";
import { NavLinks } from "@/components/admin/NavLinks";
import { Wordmark } from "@/components/Header";
import { requireStaff, ROLE_NAMES } from "@/lib/auth";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const links = [["/admin", "Inicio"], ["/admin/noticias", "Noticias"], ...(staff.isEditor ? [["/admin/portada", "Portada"], ["/admin/categorias", "Categorías"], ["/admin/buzon", "Buzón"]] : []), ...(staff.role === "admin" ? [["/admin/pauta", "Pauta"], ["/admin/boletin", "Boletín"], ["/admin/integraciones", "Integraciones"], ["/admin/usuarios", "Equipo"]] : [])];
  return (
    <div className="shell">
      <header className="side">
        <Wordmark />
        <NavLinks links={links} />
        <div className="who"><p><b>{staff.name}</b><br />{ROLE_NAMES[staff.role]}</p><a href="/" target="_blank">Ver sitio</a><form action={signOut}><button className="link">Salir</button></form></div>
      </header>
      <main className="work">{children}</main>
    </div>
  );
}

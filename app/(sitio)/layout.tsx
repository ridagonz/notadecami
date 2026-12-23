import { Breaking } from "@/components/Breaking";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Notice } from "@/components/Notice";
import { getSite } from "@/lib/public-data";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { menu, breaking, hasDemo } = await getSite();
  return <>
    <a className="skip" href="#contenido">Saltar al contenido</a>
    <div className="mesh" aria-hidden="true" />
    <Header menu={menu} />
    <Breaking items={breaking} />
    <main id="contenido" className="wrap" tabIndex={-1}>
      {hasDemo && <p className="demo">Contenido de demostración. Los textos son guías de ejemplo y las ilustraciones son temporales.</p>}
      {children}
    </main>
    <Footer />
    <Notice />
  </>;
}

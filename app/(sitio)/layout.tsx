import { Breaking } from "@/components/Breaking";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Notice } from "@/components/Notice";
import { PautaBanner } from "@/components/PautaBanner";
import { pickAd } from "@/lib/pauta";
import { getAds, getSite } from "@/lib/public-data";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [{ menu, breaking, hasDemo }, ads] = await Promise.all([getSite(), getAds()]);
  const top = pickAd(ads, "superior");
  return <>
    <a className="skip" href="#contenido">Saltar al contenido</a>
    <div className="mesh" aria-hidden="true" />
    <Header menu={menu} />
    <Breaking items={breaking} />
    <main id="contenido" className="wrap" tabIndex={-1}>
      {hasDemo && <p className="demo">Contenido de demostración. Los textos son guías de ejemplo y las ilustraciones son temporales.</p>}
      {top && <PautaBanner ad={top} className="top" />}
      {children}
    </main>
    <Footer />
    <Notice />
  </>;
}

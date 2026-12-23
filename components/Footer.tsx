import Link from "next/link";
import { SOCIAL } from "@/lib/brand";
import { FOOTER } from "@/lib/pages";
import { Wordmark } from "./Header";
import { Icon } from "./Icon";
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div><Wordmark /><p className="voice">Contando las historias que importan con rigor y empatía.</p>
          <p className="footer-social"><a href={SOCIAL.instagram} target="_blank" rel="noopener"><Icon name="instagram" /> Instagram</a><a href={SOCIAL.tiktok} target="_blank" rel="noopener"><Icon name="tiktok" /> TikTok</a></p></div>
        {FOOTER.map(([title, items]) => <nav key={title} aria-label={title}><h2>{title}</h2><ul>{items.map(([name, href]) => <li key={href}><Link href={href} prefetch={false}>{name}</Link></li>)}</ul></nav>)}
        <p className="rights">© {new Date().getFullYear()} La Nota de Cami. Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}

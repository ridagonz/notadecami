import { mediaUrl } from "@/lib/env";
import type { Ad } from "@/lib/pauta";

/** Reserva el tamaño exacto de la pieza: la página no salta cuando carga. */
export function PautaBanner({ ad, className = "" }: { ad: Ad; className?: string }) {
  return (
    <aside className={`pauta ${className}`} aria-label={`Publicidad de ${ad.advertiser}`}>
      <p>Publicidad</p>
      <a href={ad.link} target="_blank" rel="sponsored noopener">
        <picture>
          {ad.mobile_path && <source media="(max-width: 639px)" srcSet={mediaUrl(ad.mobile_path)} width={ad.mobile_width!} height={ad.mobile_height!} />}
          <img src={mediaUrl(ad.image_path)} alt={ad.alt} width={ad.width} height={ad.height} loading={ad.placement === "superior" ? "eager" : "lazy"} />
        </picture>
      </a>
    </aside>
  );
}

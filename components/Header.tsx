"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SOCIAL } from "@/lib/brand";
import type { MenuItem } from "@/lib/cards";
import { Icon } from "./Icon";
import { say } from "./Notice";

export function Wordmark() {
  return (
    <span className="logo">
      <img src="/img/cami-avatar.webp" alt="" width={256} height={256} />
      <span className="wordmark"><b>La Nota</b> <span>de Cami</span></span>
    </span>
  );
}

export function Header({ menu: items }: { menu: MenuItem[] }) {
  const path = usePathname();
  const [compact, setCompact] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const onScroll = () => setCompact((was) => (was ? scrollY > 20 : scrollY > 90));
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: location.href });
      else { await navigator.clipboard.writeText(location.href); say("Enlace copiado"); }
    } catch (error) {
      if ((error as Error).name !== "AbortError") say("No se pudo compartir. Copia el enlace desde la barra del navegador.");
    }
  };

  const links = (
    <ul>{[{ name: "Inicio", slug: "" }, ...items].map((c) => <li key={c.slug}><Link href={`/${c.slug}`} prefetch={false} aria-current={path === `/${c.slug}` ? "page" : c.slug && path.startsWith(`/${c.slug}/`) ? "true" : undefined} onClick={() => menu.current?.close()}>{c.name}</Link></li>)}</ul>
  );

  return (
    <>
      <header className={`site-header glass ${compact ? "compact" : ""}`}>
        <div className="wrap">
          <Link href="/" className="brand" aria-label="La Nota de Cami, inicio"><Wordmark /></Link>
          <nav className="nav-desktop" aria-label="Categorías">{links}</nav>
          <div className="actions">
            <Link href="/buscar" prefetch={false} aria-label="Buscar"><Icon name="search" /></Link>
            <button aria-label="Compartir" onClick={share}><Icon name="share" /></button>
            <a className="social" href={SOCIAL.instagram} target="_blank" rel="noopener" aria-label="Instagram"><Icon name="instagram" /></a>
            <a className="social" href={SOCIAL.tiktok} target="_blank" rel="noopener" aria-label="TikTok"><Icon name="tiktok" /></a>
            <button className="menu-button" aria-label="Abrir menú" onClick={() => menu.current?.showModal()}><Icon name="menu" /></button>
          </div>
        </div>
      </header>
      <dialog ref={menu} className="menu" aria-label="Menú">
        <div className="menu-top"><Wordmark /><button className="round" aria-label="Cerrar menú" onClick={() => menu.current?.close()}><Icon name="close" /></button></div>
        <nav aria-label="Categorías">{links}</nav>
        <p className="menu-social"><a href={SOCIAL.instagram} target="_blank" rel="noopener"><Icon name="instagram" /> Instagram</a><a href={SOCIAL.tiktok} target="_blank" rel="noopener"><Icon name="tiktok" /> TikTok</a></p>
      </dialog>
    </>
  );
}

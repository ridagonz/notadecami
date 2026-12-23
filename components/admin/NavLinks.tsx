"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function NavLinks({ links }: { links: string[][] }) {
  const path = usePathname();
  return <nav aria-label="Panel"><ul>{links.map(([href, name]) => <li key={href}><Link href={href} aria-current={(href === "/admin" ? path === href : path.startsWith(href)) ? "page" : undefined}>{name}</Link></li>)}</ul></nav>;
}

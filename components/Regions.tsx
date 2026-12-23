"use client";
import Link from "next/link";
import { useState } from "react";
import type { Card } from "@/lib/cards";
import { Cover } from "./Cover";
import { PostLink } from "./PostLink";

const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));

export function Regions({ posts }: { posts: Card[] }) {
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const inRegion = posts.filter((p) => !region || p.department === region);
  const cities = region ? unique(inRegion.map((p) => p.city)) : [];
  const shown = inRegion.filter((p) => !city || p.city === city).slice(0, 4);
  return (
    <>
      <div className="region-top">
        <h2><Link href={`/${posts[0].categories.slug}`} prefetch={false}>{posts[0].categories.name}</Link></h2>
        <div className="region-filters">
          <select aria-label="Departamento" value={region} onChange={(e) => { setRegion(e.target.value); setCity(""); }}>
            <option value="">Todos los departamentos</option>{unique(posts.map((p) => p.department)).map((n) => <option key={n}>{n}</option>)}
          </select>
          {cities.length > 1 && <select aria-label="Ciudad" value={city} onChange={(e) => setCity(e.target.value)}><option value="">Todas las ciudades</option>{cities.map((n) => <option key={n}>{n}</option>)}</select>}
        </div>
      </div>
      <ul className="region-list" aria-live="polite">
        {shown.map((p) => (
          <li key={p.id}><span className="thumb"><Cover post={p} sizes="120px" /></span>
            <div>{(p.city || p.department) && <p className="meta">{p.city && <b>{p.city}</b>}{p.department}</p>}<h3><PostLink post={p} /></h3></div></li>
        ))}
      </ul>
    </>
  );
}

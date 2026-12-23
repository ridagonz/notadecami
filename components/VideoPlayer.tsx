"use client";
import { useState, type ReactNode } from "react";
import { embedUrl } from "@/lib/cards";
import { Icon } from "./Icon";

/** La red social solo se carga cuando la persona decide ver el video. */
export function VideoPlayer({ url, title, children }: { url: string; title: string; children: ReactNode }) {
  const [playing, setPlaying] = useState(false);
  const embed = embedUrl(url);
  if (!embed) return null;
  return (
    <div className="player">
      {playing ? <iframe src={embed.src} title={`${title}, video en ${embed.network}`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        : <button onClick={() => setPlaying(true)} aria-label={`Ver video: ${title}`}>{children}<span className="play"><Icon name="play" size={34} /></span></button>}
    </div>
  );
}

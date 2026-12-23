import Image from "next/image";
import { sceneFor, type Card } from "@/lib/cards";
import { mediaUrl } from "@/lib/env";
import { Scene } from "./Scene";

/** Fotografía de la noticia o, si no tiene, la ilustración de su categoría. */
export function Cover({ post, sizes, first }: { post: Pick<Card, "cover_path" | "cover_alt" | "demo_scene" | "categories">; sizes: string; first?: boolean }) {
  if (!post.cover_path) return <Scene name={sceneFor(post)} />;
  return <span className="scene"><Image src={mediaUrl(post.cover_path)} alt={post.cover_alt} fill sizes={sizes} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} /></span>;
}

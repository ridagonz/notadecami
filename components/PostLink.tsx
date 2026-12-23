import Link from "next/link";
import type { ReactNode } from "react";
import { postPath, type Card } from "@/lib/cards";
/** El contenido pagado lleva su etiqueta en cualquier lugar donde aparezca el titular. */
export const PostLink = ({ post, children }: { post: Pick<Card, "title" | "slug" | "categories" | "sponsor">; children?: ReactNode }) => <Link href={postPath(post)} prefetch={false}>{children ?? post.title}{post.sponsor && <> <span className="paid">Patrocinado</span></>}</Link>;

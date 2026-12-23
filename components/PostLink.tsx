import Link from "next/link";
import type { ReactNode } from "react";
import { postPath, type Card } from "@/lib/cards";
export const PostLink = ({ post, children }: { post: Pick<Card, "title" | "slug" | "categories">; children?: ReactNode }) => <Link href={postPath(post)} prefetch={false}>{children ?? post.title}</Link>;

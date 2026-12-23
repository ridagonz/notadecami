import type { Card } from "@/lib/cards";
import { Cover } from "./Cover";
import { PostLink } from "./PostLink";
import { PostTime } from "./PostTime";

export function StoryCard({ post, showCategory }: { post: Card; showCategory?: boolean }) {
  return (
    <article className="story glass">
      <div className="story-photo"><Cover post={post} sizes="(min-width: 1024px) 440px, (min-width: 640px) 50vw, 100vw" /></div>
      <div className="story-text">
        <p className="meta">{showCategory && <b>{post.categories.name}</b>}<PostTime date={post.published_at} full /></p>
        <h2><PostLink post={post} /></h2>
        <p className="dek">{post.dek}</p>
      </div>
    </article>
  );
}

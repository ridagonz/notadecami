import type { Card } from "@/lib/cards";
import { PAGE_SIZE } from "@/lib/public-data";
import { Cover } from "./Cover";
import { Headline } from "./Headline";
import { LoadMore } from "./LoadMore";
import { PostLink } from "./PostLink";
import { PostTime } from "./PostTime";
import { StoryCard } from "./StoryCard";

/** Portada de una sección: la más reciente manda y el resto sigue en orden. */
export function PostList({ posts, category }: { posts: Card[]; category?: string }) {
  if (!posts.length) return <p className="empty">Todavía no hay noticias en esta sección.</p>;
  const [lead, ...rest] = posts;
  return (
    <div className="stories">
      <article className="card photo lead-story">
        <Cover post={lead} sizes="(min-width: 1400px) 1360px, 100vw" first />
        <div className="photo-panel glass"><p className="meta">{!category && <b>{lead.categories.name}</b>}<PostTime date={lead.published_at} full /></p><h2 className="headline"><PostLink post={lead}><Headline text={lead.title} /></PostLink></h2><p className="dek">{lead.dek}</p></div>
      </article>
      {rest.map((p) => <StoryCard key={p.id} post={p} showCategory={!category} />)}
      {posts.length === PAGE_SIZE && <LoadMore category={category} start={PAGE_SIZE} size={PAGE_SIZE} shown={posts.map((p) => p.id)} />}
    </div>
  );
}

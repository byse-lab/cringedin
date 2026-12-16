import { useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/Icons";
import { PostArticle } from "../components/PostViews";
import { usePageTitle } from "../components/ui";
import { sortedPosts } from "../domain/select";
import { useStore } from "../store";

export function FeedPage() {
  const { state } = useStore();
  const [filter, setFilter] = useState<"all" | "opening" | "seeking">("all");
  usePageTitle("Feed");
  const posts = sortedPosts(state).filter((post) => filter === "all" || post.type === filter);

  return (
    <div className="page" data-testid="feed-page">
      <div className="page-head">
        <div>
          <p className="eyebrow">The board</p>
          <h1>Feed</h1>
          <p className="lede">A professional network with one rule. You may post a job opening, or a note that you are looking for work.</p>
        </div>
        <Link className="button" to="/compose">
          <Icon name="plus" />
          Post
        </Link>
      </div>
      <div className="segment" role="tablist" aria-label="Filter the feed">
        <button type="button" role="tab" aria-selected={filter === "all"} onClick={() => setFilter("all")}>
          All
        </button>
        <button type="button" role="tab" aria-selected={filter === "opening"} onClick={() => setFilter("opening")}>
          Hiring
        </button>
        <button type="button" role="tab" aria-selected={filter === "seeking"} onClick={() => setFilter("seeking")}>
          Looking
        </button>
      </div>
      {posts.length === 0 ? (
        <p className="empty-card">Nothing here yet. People post when they are hiring, or when they are looking.</p>
      ) : (
        <div className="card-stack">
          {posts.map((post) => (
            <PostArticle key={post.id} post={post} clamp />
          ))}
        </div>
      )}
    </div>
  );
}

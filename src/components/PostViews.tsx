import { Link, useLocation, useNavigate } from "react-router-dom";
import { applicationFor, commentsFor, reactionSummary, userById } from "../domain/select";
import { employmentLabel, formatPosted, workplaceLabel } from "../format";
import { useStore } from "../store";
import type { Post, ReactionKind } from "../types";
import { Avatar } from "./Avatar";
import { Icon } from "./Icons";
import { errText } from "./ui";

export function PostArticle({ post, clamp = false }: { post: Post; clamp?: boolean }) {
  const { state, me, toggleReaction } = useStore();
  const author = userById(state, post.authorId);
  const navigate = useNavigate();
  const location = useLocation();
  if (!author) return null;
  const summary = reactionSummary(state, post.id, me?.id ?? null);
  const commentCount = commentsFor(state, post.id).length;
  const applied = me ? applicationFor(state, post.id, me.id) : undefined;
  const posted = formatPosted(post.createdAt);
  const opening = post.type === "opening";

  function gate(action: () => void) {
    if (!me) {
      navigate(`/signin?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    try {
      action();
    } catch (error) {
      window.alert(errText(error));
    }
  }

  function react(kind: ReactionKind) {
    gate(() => toggleReaction(post.id, kind));
  }

  return (
    <article className="post-card" data-testid="post-card" data-type={post.type}>
      <header className="post-card-top">
        <span className={opening ? "badge-type hiring" : "badge-type looking"}>
          <span className="dot" aria-hidden="true" />
          {opening ? "Job opening" : "Looking for work"}
        </span>
        <div className="post-card-tools">
          <time className="post-when" dateTime={post.createdAt}>
            {posted.date}
          </time>
          {opening && me?.id !== post.authorId ? (
            applied ? (
              <span className="applied-label">Applied</span>
            ) : (
              <Link className="apply" to={me ? `/p/${post.id}#apply` : `/signin?next=${encodeURIComponent(`/p/${post.id}`)}`}>
                Apply
                <Icon name="arrow" />
              </Link>
            )
          ) : null}
        </div>
      </header>
      <h2 className="post-role">
        <Link to={`/p/${post.id}`}>{post.role}</Link>
      </h2>
      <div className="post-who">
        <Avatar user={author} size={40} />
        <div>
          <Link to={`/people/${author.id}`} className="who-name">
            {author.name}
          </Link>
          <div className="who-sub">{opening ? post.company : author.headline || "Looking for work"}</div>
        </div>
      </div>
      <ul className="facts">
        <li>
          <Icon name="pin" />
          {post.location}
        </li>
        {opening ? <li>{workplaceLabel(post.workplace)}</li> : null}
        {opening ? <li>{employmentLabel(post.employment)}</li> : null}
      </ul>
      <p className={clamp ? "post-body clamp" : "post-body"}>{post.description}</p>
      <footer className="post-card-actions">
        <div className="actions">
          <button type="button" className="action" aria-pressed={summary.mine === "noted"} onClick={() => react("noted")}>
            Noted {summary.noted > 0 ? summary.noted : ""}
          </button>
          <button type="button" className="action" aria-pressed={summary.mine === "useful"} onClick={() => react("useful")}>
            Useful {summary.useful > 0 ? summary.useful : ""}
          </button>
          <Link className="action" to={`/p/${post.id}#comments`}>
            {commentCount === 0 ? "Comment" : `${commentCount} ${commentCount === 1 ? "comment" : "comments"}`}
          </Link>
          {opening && me?.id === post.authorId ? (
            <Link className="action" to={`/p/${post.id}#applications`}>
              Applications
            </Link>
          ) : null}
        </div>
      </footer>
    </article>
  );
}

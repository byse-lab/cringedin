import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { PostArticle } from "../components/PostViews";
import { Counter, ErrorNote, Field, errText, usePageTitle } from "../components/ui";
import { canMessage, findThread } from "../domain/actions";
import { LIMITS } from "../domain/rules";
import { applicationsForPost, applicationFor, commentsFor, userById } from "../domain/select";
import { formatWhen } from "../format";
import { useStore } from "../store";

export function PostPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, me, comment, apply, removePost } = useStore();
  const post = state.posts.find((item) => item.id === id);
  const [body, setBody] = useState("");
  const [note, setNote] = useState("");
  const [commentError, setCommentError] = useState("");
  const [applyError, setApplyError] = useState("");
  const [sent, setSent] = useState(false);
  usePageTitle(post?.role ?? "Post");
  const location = useLocation();

  useEffect(() => {
    if (location.hash !== "#apply") return;
    const target = document.getElementById("apply");
    if (!target) return;
    const frame = window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, location.pathname, post?.id]);

  if (!post || (post.type !== "opening" && post.type !== "seeking")) {
    return (
      <div className="page">
        <h1>Not on the board</h1>
        <p>That post is not here. The board only keeps job openings and looking-for-work notes.</p>
      </div>
    );
  }

  const author = userById(state, post.authorId);
  const comments = commentsFor(state, post.id);
  const mine = me?.id === post.authorId;
  const existingApplication = me ? applicationFor(state, post.id, me.id) : undefined;
  const applications = post.type === "opening" ? applicationsForPost(state, post.id) : [];

  function onComment(event: FormEvent) {
    event.preventDefault();
    setCommentError("");
    try {
      comment(post!.id, body);
      setBody("");
    } catch (err) {
      setCommentError(errText(err));
    }
  }

  function onApply(event: FormEvent) {
    event.preventDefault();
    setApplyError("");
    try {
      apply(post!.id, note);
      setSent(true);
    } catch (err) {
      setApplyError(errText(err));
    }
  }

  function onRemove() {
    if (!window.confirm("Remove this post from the board?")) return;
    try {
      removePost(post!.id);
      navigate("/");
    } catch (err) {
      setCommentError(errText(err));
    }
  }

  return (
    <div className="page" data-testid="post-page">
      <p className="back-row">
        <Link to="/">Back to the feed</Link>
      </p>
      <PostArticle post={post} />
      {author ? (
        <div className="section posted-by">
          <h2>Posted by</h2>
          <div className="posted-by-row">
            <Link to={`/people/${author.id}`} className="person-row">
              <Avatar user={author} />
              <span>
                <strong>{author.name}</strong>
                <small>{author.headline}</small>
              </span>
            </Link>
            {mine ? (
              <div className="cluster">
                <Link className="button secondary" to={`/compose/${post.id}`}>
                  Revise
                </Link>
                <button type="button" className="button quiet" onClick={onRemove}>
                  Remove
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {post.type === "opening" && mine ? (
        <section className="section" id="applications">
          <h2>Applications</h2>
          {applications.length === 0 ? <p className="empty-note">No applications yet.</p> : null}
          <ul className="plain-list">
            {applications.map((application) => {
              const applicant = userById(state, application.applicantId);
              if (!applicant || !me) return null;
              const thread = findThread(state, me.id, applicant.id);
              const href = thread ? `/messages/${thread.id}` : `/messages?with=${applicant.id}`;
              return (
                <li key={application.id} className="block">
                  <Link to={`/people/${applicant.id}`} className="person-row">
                    <Avatar user={applicant} />
                    <span>
                      <strong>{applicant.name}</strong>
                      <small>
                        {applicant.headline} · {formatWhen(application.createdAt)}
                      </small>
                    </span>
                  </Link>
                  <p>{application.note || "No note."}</p>
                  {canMessage(state, me.id, applicant.id) ? (
                    <Link className="button secondary" to={href}>
                      Message
                    </Link>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {post.type === "opening" && !mine ? (
        <section className="section" id="apply">
          <h2>Apply</h2>
          {!me ? (
            <p>
              <Link to={`/signin?next=${encodeURIComponent(`/p/${post.id}`)}`}>Sign in</Link> to apply. An application is not a post.
            </p>
          ) : existingApplication || sent ? (
            <p>Application sent to {author?.name ?? "the person hiring"}. It is not a post.</p>
          ) : (
            <form className="form" data-testid="apply-form" onSubmit={onApply}>
              <ErrorNote>{applyError}</ErrorNote>
              <Field label="Note" hint="Optional. It goes to the person hiring. It is not a post.">
                <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={LIMITS.note} rows={4} />
              </Field>
              <div className="spread">
                <button className="button" type="submit">
                  Send application
                </button>
                <Counter value={note} max={LIMITS.note} />
              </div>
            </form>
          )}
        </section>
      ) : null}

      <section className="section" id="comments">
        <h2>Comments</h2>
        <p className="hint">Comments stay on this post. 160 characters.</p>
        {comments.length === 0 ? <p className="empty-note">No comments yet.</p> : null}
        <ul className="plain-list">
          {comments.map((item) => {
            const person = userById(state, item.authorId);
            if (!person) return null;
            return (
              <li key={item.id} className="comment">
                <div className="comment-top">
                  <Avatar user={person} size={28} />
                  <Link to={`/people/${person.id}`}>{person.name}</Link>
                  <span className="muted">{formatWhen(item.createdAt)}</span>
                </div>
                <p>{item.body}</p>
              </li>
            );
          })}
        </ul>
        {me ? (
          <form className="form" data-testid="comment-form" onSubmit={onComment}>
            <ErrorNote>{commentError}</ErrorNote>
            <Field label="Comment">
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                maxLength={LIMITS.comment}
                rows={2}
                placeholder="A short comment on this post"
              />
            </Field>
            <div className="spread">
              <button className="button secondary" type="submit">
                Comment
              </button>
              <Counter value={body} max={LIMITS.comment} />
            </div>
          </form>
        ) : (
          <p>
            <Link to={`/signin?next=${encodeURIComponent(`/p/${post.id}`)}`}>Sign in</Link> to comment.
          </p>
        )}
      </section>
    </div>
  );
}

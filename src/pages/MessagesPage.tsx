import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { Counter, ErrorNote, Field, errText, usePageTitle } from "../components/ui";
import { canMessage, findThread } from "../domain/actions";
import { LIMITS } from "../domain/rules";
import { latestMessage, messagesInThread, otherParticipant, threadUnread, threadsFor, userById } from "../domain/select";
import { clip, formatWhen } from "../format";
import { useStore } from "../store";

export function MessagesPage() {
  const { threadId } = useParams();
  const [params] = useSearchParams();
  const withId = params.get("with");
  const navigate = useNavigate();
  const { state, me, sendMessage, markThreadRead } = useStore();
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  usePageTitle("Messages");

  const existingWith = me && withId ? findThread(state, me.id, withId) : undefined;

  useEffect(() => {
    if (threadId || !withId || !existingWith) return;
    navigate(`/messages/${existingWith.id}`, { replace: true });
  }, [threadId, withId, existingWith, navigate]);

  useEffect(() => {
    if (!threadId) return;
    markThreadRead(threadId);
  }, [threadId, markThreadRead]);

  if (!me) return null;

  const threads = threadsFor(state, me.id);
  const active = threadId ? state.threads.find((thread) => thread.id === threadId) : undefined;
  const partnerId = active ? otherParticipant(active, me.id) : withId;
  const partner = partnerId ? userById(state, partnerId) : undefined;
  const showThread = Boolean(threadId || withId);
  const allowed = partner ? canMessage(state, me.id, partner.id) : false;
  const messages = active ? messagesInThread(state, active.id) : [];

  function onSend(event: FormEvent) {
    event.preventDefault();
    if (!partner) return;
    setError("");
    try {
      const id = sendMessage(partner.id, body);
      setBody("");
      if (threadId !== id) navigate(`/messages/${id}`);
    } catch (err) {
      setError(errText(err));
    }
  }

  return (
    <div className="page messages-page" data-testid="messages-page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Between two people</p>
          <h1>Messages</h1>
          <p className="lede">Messages stay between two people. They are not posts.</p>
        </div>
      </div>
      <div className={showThread ? "inbox has-thread" : "inbox"}>
        <div className="thread-list">
          <h2>Conversations</h2>
          {threads.length === 0 ? <p className="empty">No messages yet. Write to a connection from their profile.</p> : null}
          <ul className="plain-list">
            {threads.map((thread) => {
              const other = userById(state, otherParticipant(thread, me.id));
              const latest = latestMessage(state, thread.id);
              if (!other) return null;
              const unread = threadUnread(state, thread, me.id);
              return (
                <li key={thread.id}>
                  <Link
                    to={`/messages/${thread.id}`}
                    className={unread ? "thread-link unread" : "thread-link"}
                    aria-current={thread.id === threadId ? "page" : undefined}
                  >
                    <Avatar user={other} />
                    <span>
                      <strong>{other.name}</strong>
                      <small>{latest ? clip(latest.body, 72) : "No messages yet"}</small>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="conversation" data-testid="conversation">
          {!partner ? (
            <div className="inbox-empty">
              <p className="eyebrow">Between two people</p>
              <h2>Choose a conversation.</h2>
              <p>Open a thread on the left. A message stays with the two people in it. It is not a post.</p>
            </div>
          ) : (
            <>
              <header className="conversation-head">
                <Link to="/messages" className="back">
                  Back
                </Link>
                <Link to={`/people/${partner.id}`} className="person-inline">
                  <Avatar user={partner} size={36} />
                  <span>
                    <strong>{partner.name}</strong>
                    <small>{partner.headline}</small>
                  </span>
                </Link>
              </header>
              {!allowed ? (
                <p>Connect first. Messages are not posts, and they are not public.</p>
              ) : (
                <>
                  <ol className="log">
                    {messages.map((message) => {
                      const author = userById(state, message.fromId);
                      return (
                        <li key={message.id} className={message.fromId === me.id ? "msg mine" : "msg"}>
                          <span className="msg-meta">
                            {author?.name ?? "Someone"} · {formatWhen(message.createdAt)}
                          </span>
                          <p>{message.body}</p>
                        </li>
                      );
                    })}
                  </ol>
                  <form className="form" onSubmit={onSend}>
                    <ErrorNote>{error}</ErrorNote>
                    <Field label="Message" hint="This goes to one person. It is not a post.">
                      <textarea
                        value={body}
                        onChange={(event) => setBody(event.target.value)}
                        maxLength={LIMITS.message}
                        rows={3}
                      />
                    </Field>
                    <div className="spread">
                      <button className="button" type="submit">
                        Send
                      </button>
                      <Counter value={body} max={LIMITS.message} />
                    </div>
                  </form>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

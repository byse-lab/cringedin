import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { PostArticle } from "../components/PostViews";
import { ErrorNote, errText, usePageTitle } from "../components/ui";
import { canMessage, findThread } from "../domain/actions";
import { connectionBetween, relationship, sortedPosts, userById } from "../domain/select";
import { useStore } from "../store";

export function ProfilePage() {
  const params = useParams();
  const navigate = useNavigate();
  const {
    state,
    me,
    requestConnection,
    acceptConnection,
    declineConnection,
    removeConnection,
    signOut,
    restoreSample,
  } = useStore();
  const user = params.id ? userById(state, params.id) : me;
  const [error, setError] = useState("");
  usePageTitle(user?.name ?? "Profile");

  if (!user) {
    return (
      <div className="page">
        <h1>No such person</h1>
        <p>That profile is not here.</p>
      </div>
    );
  }

  const self = Boolean(me && me.id === user.id);
  const rel = relationship(state, me?.id ?? null, user.id);
  const connection = me ? connectionBetween(state, me.id, user.id) : undefined;
  const posts = sortedPosts(state).filter((post) => post.authorId === user.id);
  const thread = me ? findThread(state, me.id, user.id) : undefined;
  const messageHref = thread ? `/messages/${thread.id}` : `/messages?with=${user.id}`;
  const mayMessage = Boolean(me && !self && canMessage(state, me.id, user.id));

  function run(action: () => void) {
    setError("");
    try {
      action();
    } catch (err) {
      setError(errText(err));
    }
  }

  return (
    <div className="page" data-testid="profile-page">
      <header className="profile-head">
        <Avatar user={user} size={84} />
        <div>
          {user.openTo === "hiring" ? <p className="kicker hiring">Hiring</p> : null}
          {user.openTo === "looking" ? <p className="kicker looking">Looking for work</p> : null}
          <h1>{user.name}</h1>
          {user.headline ? <p className="headline">{user.headline}</p> : null}
          {user.location ? <p className="meta">{user.location}</p> : null}
          <ErrorNote>{error}</ErrorNote>
          <div className="cluster">
        {self ? (
          <>
            <Link className="button" to="/me/edit">
              Edit profile
            </Link>
            <Link className="button secondary" to="/applications">
              Applications
            </Link>
            <Link className="button secondary" to="/network">
              Network
            </Link>
            <button
              type="button"
              className="button quiet"
              onClick={() => {
                signOut();
                navigate("/signin");
              }}
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            {rel === "none" && me ? (
              <button type="button" className="button" onClick={() => run(() => requestConnection(user.id))}>
                Connect
              </button>
            ) : null}
            {rel === "outgoing" ? <span className="pill">Requested</span> : null}
            {rel === "incoming" && connection ? (
              <>
                <button type="button" className="button" onClick={() => run(() => acceptConnection(connection.id))}>
                  Accept
                </button>
                <button type="button" className="button secondary" onClick={() => run(() => declineConnection(connection.id))}>
                  Decline
                </button>
              </>
            ) : null}
            {rel === "connected" ? <span className="pill">Connected</span> : null}
            {mayMessage ? (
              <Link className="button secondary" to={messageHref}>
                Message
              </Link>
            ) : null}
            {!me ? (
              <Link className="button" to={`/signin?next=${encodeURIComponent(`/people/${user.id}`)}`}>
                Sign in
              </Link>
            ) : null}
            {rel === "connected" && connection && !self ? (
              <button type="button" className="button quiet" onClick={() => run(() => removeConnection(connection.id))}>
                Remove connection
              </button>
            ) : null}
            {rel === "outgoing" && connection ? (
              <button type="button" className="button quiet" onClick={() => run(() => declineConnection(connection.id))}>
                Withdraw request
              </button>
            ) : null}
          </>
        )}
          </div>
        </div>
      </header>

      <section className="section">
        <h2>About</h2>
        <p>{user.about || "No about text yet."}</p>
      </section>
      <section className="section">
        <h2>Experience</h2>
        {user.experience.length === 0 ? <p className="empty-note">None listed.</p> : null}
        <ul className="plain-list">
          {user.experience.map((job) => (
            <li key={job.id} className="record">
              <strong>{job.title}</strong>
              <p className="meta">
                {job.company} · {job.start} – {job.end}
              </p>
              {job.description ? <p>{job.description}</p> : null}
            </li>
          ))}
        </ul>
      </section>
      <section className="section">
        <h2>Education</h2>
        {user.education.length === 0 ? <p className="empty-note">None listed.</p> : null}
        <ul className="plain-list">
          {user.education.map((school) => (
            <li key={school.id} className="record">
              <strong>{school.school}</strong>
              <p className="meta">
                {school.credential} · {school.year}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section className="section">
        <h2>Skills</h2>
        {user.skills.length === 0 ? <p className="empty-note">None listed.</p> : null}
        <ul className="chips">
          {user.skills.map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
        </ul>
      </section>
      <section className="section profile-posts">
        <h2>Posts</h2>
        <p className="hint">Job openings and looking-for-work notes.</p>
        {posts.length === 0 ? (
          <p className="empty-note">No posts.</p>
        ) : (
          <div className="card-stack profile-post-list">
            {posts.map((post) => (
              <PostArticle key={post.id} post={post} clamp />
            ))}
          </div>
        )}
      </section>
      {self ? (
        <p className="restore-row">
        <button
          type="button"
          className="text-button"
          onClick={() => {
            if (window.confirm("Restore the sample people and posts? Your signups and edits on this browser will be removed.")) {
              restoreSample();
              navigate("/signin");
            }
          }}
        >
          Restore sample data
        </button>
        </p>
      ) : null}
    </div>
  );
}

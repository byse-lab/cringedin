import { Link } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { usePageTitle } from "../components/ui";
import { userById } from "../domain/select";
import { formatWhen } from "../format";
import { useStore } from "../store";

export function ApplicationsPage() {
  const { state, me } = useStore();
  usePageTitle("Applications");
  if (!me) return null;

  const sent = state.applications.filter((item) => item.applicantId === me.id);
  const received = state.applications.filter((item) => {
    const post = state.posts.find((post) => post.id === item.postId);
    return post?.authorId === me.id;
  });

  return (
    <div className="page" data-testid="applications-page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Off the feed</p>
          <h1>Applications</h1>
          <p className="lede">An application is a note on a job opening. It does not go on the feed.</p>
        </div>
      </div>
      <section className="section">
        <h2>Sent</h2>
        {sent.length === 0 ? (
          <p className="empty-note">
            You have not applied. <Link to="/jobs">See open seats</Link>.
          </p>
        ) : null}
        <ul className="plain-list app-grid">
          {sent.map((item) => {
            const post = state.posts.find((post) => post.id === item.postId);
            if (!post || post.type !== "opening") return null;
            return (
              <li key={item.id} className="app-card">
                <div className="app-card-top">
                  <Link to={`/p/${post.id}`}>
                    <strong>{post.role}</strong>
                  </Link>
                  <span className="meta">{formatWhen(item.createdAt)}</span>
                </div>
                <p className="meta">{post.company}</p>
                {item.note ? <p className="app-note">{item.note}</p> : null}
              </li>
            );
          })}
        </ul>
      </section>
      <section className="section">
        <h2>Received</h2>
        {received.length === 0 ? <p className="empty-note">No applications on your openings.</p> : null}
        <ul className="plain-list app-grid">
          {received.map((item) => {
            const post = state.posts.find((post) => post.id === item.postId);
            const applicant = userById(state, item.applicantId);
            if (!post || post.type !== "opening" || !applicant) return null;
            return (
              <li key={item.id} className="app-card">
                <Link to={`/people/${applicant.id}`} className="person-row">
                  <Avatar user={applicant} size={36} />
                  <span>
                    <strong>{applicant.name}</strong>
                    <small>
                      {post.role} at {post.company}
                    </small>
                    <small className="app-when">{formatWhen(item.createdAt)}</small>
                  </span>
                </Link>
                {item.note ? <p className="app-note">{item.note}</p> : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { usePageTitle } from "../components/ui";
import { matchesQuery, sortedPosts, userById } from "../domain/select";
import { useStore } from "../store";

export function SearchPage() {
  const { state } = useStore();
  const [params, setParams] = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const [text, setText] = useState(q);
  usePageTitle(q ? `Search “${q}”` : "Search");

  useEffect(() => {
    setText(q);
  }, [q]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next = text.trim();
    setParams(next ? { q: next } : {});
  }

  const people = q
    ? state.users.filter((user) =>
        matchesQuery(
          [
            user.name,
            user.headline,
            user.location,
            user.about,
            user.skills.join(" "),
            user.experience.map((job) => `${job.title} ${job.company}`).join(" "),
          ].join(" "),
          q,
        ),
      )
    : [];
  const openings = q
    ? sortedPosts(state).filter(
        (post) => post.type === "opening" && matchesQuery(`${post.role} ${post.company} ${post.location} ${post.description}`, q),
      )
    : [];
  const looking = q
    ? sortedPosts(state).filter((post) => {
        if (post.type !== "seeking") return false;
        const author = userById(state, post.authorId);
        return matchesQuery(`${post.role} ${post.location} ${post.description} ${author?.name ?? ""}`, q);
      })
    : [];

  return (
    <div className="page" data-testid="search-page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Look up</p>
          <h1>Search</h1>
          <p className="lede">A person, a skill, or a seat.</p>
        </div>
      </div>
      <form className="form search-form" role="search" onSubmit={onSubmit}>
        <label className="field">
          <span>People or jobs</span>
          <input value={text} onChange={(event) => setText(event.target.value)} placeholder="A name, a skill, a role" />
        </label>
        <button className="button" type="submit">
          Search
        </button>
      </form>
      {!q ? (
        <div className="house-rules">
          <section className="rule-card accept">
            <h2>People</h2>
            <p>Search a name, a skill, or a place they can work.</p>
          </section>
          <section className="rule-card accept">
            <h2>Jobs</h2>
            <p>Search a role, a company, or a city. Openings and looking-for-work notes, both.</p>
          </section>
        </div>
      ) : null}
      {!q ? (
        <section className="section search-tries">
          <h2>Try a search</h2>
          <div className="try-row">
            {["Press operator", "Cartographer", "Portland", "survey"].map((term) => (
              <Link key={term} className="try-chip" to={`/search?q=${encodeURIComponent(term)}`}>
                {term}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      {q ? (
        <>
          <section className="section">
            <h2>People</h2>
            {people.length === 0 ? <p className="muted">No one matches.</p> : null}
            <ul className="plain-list result-grid">
              {people.map((user) => (
                <li key={user.id} className="result-card">
                  <Link to={`/people/${user.id}`} className="person-row">
                    <Avatar user={user} size={36} />
                    <span>
                      <strong>{user.name}</strong>
                      <small>{user.headline}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="section">
            <h2>Job openings</h2>
            {openings.length === 0 ? <p className="muted">No opening matches.</p> : null}
            <ul className="plain-list result-grid">
              {openings.map((post) =>
                post.type === "opening" ? (
                  <li key={post.id} className="result-card">
                    <Link to={`/p/${post.id}`}>
                      <strong>{post.role}</strong>
                    </Link>
                    <p className="meta">
                      {post.company} · {post.location}
                    </p>
                  </li>
                ) : null,
              )}
            </ul>
          </section>
          <section className="section">
            <h2>People looking</h2>
            {looking.length === 0 ? <p className="muted">No one looking matches.</p> : null}
            <ul className="plain-list result-grid">
              {looking.map((post) => {
                const author = userById(state, post.authorId);
                return (
                  <li key={post.id} className="result-card">
                    <Link to={`/p/${post.id}`}>
                      <strong>{post.role}</strong>
                    </Link>
                    <p className="meta">
                      {author?.name} · {post.location}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      ) : null}
    </div>
  );
}

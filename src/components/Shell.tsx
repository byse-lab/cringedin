import { useState, type FormEvent } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { unreadNotificationCount, unreadThreadCount } from "../domain/select";
import { useStore } from "../store";
import { Avatar } from "./Avatar";
import { Icon } from "./Icons";
import { Brand } from "./ui";

export function Shell() {
  const { state, me, signOut } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const notes = me ? unreadNotificationCount(state, me.id) : 0;
  const messages = me ? unreadThreadCount(state, me.id) : 0;
  const youActive = location.pathname === "/me" || location.pathname.startsWith("/me/");
  const tab = new URLSearchParams(location.search).get("tab");
  const onJobs = location.pathname.startsWith("/jobs");

  function onSearch(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  }

  function leave() {
    signOut();
    navigate("/signin");
  }

  return (
    <div className="app">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand-link" aria-label="CringedIn, home">
            <Brand />
          </Link>
          <nav className="header-nav" aria-label="Board">
            <Link to="/jobs" className={!onJobs ? undefined : tab === "looking" || tab === "openings" ? undefined : "active"} aria-current={onJobs && tab !== "looking" && tab !== "openings" ? "page" : undefined}>
              Jobs
            </Link>
            <Link to="/jobs?tab=openings" className={onJobs && tab === "openings" ? "active" : undefined} aria-current={onJobs && tab === "openings" ? "page" : undefined}>
              Hiring
            </Link>
            <Link to="/jobs?tab=looking" className={onJobs && tab === "looking" ? "active" : undefined} aria-current={onJobs && tab === "looking" ? "page" : undefined}>
              Looking
            </Link>
          </nav>
          <form className="top-search" role="search" onSubmit={onSearch}>
            <Icon name="search" />
            <label className="sr-only" htmlFor="global-search">
              Search people or jobs
            </label>
            <input
              id="global-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search people or jobs"
            />
          </form>
          <div className="top-actions">
            <Link to="/search" className="icon-button mobile-only" aria-label="Search">
              <Icon name="search" />
            </Link>
            <Link to="/notifications" className="icon-button" aria-label={notes > 0 ? `Alerts, ${notes} unread` : "Alerts"}>
              <Icon name="bell" />
              {notes > 0 ? <span className="badge">{notes}</span> : null}
            </Link>
            {me ? (
              <details className="account">
                <summary>
                  <Avatar user={me} size={28} />
                  <span className="account-label">Account</span>
                  <span className="account-chevron">
                    <Icon name="chevron" />
                  </span>
                </summary>
                <div className="account-menu">
                  <Link to="/me">Profile</Link>
                  <Link to="/applications">Applications</Link>
                  <button type="button" onClick={leave}>
                    Sign out
                  </button>
                </div>
              </details>
            ) : (
              <Link to="/signin" className="account-signin">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>
      <div className="frame">
        <nav className="sidenav" aria-label="Sections">
          <NavLink to="/" end>
            <Icon name="feed" />
            Feed
          </NavLink>
          <NavLink to="/jobs">
            <Icon name="jobs" />
            Jobs
          </NavLink>
          <NavLink to="/compose">
            <Icon name="post" />
            Post
          </NavLink>
          <NavLink to="/messages">
            <Icon name="messages" />
            Messages
            {messages > 0 ? <span className="badge">{messages}</span> : null}
          </NavLink>
          <NavLink to="/network">
            <Icon name="network" />
            Network
          </NavLink>
          <NavLink to="/applications">
            <Icon name="applications" />
            Applications
          </NavLink>
          <NavLink to="/notifications">
            <Icon name="bell" />
            Alerts
            {notes > 0 ? <span className="badge">{notes}</span> : null}
          </NavLink>
          {me ? (
            <NavLink to="/me" className={youActive ? "active" : undefined}>
              <Icon name="profile" />
              Profile
            </NavLink>
          ) : (
            <NavLink to="/signin">
              <Icon name="profile" />
              Sign in
            </NavLink>
          )}
        </nav>
        <main id="content" className="column">
          <Outlet />
          <footer className="site-foot">
            <strong>CringedIn</strong>
            <span>Post a job opening, or a note that you are looking for work. There is no third kind.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

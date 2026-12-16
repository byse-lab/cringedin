import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { Brand, ErrorNote, Field, errText, usePageTitle } from "../components/ui";
import { DEMO_PASSWORD } from "../data/seed";
import { useStore } from "../store";

function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

const featuredIds = ["u_mara", "u_jonah", "u_nina", "u_helen", "u_priya"];

export function SignInPage() {
  const { state, me, signIn } = useStore();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  usePageTitle("Sign in");

  if (me) return <Navigate to={next} replace />;

  const featured = featuredIds.map((id) => state.users.find((user) => user.id === id)).filter((user) => user != null);
  const others = state.users.filter((user) => !featuredIds.includes(user.id));

  function enter(accountEmail: string) {
    setError("");
    try {
      signIn(accountEmail, DEMO_PASSWORD);
      navigate(next);
    } catch (err) {
      setError(errText(err));
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      signIn(email, password);
      navigate(next);
    } catch (err) {
      setError(errText(err));
    }
  }

  return (
    <main className="auth">
      <header className="auth-bar">
        <Link to="/" className="brand-link" aria-label="CringedIn, home">
          <Brand />
        </Link>
      </header>
      <div className="auth-stage">
      <aside className="auth-pitch">
        <p className="eyebrow">One rule</p>
        <h2>Post a seat, or say you want one.</h2>
        <p>A job opening, if you are hiring. A short note, if you are looking for work. There is no third kind.</p>
        <ul>
          <li>Job opening. A seat you need to fill.</li>
          <li>Looking for work. A seat you want.</li>
        </ul>
      </aside>
      <div className="auth-card">
      <h1>Sign in</h1>
      <p className="lede">
        CringedIn publishes two kinds of posts. A job opening, if you are hiring. A short note, if you are looking for work.
      </p>
      <form className="form" onSubmit={onSubmit}>
        <ErrorNote>{error}</ErrorNote>
        <Field label="Email">
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            required
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </Field>
        <button className="button" type="submit">
          Sign in
        </button>
      </form>
      <p>
        No account yet? <Link to="/signup">Create one</Link>
      </p>
      <section className="section">
        <h2>Sample people</h2>
        <p className="hint">
          Password for every sample account: <strong>{DEMO_PASSWORD}</strong>
        </p>
        <ul className="demo-list">
          {featured.map((user) => (
            <li key={user.id}>
              <button type="button" className="demo" data-email={user.email} onClick={() => enter(user.email)}>
                <Avatar user={user} />
                <span>
                  <strong>{user.name}</strong>
                  <small>{user.headline}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <details>
          <summary>Other sample people</summary>
          <ul className="demo-list">
            {others.map((user) => (
              <li key={user.id}>
                <button type="button" className="demo" data-email={user.email} onClick={() => enter(user.email)}>
                  <Avatar user={user} />
                  <span>
                    <strong>{user.name}</strong>
                    <small>{user.headline}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      </section>
      <p>
        <Link to="/">Look at the board first</Link>
      </p>
      </div>
      </div>
    </main>
  );
}

export function SignUpPage() {
  const { me, signUp } = useStore();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [headline, setHeadline] = useState("");
  const [error, setError] = useState("");
  usePageTitle("Create an account");
  if (me) return <Navigate to="/" replace />;

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      signUp({ name, email, password, headline });
      navigate("/");
    } catch (err) {
      setError(errText(err));
    }
  }

  return (
    <main className="auth">
      <header className="auth-bar">
        <Link to="/" className="brand-link" aria-label="CringedIn, home">
          <Brand />
        </Link>
      </header>
      <div className="auth-stage">
      <aside className="auth-pitch">
        <p className="eyebrow">One rule</p>
        <h2>Post a seat, or say you want one.</h2>
        <p>A job opening, if you are hiring. A short note, if you are looking for work. There is no third kind.</p>
        <ul>
          <li>Job opening. A seat you need to fill.</li>
          <li>Looking for work. A seat you want.</li>
        </ul>
      </aside>
      <div className="auth-card">
      <h1>Create an account</h1>
      <p className="lede">You can post a job opening, or a note that you are looking for work. That is the list.</p>
      <form className="form" onSubmit={onSubmit}>
        <ErrorNote>{error}</ErrorNote>
        <Field label="Name">
          <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
        </Field>
        <Field label="Email">
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
        </Field>
        <Field label="Password" hint="At least 6 characters. This preview stores it in the browser only.">
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            required
          />
        </Field>
        <Field label="Headline" hint="Optional. What you do, in one line.">
          <input value={headline} onChange={(event) => setHeadline(event.target.value)} />
        </Field>
        <button className="button" type="submit">
          Create account
        </button>
      </form>
      <p>
        Already have an account? <Link to="/signin">Sign in</Link>
      </p>
      </div>
      </div>
    </main>
  );
}

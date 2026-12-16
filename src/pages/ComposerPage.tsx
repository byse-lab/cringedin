import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Counter, ErrorNote, Field, errText, usePageTitle } from "../components/ui";
import { LIMITS } from "../domain/rules";
import { useStore } from "../store";
import type { Employment, Workplace } from "../types";

export function ComposerPage() {
  const { postId } = useParams();
  const { state, me, publish, revise } = useStore();
  const navigate = useNavigate();
  const existing = postId ? state.posts.find((post) => post.id === postId) : undefined;
  usePageTitle(existing ? "Revise" : "Post");

  const [type, setType] = useState<"opening" | "seeking" | null>(existing?.type ?? null);
  const [role, setRole] = useState(existing?.role ?? "");
  const [company, setCompany] = useState(
    existing && existing.type === "opening" ? existing.company : (me?.experience[0]?.company ?? ""),
  );
  const [location, setLocation] = useState(existing?.location ?? me?.location ?? "");
  const [workplace, setWorkplace] = useState<Workplace | "">(
    existing && existing.type === "opening" ? existing.workplace : "",
  );
  const [employment, setEmployment] = useState<Employment | "">(
    existing && existing.type === "opening" ? existing.employment : "",
  );
  const [description, setDescription] = useState(existing?.description ?? "");
  const [error, setError] = useState("");

  if (postId && (!existing || !me || existing.authorId !== me.id)) {
    return (
      <div className="page">
        <h1>Revise</h1>
        <p>That post is not yours to revise.</p>
      </div>
    );
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      if (type !== "opening" && type !== "seeking") {
        setError("Choose a job opening or a looking-for-work note.");
        return;
      }
      const draft =
        type === "opening"
          ? { type, role, company, location, workplace, employment, description }
          : { type, role, location, description };
      const post = existing ? revise(existing.id, draft) : publish(draft);
      navigate(`/p/${post.id}`);
    } catch (err) {
      setError(errText(err));
    }
  }

  return (
    <div className="page" data-testid="composer-page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Two kinds</p>
          <h1>{existing ? "Revise" : "Post"}</h1>
          <p className="lede">A job opening, or a note that you are looking for work. There is no third kind.</p>
        </div>
      </div>
      <div className="panel composer-panel">
      {existing ? (
        <p className="hint">
          This post stays a {existing.type === "opening" ? "job opening" : "looking-for-work note"}.
        </p>
      ) : (
        <div className="choices" data-testid="composer-choices">
          <button
            type="button"
            className="choice"
            data-choice="opening"
            aria-pressed={type === "opening"}
            onClick={() => setType("opening")}
          >
            <span className="kicker hiring">Hiring</span>
            <strong>Job opening</strong>
            <span className="choice-copy">A seat you need to fill. The role, where it is, and the work.</span>
          </button>
          <button
            type="button"
            className="choice"
            data-choice="seeking"
            aria-pressed={type === "seeking"}
            onClick={() => setType("seeking")}
          >
            <span className="kicker looking">Looking</span>
            <strong>Looking for work</strong>
            <span className="choice-copy">A seat you want. The role, where you can work, and a short note.</span>
          </button>
        </div>
      )}
      <p className="hint">The board accepts those two. A status update is turned away.</p>
      {type ? (
        <form className="form" data-testid="post-form" onSubmit={onSubmit}>
          <ErrorNote>{error}</ErrorNote>
          <Field label="Role" hint={type === "seeking" ? "The work you want." : "The seat you are filling."}>
            <input value={role} onChange={(event) => setRole(event.target.value)} maxLength={LIMITS.role} required />
          </Field>
          {type === "opening" ? (
            <Field label="Company">
              <input value={company} onChange={(event) => setCompany(event.target.value)} maxLength={LIMITS.company} required />
            </Field>
          ) : null}
          <Field label={type === "seeking" ? "Where you can work" : "Location"}>
            <input value={location} onChange={(event) => setLocation(event.target.value)} maxLength={LIMITS.location} required />
          </Field>
          {type === "opening" ? (
            <div className="compose-pair">
              <Field label="Workplace">
                <select value={workplace} onChange={(event) => setWorkplace(event.target.value as Workplace | "")} required>
                  <option value="">Select</option>
                  <option value="on-site">On-site</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="remote">Remote</option>
                </select>
              </Field>
              <Field label="Employment">
                <select value={employment} onChange={(event) => setEmployment(event.target.value as Employment | "")} required>
                  <option value="">Select</option>
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                  <option value="contract">Contract</option>
                </select>
              </Field>
            </div>
          ) : null}
          <Field
            label={type === "opening" ? "The work" : "The note"}
            hint={
              type === "opening"
                ? "What the person will do. Keep it to the job."
                : "What you do, and the seat you want. It stays a note."
            }
          >
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={LIMITS.description}
              rows={6}
              required
            />
          </Field>
          <div className="spread">
            <button className="button" type="submit">
              {existing ? "Save" : type === "opening" ? "Publish opening" : "Publish note"}
            </button>
            <Counter value={description} max={LIMITS.description} />
          </div>
        </form>
      ) : null}
      </div>
      {!type && !existing ? (
        <div className="house-rules">
          <section className="rule-card accept">
            <h2>On the board</h2>
            <ul>
              <li>
                <strong>Job opening.</strong> A seat you need to fill.
              </li>
              <li>
                <strong>Looking for work.</strong> A seat you want.
              </li>
            </ul>
          </section>
          <section className="rule-card refuse">
            <h2>Turned away</h2>
            <p>The network stops there. These do not get a post.</p>
            <ul>
              <li>A status update</li>
              <li>A thought about the industry</li>
              <li>Congratulations, with no seat in it</li>
            </ul>
          </section>
        </div>
      ) : null}
    </div>
  );
}

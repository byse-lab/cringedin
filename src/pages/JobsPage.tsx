import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PostArticle } from "../components/PostViews";
import { usePageTitle } from "../components/ui";
import { sortedPosts, userById } from "../domain/select";
import { useStore } from "../store";
import type { Employment, Workplace } from "../types";

export function JobsPage() {
  const { state } = useStore();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "looking" ? "looking" : "openings";
  const [q, setQ] = useState("");
  const [place, setPlace] = useState("");
  const [workplace, setWorkplace] = useState<"" | Workplace>("");
  const [employment, setEmployment] = useState<"" | Employment>("");
  usePageTitle("Jobs");

  const needle = q.trim().toLowerCase();
  const placeNeedle = place.trim().toLowerCase();
  const rows = sortedPosts(state).filter((post) => {
    if (tab === "openings" && post.type !== "opening") return false;
    if (tab === "looking" && post.type !== "seeking") return false;
    if (placeNeedle && !post.location.toLowerCase().includes(placeNeedle)) return false;
    if (post.type === "opening") {
      if (workplace && post.workplace !== workplace) return false;
      if (employment && post.employment !== employment) return false;
      const blob = `${post.role} ${post.company} ${post.description} ${post.location}`.toLowerCase();
      if (needle && !blob.includes(needle)) return false;
    } else {
      const author = userById(state, post.authorId);
      const blob = `${post.role} ${post.description} ${post.location} ${author?.name ?? ""}`.toLowerCase();
      if (needle && !blob.includes(needle)) return false;
    }
    return true;
  });

  function selectTab(next: "openings" | "looking") {
    setParams(next === "looking" ? { tab: "looking" } : { tab: "openings" });
  }

  return (
    <div className="page" data-testid="jobs-page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Open seats</p>
          <h1>Find the right work.</h1>
          <p className="lede">Openings, and the people looking for one.</p>
        </div>
      </div>
      <div className="panel filter-panel">
        <div className="segment" role="tablist" aria-label="Jobs">
          <button type="button" role="tab" aria-selected={tab === "openings"} onClick={() => selectTab("openings")}>
            Openings
          </button>
          <button type="button" role="tab" aria-selected={tab === "looking"} onClick={() => selectTab("looking")}>
            People looking
          </button>
        </div>
        <div className="filters">
          <label>
            <span>Search</span>
            <input value={q} onChange={(event) => setQ(event.target.value)} placeholder={tab === "looking" ? "Role or name" : "Role or company"} />
          </label>
          <label>
            <span>Place</span>
            <input value={place} onChange={(event) => setPlace(event.target.value)} placeholder="City or remote" />
          </label>
          {tab === "openings" ? (
            <>
              <label>
                <span>Workplace</span>
                <select value={workplace} onChange={(event) => setWorkplace(event.target.value as "" | Workplace)}>
                  <option value="">Any</option>
                  <option value="on-site">On-site</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="remote">Remote</option>
                </select>
              </label>
              <label>
                <span>Type</span>
                <select value={employment} onChange={(event) => setEmployment(event.target.value as "" | Employment)}>
                  <option value="">Any</option>
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                  <option value="contract">Contract</option>
                </select>
              </label>
            </>
          ) : null}
        </div>
        <p className="muted count-line">
          {rows.length}{" "}
          {tab === "openings"
            ? rows.length === 1
              ? "opening"
              : "openings"
            : rows.length === 1
              ? "person looking"
              : "people looking"}
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="empty-card">Nothing matches.</p>
      ) : (
        <div className="card-stack">
          {rows.map((post) => (
            <PostArticle key={post.id} post={post} clamp />
          ))}
        </div>
      )}
    </div>
  );
}

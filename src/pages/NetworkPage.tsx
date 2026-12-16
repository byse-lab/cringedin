import { useState } from "react";
import { Link } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { ErrorNote, errText, usePageTitle } from "../components/ui";
import { relationship, userById } from "../domain/select";
import { useStore } from "../store";

export function NetworkPage() {
  const { state, me, acceptConnection, declineConnection, removeConnection, requestConnection } = useStore();
  const [error, setError] = useState("");
  usePageTitle("Network");
  if (!me) return null;

  const incoming = state.connections.filter((item) => item.status === "pending" && item.toId === me.id);
  const outgoing = state.connections.filter((item) => item.status === "pending" && item.fromId === me.id);
  const connected = state.connections.filter(
    (item) => item.status === "accepted" && (item.fromId === me.id || item.toId === me.id),
  );
  const suggested = state.users.filter((user) => user.id !== me.id && relationship(state, me.id, user.id) === "none");

  function run(action: () => void) {
    setError("");
    try {
      action();
    } catch (err) {
      setError(errText(err));
    }
  }

  return (
    <div className="page" data-testid="network-page">
      <div className="page-head">
        <div>
          <p className="eyebrow">People</p>
          <h1>Network</h1>
          <p className="lede">Connections are between people. They are not posts.</p>
        </div>
      </div>
      <ErrorNote>{error}</ErrorNote>
      <section className="section">
        <h2>Requests</h2>
        {incoming.length === 0 ? <p className="empty-note">No requests waiting.</p> : null}
        <ul className="plain-list people-grid">
          {incoming.map((item) => {
            const person = userById(state, item.fromId);
            if (!person) return null;
            return (
              <li key={item.id} className="block person-line">
                <Link to={`/people/${person.id}`} className="person-row">
                  <Avatar user={person} />
                  <span>
                    <strong>{person.name}</strong>
                    <small>{person.headline}</small>
                  </span>
                </Link>
                <div className="cluster">
                  <button type="button" className="button" onClick={() => run(() => acceptConnection(item.id))}>
                    Accept
                  </button>
                  <button type="button" className="button secondary" onClick={() => run(() => declineConnection(item.id))}>
                    Decline
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="section">
        <h2>Waiting on them</h2>
        {outgoing.length === 0 ? <p className="empty-note">No requests out.</p> : null}
        <ul className="plain-list people-grid">
          {outgoing.map((item) => {
            const person = userById(state, item.toId);
            if (!person) return null;
            return (
              <li key={item.id} className="block person-line">
                <Link to={`/people/${person.id}`} className="person-row">
                  <Avatar user={person} />
                  <span>
                    <strong>{person.name}</strong>
                    <small>Requested</small>
                  </span>
                </Link>
                <button type="button" className="text-button" onClick={() => run(() => declineConnection(item.id))}>
                  Withdraw
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="section">
        <h2>Connections</h2>
        {connected.length === 0 ? <p className="empty-note">No connections yet.</p> : null}
        <ul className="plain-list people-grid">
          {connected.map((item) => {
            const otherId = item.fromId === me.id ? item.toId : item.fromId;
            const person = userById(state, otherId);
            if (!person) return null;
            return (
              <li key={item.id} className="block person-line">
                <Link to={`/people/${person.id}`} className="person-row">
                  <Avatar user={person} />
                  <span>
                    <strong>{person.name}</strong>
                    <small>{person.headline}</small>
                  </span>
                </Link>
                <button type="button" className="text-button" onClick={() => run(() => removeConnection(item.id))}>
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="section">
        <h2>People you have not met here</h2>
        <ul className="plain-list people-grid">
          {suggested.map((person) => (
            <li key={person.id} className="block person-line">
              <Link to={`/people/${person.id}`} className="person-row">
                <Avatar user={person} />
                <span>
                  <strong>{person.name}</strong>
                  <small>{person.headline}</small>
                </span>
              </Link>
              <button type="button" className="button secondary" onClick={() => run(() => requestConnection(person.id))}>
                Connect
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

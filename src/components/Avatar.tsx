import { Link } from "react-router-dom";
import { initials, tone } from "../format";
import type { User } from "../types";

export function Avatar({ user, size = 40 }: { user: { id: string; name: string }; size?: number }) {
  return (
    <span
      className="avatar"
      style={{ background: tone(user.id), width: size, height: size, fontSize: Math.max(12, size * 0.34) }}
      aria-hidden="true"
    >
      {initials(user.name)}
    </span>
  );
}

export function PersonRow({ user, detail }: { user: User; detail?: string }) {
  return (
    <Link to={`/people/${user.id}`} className="person-row">
      <Avatar user={user} />
      <span>
        <strong>{user.name}</strong>
        <small>{detail ?? user.headline}</small>
      </span>
    </Link>
  );
}

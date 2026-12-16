import { Link } from "react-router-dom";
import { usePageTitle } from "../components/ui";
import { notificationsFor } from "../domain/select";
import { formatWhen } from "../format";
import { useStore } from "../store";

export function NotificationsPage() {
  const { state, me, markNotificationRead, markAllNotificationsRead } = useStore();
  usePageTitle("Alerts");
  if (!me) return null;
  const items = notificationsFor(state, me.id);
  const unread = items.some((item) => !item.read);

  return (
    <div className="page" data-testid="notifications-page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Notices</p>
          <h1>Alerts</h1>
          <p className="lede">Replies, requests, and applications. None of these are posts.</p>
        </div>
        {unread ? (
          <button type="button" className="button secondary" onClick={() => markAllNotificationsRead()}>
            Mark all read
          </button>
        ) : null}
      </div>
      {items.length === 0 ? <p className="empty-card">No alerts.</p> : null}
      <ul className="plain-list stack-list notice-cards">
        {items.map((item) => (
          <li key={item.id} className={item.read ? "notice" : "notice unread"}>
            <Link to={item.href} onClick={() => markNotificationRead(item.id)}>
              {item.text}
            </Link>
            <div className="meta">{formatWhen(item.createdAt)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

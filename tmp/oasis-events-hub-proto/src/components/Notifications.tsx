import { relativeTime } from '../state/store';
import { useStore } from '../state/StoreContext';

export function NotificationsPage() {
  const { state, dispatch } = useStore();
  const mine = state.notices.filter((n) => n.toId === state.actingId).sort((a, b) => b.ts - a.ts || b.id.localeCompare(a.id));
  const unread = mine.filter((n) => !n.read).length;
  return (
    <>
      <div className="page-head">
        <h1>Notifications</h1>
        <button type="button" className="btn" disabled={unread === 0} onClick={() => dispatch({ type: 'markAllRead' })} data-testid="mark-all-read">
          Mark all read
        </button>
      </div>
      <p className="muted-note">In-app only: nothing is pushed, emailed or sent anywhere.</p>
      {mine.length === 0 && <p className="empty" data-testid="no-notices">No notifications yet for this member.</p>}
      <ul className="notices">
        {mine.map((n) => (
          <li key={n.id} className={`card notice${n.read ? '' : ' unread'}`} data-testid={`notice-${n.id}`}>
            <a href={n.href} onClick={() => dispatch({ type: 'markRead', noticeId: n.id })}>{n.text}</a>
            <small>{relativeTime(n.ts, state.clock)}{n.read ? '' : ' · new'}</small>
          </li>
        ))}
      </ul>
    </>
  );
}
